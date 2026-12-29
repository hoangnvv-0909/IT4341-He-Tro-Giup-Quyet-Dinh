import { Alert, Button, Loader, Text } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { IconArrowRight, IconCheck, IconHome2 } from "@tabler/icons-react";
import { useEffect, useMemo, useState } from "react";
import { DetailPanel } from "./DetailPanel";
import { HowItWorks } from "./HowItWorks";
import { MapView } from "./MapView";
import { Needs } from "./Needs";
import { Priorities } from "./Priorities";
import { Results } from "./Results";
import type { Meta, Method, PlaceKind } from "./types";
import { DEFAULT_KM, hasWeights, newId, useAdvisor } from "./useAdvisor";
import { KINDS } from "./labels";

const STEPS = ["Nhu cầu", "Ưu tiên", "Gợi ý"];

export function App() {
  const [meta, setMeta] = useState<Meta | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    fetch("api/meta").then((r) => { if (!r.ok) throw new Error(); return r.json(); }).then(setMeta).catch(() => setFailed(true));
  }, []);
  if (failed) return <Alert m="xl" color="red" title="Không tải được dữ liệu">Hãy chạy scripts/make_apartments.py rồi khởi động lại máy chủ.</Alert>;
  if (!meta) return <div className="center"><Loader /></div>;
  return <Advisor meta={meta} />;
}

function Advisor({ meta }: { meta: Meta }) {
  const advisor = useAdvisor(meta);
  const { form, update, result, error, busy, problem } = advisor;
  const [step, setStep] = useState(1);
  const [adding, setAdding] = useState<PlaceKind | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [method, setMethod] = useState<Method>("wsm");
  const [explain, setExplain] = useState(false);
  const mobile = useMediaQuery("(max-width: 900px)", window.innerWidth <= 900) ?? false;
  const apartments = useMemo(() => new Map(meta.apartments.map((a) => [a.id, a])), [meta]);
  const ready = !problem && hasWeights(form);
  const chosen = step === 3 && result && !result.provisional ? result.ranked.find((r) => r.id === selected) ?? null : null;

  const go = (n: number) => { setAdding(null); setExplain(false); setStep(n); };
  useEffect(() => { if (step === 3 && !ready) setStep(problem ? 1 : 2); }, [step, ready, problem]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setAdding(null); setExplain(false); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const addPlace = (lat: number, lon: number) => {
    if (!adding) return;
    const same = form.places.filter((p) => p.kind === adding).length;
    update({ places: [...form.places, { id: newId(), name: KINDS[adding] + (same ? ` ${same + 1}` : ""), kind: adding, lat, lon, days: 5, max_km: DEFAULT_KM }] });
    setAdding(null);
  };

  const enabled = (n: number) => n === 1 || (n === 2 ? !problem : ready);
  const status = problem ?? error ?? (!result ? "" : result.counts.in_zone ? `${result.counts.in_zone} căn phù hợp nhu cầu` : "Chưa có căn nào phù hợp");

  return (
    <div className={`app step-${step}`}>
      <header className="top">
        <div className="brand"><IconHome2 size={24} aria-hidden /> <span>Chọn nhà Hà Nội</span></div>
        <nav aria-label="Các bước">
          {STEPS.map((t, i) => {
            const n = i + 1, done = n < step;
            return (
              <button key={t} className="step" aria-current={n === step ? "step" : undefined} disabled={!enabled(n)}
                title={enabled(n) ? undefined : problem ?? "Trả lời đủ các câu so sánh, hoặc dùng chế độ nhanh"} onClick={() => go(n)}>
                <span className="dot">{done ? <IconCheck size={15} stroke={3} aria-hidden /> : n}</span>{t}
              </button>
            );
          })}
        </nav>
        <span className="demo">Dữ liệu giả lập</span>
      </header>

      <main className="panel">
        <div className="scroll" key={step}>
          {step === 1 && <Needs meta={meta} form={form} update={update} adding={adding} setAdding={setAdding} />}
          {step === 2 && <Priorities meta={meta} form={form} update={update} result={result} busy={busy} />}
          {step === 3 && (error ? <Alert color="red" title="Có lỗi">{error}</Alert>
            : !result || result.provisional ? <div className="center"><Loader /></div>
            : <Results meta={meta} result={result} apartments={apartments} method={method} selected={selected} onSelect={setSelected}
                onExplain={() => setExplain(true)} onEdit={go} zoneOnly={form.zone_only} budget={form.budget_ty!} mobile={mobile} />)}
        </div>
        {step < 3 && (
          <footer className="foot">
            <Text size="sm" role="status" c={problem || error ? "red.8" : "dimmed"} fw={problem || error ? 600 : 400}>{status}</Text>
            <Button size="md" rightSection={<IconArrowRight size={18} />} disabled={!enabled(step + 1)} onClick={() => go(step + 1)}>
              {step === 1 ? "Tiếp tục" : "Xem gợi ý"}
            </Button>
          </footer>
        )}
      </main>

      <section className="map" aria-label="Bản đồ">
        <MapView meta={meta} form={form} result={result} apartments={apartments} step={step} method={method} selected={chosen}
          adding={adding !== null} onAdd={addPlace} onSelect={(id) => { setSelected(id); setExplain(false); }}
          onMove={(id, lat, lon) => update({ places: form.places.map((p) => (p.id === id ? { ...p, lat, lon } : p)) })} />
        {adding && <div className="hint" role="status">Bấm lên bản đồ để đặt {KINDS[adding].toLowerCase()}. Nhấn Esc để hủy.</div>}
        {chosen && !mobile && !explain && (
          <aside className="detail"><DetailPanel r={chosen} meta={meta} result={result!} apartment={apartments.get(chosen.id)!} onClose={() => setSelected(null)} /></aside>
        )}
      </section>
      {explain && step === 3 && result && !result.provisional && (
        <HowItWorks meta={meta} result={result} apartments={apartments} method={method} setMethod={setMethod} onClose={() => setExplain(false)} />
      )}
    </div>
  );
}
