import { Accordion, Alert, Button, Checkbox, Group, Modal, Stack, Table, Text, Title } from "@mantine/core";
import { IconAlertTriangle, IconCalculator, IconScale } from "@tabler/icons-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { DetailPanel } from "./DetailPanel";
import { CODES, ICONS, NAMES, num, rankOf, rawText, scoreOf, ty } from "./labels";
import type { Apartment, Meta, Method, Ranked, Result } from "./types";

interface Props {
  meta: Meta; result: Result; apartments: Map<number, Apartment>; method: Method; selected: number | null;
  onSelect: (id: number | null) => void; onExplain: () => void; onEdit: (step: number) => void;
  zoneOnly: boolean; budget: number; mobile: boolean;
}
const TOP = 5;

export function Results(props: Props) {
  const { meta, result, apartments, method, selected, onSelect, onExplain, onEdit, mobile } = props;
  const [all, setAll] = useState(false);
  const [picked, setPicked] = useState<number[]>([]);
  const [open, setOpen] = useState(false);
  const list = useMemo(() => [...result.ranked].sort((a, b) => rankOf(a, method) - rankOf(b, method)), [result, method]);
  const picks = list.filter((r) => picked.includes(r.id));
  const k = result.counts;

  // chọn từ bản đồ: mở rộng danh sách nếu cần rồi cuộn tới thẻ
  const at = list.findIndex((r) => r.id === selected);
  const shown = all || at >= TOP ? list : list.slice(0, TOP);
  const refs = useRef(new Map<number, HTMLElement>());
  useEffect(() => { if (selected !== null) refs.current.get(selected)?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, [selected]);

  if (!list.length) return <Stack gap="lg"><Empty {...props} /><Excluded result={result} apartments={apartments} onSelect={onSelect} /></Stack>;
  return (
    <Stack gap="md">
      <Group justify="space-between" wrap="nowrap">
        <Title order={2} size="h3">{k.ranked} căn hợp với bạn</Title>
        <Button variant="default" leftSection={<IconCalculator size={18} />} onClick={onExplain}>Cách tính</Button>
      </Group>
      <ol className="funnel" aria-label="Số căn còn lại sau mỗi bước">
        <li><b>{k.total}</b>căn ban đầu</li>
        <li><b>{k.feasible}</b>đạt điều kiện</li>
        <li><b>{k.in_zone}</b>{props.zoneOnly ? "gần nơi cần đến" : "không lọc vị trí"}</li>
        <li><b>{k.ranked}</b>được xếp hạng</li>
      </ol>
      <ZoneNote result={result} />
      {method === "topsis" && <Text size="sm" c="dimmed">Đang xếp theo TOPSIS. Đổi lại trong mục Cách tính.</Text>}

      {shown.map((r) => (
        <Card key={r.id} r={r} a={apartments.get(r.id)!} method={method} on={r.id === selected} places={result.places.length}
          setRef={(el) => { if (el) refs.current.set(r.id, el); else refs.current.delete(r.id); }}
          onClick={() => onSelect(r.id === selected ? null : r.id)}
          picked={picked.includes(r.id)} canPick={picks.length < 3 || picked.includes(r.id)}
          onPick={(on) => setPicked(on ? [...picks.map((p) => p.id), r.id] : picked.filter((i) => i !== r.id))}>
          {mobile && r.id === selected && <div className="inline"><DetailPanel r={r} meta={meta} result={result} apartment={apartments.get(r.id)!} /></div>}
        </Card>
      ))}
      {list.length > TOP && at < TOP && (
        <Button variant="subtle" onClick={() => setAll(!all)}>{all ? `Chỉ xem ${TOP} căn đầu` : `Xem tất cả ${list.length} căn`}</Button>
      )}
      <Excluded result={result} apartments={apartments} onSelect={onSelect} />
      <Text size="sm" c="dimmed">
        Khoảng cách ước tính bằng đường chim bay nhân {num(meta.params.road_factor, 1)}. Bạn là người quyết định cuối cùng: hãy xem nhà và kiểm tra giấy tờ trước khi đặt cọc.
      </Text>
      <Button variant="light" onClick={() => onEdit(2)}>Đổi ưu tiên</Button>

      {picks.length > 0 && (
        <div className="tray">
          <Text size="sm" fw={600}>{picks.length === 1 ? "Chọn thêm 1 hoặc 2 căn để so sánh" : `Đã chọn ${picks.length} căn`}</Text>
          <Group gap="xs" wrap="nowrap">
            <Button size="sm" variant="subtle" onClick={() => setPicked([])}>Bỏ chọn</Button>
            <Button size="sm" leftSection={<IconScale size={18} />} disabled={picks.length < 2} onClick={() => setOpen(true)}>So sánh</Button>
          </Group>
        </div>
      )}
      <Modal opened={open && picks.length > 1} onClose={() => setOpen(false)} title={<b>So sánh {picks.length} căn</b>} size="xl" radius="lg" zIndex={2000}>
        <CompareTable rows={picks} meta={meta} result={result} apartments={apartments} method={method} />
      </Modal>
    </Stack>
  );
}

function ZoneNote({ result }: { result: Result }) {
  const { circles, best, expand_km } = result.zone;
  if (!circles || best === circles || expand_km === null) return null;
  const more = num(Math.ceil(expand_km * 10) / 10, 1);
  return (
    <Alert color="yellow" icon={<IconAlertTriangle />} title={circles === 1 ? "Không có căn nào trong vòng tròn" : `Không có căn nào gần cả ${circles} nơi`}>
      {best > 0 && `Các căn dưới đây gần nhiều nhất ${best} nơi. `}
      Nới mỗi vòng thêm khoảng {more} km sẽ có căn {circles === 1 ? "nằm trong vòng" : `gần cả ${circles} nơi`}. Lưu ý: khi đó app chỉ giữ những căn như vậy, nên danh sách có thể ngắn lại.
    </Alert>
  );
}

interface CardProps {
  r: Ranked; a: Apartment; method: Method; on: boolean; places: number; onClick: () => void;
  picked: boolean; canPick: boolean; onPick: (on: boolean) => void; setRef: (el: HTMLElement | null) => void; children?: React.ReactNode;
}
function Card({ r, a, method, on, places, onClick, picked, canPick, onPick, setRef, children }: CardProps) {
  return (
    <article className={`card${on ? " on" : ""}`} ref={setRef}>
      <button className="card-main" aria-expanded={on} onClick={onClick}>
        <span className="card-head">
          <span className="rank">{rankOf(r, method)}</span>
          <span className="card-title"><b>{a.title}</b>
            <span>{ty(a.price_vnd)} · {num(a.size_m2)} m² · {a.bedrooms} phòng ngủ · {places > 1 ? "đi lại" : "cách"}{"\u00a0"}{num(r.raw.c2, 1)}{"\u00a0"}km</span></span>
          <span className="score"><b>{num(scoreOf(r, method) * 100)}</b><small>/100</small></span>
        </span>
        <span className="meters">
          {CODES.map((c) => { const Icon = ICONS[c]; return (
            <span key={c} title={`${NAMES[c]}: ${num(r.normalized[c] * 100)}/100`}><i><i style={{ width: `${r.normalized[c] * 100}%` }} /></i><em><Icon size={14} aria-hidden />{NAMES[c]}</em></span>
          ); })}
        </span>
      </button>
      <div className="card-foot">
        <span className="tags">
          {r.strengths.length > 0 && <span className="tag good">Mạnh: {r.strengths.map((c) => NAMES[c].toLowerCase()).join(", ")}</span>}
          {r.weaknesses.length > 0 && <span className="tag">Yếu: {r.weaknesses.map((c) => NAMES[c].toLowerCase()).join(", ")}</span>}
        </span>
        <Checkbox size="sm" className="pick" label="So sánh" checked={picked} disabled={!canPick} aria-label={`So sánh ${a.title}`} onChange={(e) => onPick(e.currentTarget.checked)} />
      </div>
      {r.warnings.map((w) => <p key={w.code} className="warnline"><IconAlertTriangle size={16} aria-hidden /> {w.message}</p>)}
      {children}
    </article>
  );
}

function CompareTable({ rows, meta, result, apartments, method }: { rows: Ranked[]; meta: Meta; result: Result; apartments: Map<number, Apartment>; method: Method }) {
  return (
    <>
      <Table.ScrollContainer minWidth={480}>
        <Table verticalSpacing="sm">
          <Table.Thead><Table.Tr><Table.Th />{rows.map((r) => <Table.Th key={r.id}>#{rankOf(r, method)} {apartments.get(r.id)!.title}</Table.Th>)}</Table.Tr></Table.Thead>
          <Table.Tbody>
            {CODES.flatMap((c) => {
              const best = Math.max(...rows.map((r) => r.normalized[c])), differ = rows.some((r) => best - r.normalized[c] > 1e-9);
              const many = c === "c2" && result.places.length > 1;
              return [
                <Table.Tr key={c}><Table.Th>{many ? "Đi lại trung bình" : NAMES[c]}</Table.Th>
                  {rows.map((r) => <Table.Td key={r.id} className={differ && best - r.normalized[c] < 1e-9 ? "best" : ""}>{rawText(c, r, meta)}</Table.Td>)}</Table.Tr>,
                ...(many ? result.places.map((p, i) => (
                  <Table.Tr key={p.id}><Table.Td pl="xl" c="dimmed">{p.name}</Table.Td>
                    {rows.map((r) => <Table.Td key={r.id} className={r.inside[i] ? "best" : ""}>{num(r.distances_km[i], 1)} km</Table.Td>)}</Table.Tr>)) : []),
              ];
            })}
          </Table.Tbody>
        </Table>
      </Table.ScrollContainer>
      <Text size="sm" c="dimmed" mt="sm">Ô tô màu là căn tốt nhất ở tiêu chí đó{result.places.length > 1 ? "; ở từng địa điểm là căn nằm trong vòng tròn mong muốn" : ""}.</Text>
    </>
  );
}

function Excluded({ result, apartments, onSelect }: { result: Result; apartments: Map<number, Apartment>; onSelect: (id: number) => void }) {
  return (
    <Accordion variant="separated" radius="lg">
      {result.dominated.length > 0 && (
        <Accordion.Item value="dominated">
          <Accordion.Control>Căn kém hơn hẳn căn khác ({result.dominated.length})</Accordion.Control>
          <Accordion.Panel>
            <Text size="sm" c="dimmed" mb="xs">Mỗi căn này thua hoặc chỉ bằng một căn khác ở mọi tiêu chí, nên không được xếp hạng.</Text>
            {result.dominated.map((d) => (
              <div key={d.id} className="out"><b>{apartments.get(d.id)!.title}</b> thua{" "}
                <button className="link" onClick={() => onSelect(d.dominated_by)}>{apartments.get(d.dominated_by)!.title}</button></div>
            ))}
          </Accordion.Panel>
        </Accordion.Item>
      )}
      {result.infeasible.length > 0 && (
        <Accordion.Item value="infeasible">
          <Accordion.Control>Căn không đạt điều kiện ({result.infeasible.length})</Accordion.Control>
          <Accordion.Panel>
            {result.infeasible.map((d) => (
              <div key={d.id} className="out"><b>{apartments.get(d.id)!.title}</b>{d.reasons.map((r) => <div key={r.code}>{r.detail}</div>)}</div>
            ))}
          </Accordion.Panel>
        </Accordion.Item>
      )}
    </Accordion>
  );
}

const RELAX: Record<string, string> = {
  R1: "tăng ngân sách", R3: "giảm số phòng ngủ", R4: "chấp nhận mức giấy tờ thấp hơn", R5: "chọn thêm khu vực",
};
function Empty({ result, budget, onEdit }: Props) {
  const x = result.relax!;
  return (
    <Stack gap="sm">
      <Title order={2} size="h3">Chưa có căn nào phù hợp</Title>
      <Text>{x.unlocks
        ? `Cách nhanh nhất là ${RELAX[x.constraint]}: riêng điều kiện này đang loại ${x.unlocks} căn đã đạt mọi điều kiện khác.`
        : `Cần nới từ hai điều kiện trở lên. Nên bắt đầu bằng cách ${RELAX[x.constraint]}, vì điều kiện này loại nhiều căn nhất (${x.violated[x.constraint]} căn).`}</Text>
      {x.min_budget_vnd !== null && x.min_budget_vnd > budget * 1e9 && <Text>Nếu giữ nguyên các điều kiện khác, bạn cần khoảng {num(Math.ceil(x.min_budget_vnd / 1e7) / 100, 2)} tỷ.</Text>}
      <Group><Button onClick={() => onEdit(1)}>Sửa nhu cầu</Button></Group>
    </Stack>
  );
}
