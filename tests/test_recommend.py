import sqlite3
from contextlib import closing
from dataclasses import replace

import numpy as np
import pytest

from backend import db, mcdm
from backend.recommend import Buyer, Place, load_config, most_inconsistent_pair, recommend, warnings_for, weights_from_pairs
from scripts.make_apartments import build

PARAMS, RULES = load_config("params.json"), load_config("rules.json")
W = [9, 6, 5, 8, 4, 4]
WORK = Place("Cơ quan", "work", 21.0285, 105.8542, 5)
SCHOOL = Place("Trường", "school", 20.9650, 105.7700, 5)


@pytest.fixture(scope="module")
def tables(tmp_path_factory):
    path = tmp_path_factory.mktemp("db") / "t.sqlite"
    build(path)
    return db.load(path)


@pytest.fixture
def buyer(tables):
    return Buyer(5_000_000_000, 20_000_000, (WORK,), 2, 70, 3, tuple(tables["areas"]["id"]))


def run(tables, buyer, w=W):
    return recommend(tables, buyer, w, PARAMS, RULES)


def test_wsm_matches_report_example():
    X = [[3.2, 70, 5, 5], [2.6, 60, 9, 4], [4.1, 95, 3, 5], [2.9, 75, 12, 3]]
    R = mcdm.normalize_matrix(X, [mcdm.COST, mcdm.BENEFIT, mcdm.COST, mcdm.BENEFIT], method="linear")
    r = mcdm.wsm(R, [.4, .2, .25, .15])
    assert r["D"] == pytest.approx([.7724, .7296, .8537, .6690], abs=1e-4)


def test_dominated_by():
    assert mcdm.dominated_by([[1, 1], [.5, .5], [.2, .2], [0, 2], [1, 1]]).tolist() == [-1, 0, 0, -1, -1]


def test_dataset_reproducible(tmp_path):
    dumps = []
    for name in ("a", "b"):
        build(tmp_path / name)
        with closing(sqlite3.connect(tmp_path / name)) as con:
            dumps.append(list(con.iterdump()))
    assert dumps[0] == dumps[1]


def test_every_apartment_lands_in_exactly_one_group(tables, buyer):
    r = run(tables, buyer)
    ids = [x["id"] for g in ("ranked", "dominated", "infeasible") for x in r[g]]
    assert sorted(ids) == sorted(tables["apartments"]["id"])
    assert len(r["ranked"]) >= 5 and r["dominated"] and r["infeasible"]


def test_constraints_hold(tables, buyer):
    buyer = replace(buyer, area_ids=(4, 5, 6, 7))
    r = run(tables, buyer)
    a = tables["apartments"].set_index("id")

    def ok(i):
        x = a.loc[i]
        return (x.price_vnd * 1.02 <= buyer.budget_vnd and x.bedrooms >= 2 and x.legal_level >= 3
                and x.area_id in buyer.area_ids)
    assert all(ok(x["id"]) for g in ("ranked", "dominated") for x in r[g])
    assert all(not ok(x["id"]) and x["reasons"] for x in r["infeasible"])


def test_dominator_is_ranked_and_never_worse(tables, buyer):
    r = run(tables, buyer)
    a = tables["apartments"].set_index("id")
    ranked = {x["id"] for x in r["ranked"]}
    for d in r["dominated"]:
        lo, hi = a.loc[d["id"]], a.loc[d["dominated_by"]]
        assert d["dominated_by"] in ranked
        assert hi.price_vnd <= lo.price_vnd and hi.legal_level >= lo.legal_level
        assert hi.security_level >= lo.security_level
        assert abs(hi.size_m2 - 70) <= abs(lo.size_m2 - 70) + 1e-9


def test_scores_sorted_and_explained(tables, buyer):
    r = run(tables, buyer)["ranked"]
    assert [x["wsm_rank"] for x in r] == list(range(1, len(r) + 1))
    for x in r:
        assert sum(x["contributions"].values()) == pytest.approx(x["wsm_score"])


def test_single_criterion_picks_best(tables, buyer):
    r = run(tables, buyer, [0, 1, 0, 0, 0, 0])["ranked"]
    assert r[0]["raw"]["c2"] == min(x["raw"]["c2"] for x in r)


def test_distance_is_average_weighted_by_days(tables, buyer):
    r = run(tables, replace(buyer, places=(WORK, replace(SCHOOL, days_per_week=2))))["ranked"]
    for x in r:
        work, school = x["distances_km"]
        assert x["raw"]["c2"] == pytest.approx(max(.5, (5 * work + 2 * school) / 7))


def test_same_place_twice_changes_nothing(tables, buyer):
    a, b = run(tables, buyer), run(tables, replace(buyer, places=(WORK, WORK)))
    assert [x["id"] for x in a["ranked"]] == [x["id"] for x in b["ranked"]]


def test_more_days_pull_result_towards_that_place(tables, buyer):
    def school_km(work_days, school_days):
        places = (replace(WORK, days_per_week=work_days), replace(SCHOOL, days_per_week=school_days))
        return run(tables, replace(buyer, places=places), [0, 1, 0, 0, 0, 0])["ranked"][0]["distances_km"][1]
    assert school_km(1, 7) < school_km(7, 1)


def circles(buyer, work_km, school_km, **kw):
    return replace(buyer, places=(replace(WORK, max_km=work_km), replace(SCHOOL, max_km=school_km)), **kw)


def test_zone_keeps_only_full_intersection(tables, buyer):
    r = run(tables, circles(buyer, 12, 12))
    assert r["zone"]["best"] == r["zone"]["circles"] == 2 and r["zone"]["expand_km"] == 0
    assert r["ranked"] and all(max(x["distances_km"]) <= 12 and x["inside"] == [True, True] for x in r["ranked"])
    assert 0 < r["counts"]["in_zone"] < r["counts"]["feasible"]
    assert any(v["code"] == "R6" for x in r["infeasible"] for v in x["reasons"])


def test_zone_falls_back_to_best_overlap_and_expand_hint_works(tables, buyer):
    r = run(tables, circles(buyer, 4, 4))  # hai vòng cách xa nhau, không giao
    assert r["zone"]["best"] == 1 and r["zone"]["circles"] == 2
    assert r["ranked"] and all(sum(x["inside"]) == 1 for x in r["ranked"])
    km = 4 + r["zone"]["expand_km"] + 1e-9
    assert run(tables, circles(buyer, km, km))["zone"]["best"] == 2


def test_zone_never_empties_and_can_be_off_or_unlimited(tables, buyer):
    base = [x["id"] for x in run(tables, circles(buyer, None, None))["ranked"]]
    for b in (circles(buyer, .001, .001), circles(buyer, 4, 4, zone_only=False)):
        r = run(tables, b)
        assert [x["id"] for x in r["ranked"]] == base and r["counts"]["in_zone"] == r["counts"]["feasible"]
    assert run(tables, circles(buyer, None, 5))["ranked"][0]["inside"] == [None, True]


def test_no_feasible_gives_usable_hint(tables, buyer):
    r = run(tables, replace(buyer, budget_vnd=100_000_000))
    assert r["ranked"] == [] and r["relax"]["constraint"] == "R1"
    fixed = run(tables, replace(buyer, budget_vnd=r["relax"]["min_budget_vnd"]))
    assert fixed["counts"]["feasible"] == 1  # đúng ngân sách gợi ý thì có căn; đây cũng là ca biên 1 căn
    assert fixed["ranked"][0]["topsis_score"] == 1 and fixed["agreement"] is None


def test_ahp():
    w, cr = weights_from_pairs([1] * 15)
    assert w == pytest.approx(np.full(6, 1 / 6)) and cr == pytest.approx(0, abs=1e-9)
    bad = [1.0] * 15
    bad[0], bad[1], bad[5] = 7, 1 / 7, 7  # c1 > c2 > c3 > c1
    assert weights_from_pairs(bad)[1] >= .1


def test_ahp_matches_slide_example():
    """Slide tr. 105-107: 4 tiêu chuẩn M, S, G, W và 3 phương án. Slide làm tròn giữa chừng nên cho lệch 0,005."""
    criteria = [[1, 7, 1, 7], [1 / 7, 1, 1 / 3, 2], [1, 3, 1, 5], [1 / 7, 1 / 2, 1 / 5, 1]]
    options = [
        [[1, 1 / 3, 2], [3, 1, 5], [1 / 2, 1 / 5, 1]],
        [[1, 3, 1 / 5], [1 / 3, 1, 1 / 7], [5, 7, 1]],
        [[1, 1 / 5, 2], [5, 1, 7], [1 / 2, 1 / 7, 1]],
        [[1, 1 / 3, 1 / 5], [3, 1, 1 / 3], [5, 3, 1]],
    ]
    scores, _, crs = mcdm.ahp_rank(criteria, options)
    assert scores == pytest.approx([.1966, .6020, .2014], abs=.005) and crs[0] < .1


def test_most_inconsistent_pair_finds_the_flipped_answer():
    good = [3, 3, 1, 5, 5, 1, 1 / 3, 3, 3, 1 / 3, 3, 3, 5, 5, 1]
    assert weights_from_pairs(good)[1] < .1
    bad = [*good]
    bad[4] = 1 / 7  # c1 so với c6: đảo ngược
    w, cr = weights_from_pairs(bad)
    assert cr >= .1 and most_inconsistent_pair(bad, w) == 4


def test_amenity_kind_is_constrained(tmp_path):
    build(tmp_path / "t.sqlite")
    with closing(sqlite3.connect(tmp_path / "t.sqlite")) as con, pytest.raises(sqlite3.IntegrityError):
        con.execute("INSERT INTO amenities (name, kind, lat, lon) VALUES ('x', 'Quán net', 21, 105.8)")


def test_rules():
    f = {"remaining_vnd": 119, "monthly_expense_vnd": 20, "legal_level": 3, "min_legal_level": 3}
    assert [x["code"] for x in warnings_for(f, RULES)] == ["reserve_low", "legal_at_minimum"]
    assert warnings_for({**f, "remaining_vnd": 120, "legal_level": 4}, RULES) == []
    # đã có sổ hồng thì không nhắc "kiểm tra tiến độ cấp sổ"
    assert warnings_for({**f, "remaining_vnd": 120, "legal_level": 5, "min_legal_level": 5}, RULES) == []
