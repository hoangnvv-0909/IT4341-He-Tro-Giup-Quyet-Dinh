import { Badge, Button, Group, SegmentedControl, Table, Text, Title } from "@mantine/core";
import { IconX } from "@tabler/icons-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { CODES, NAMES, num, pct, rankOf } from "./labels";
import type { Apartment, Meta, Method, Result } from "./types";

interface Props { meta: Meta; result: Result; apartments: Map<number, Apartment>; method: Method; setMethod: (m: Method) => void; onClose: () => void }

export function HowItWorks({ meta, result, apartments, method, setMethod, onClose }: Props) {
  const [all, setAll] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => title.current?.focus(), []);
  const k = result.counts, z = result.zone, cr = result.consistency_ratio;
  const broke = (c: string) => result.infeasible.filter((x) => x.reasons.some((r) => r.code === c)).length;
  const list = [...result.ranked].sort((a, b) => rankOf(a, method) - rankOf(b, method));
  const rows = all ? list : list.slice(0, 8);
  const name = (id: number) => apartments.get(id)!.title.replace("Căn hộ ", "");
  const warned = (c: string) => result.ranked.filter((r) => r.warnings.some((w) => w.code === c)).length;

  return (
    <section className="explain" aria-label="Cách tính">
      <Group justify="space-between" wrap="nowrap" mb="xs">
        <div>
          <Title order={2} size="h3" ref={title} tabIndex={-1}>Cách tính</Title>
          <Text c="dimmed">Từng bước từ {k.total} căn đến bảng xếp hạng.</Text>
        </div>
        <Button variant="default" style={{ flexShrink: 0 }} leftSection={<IconX size={18} />} onClick={onClose}>Đóng</Button>
      </Group>

      <Step code="F1" title="Lọc điều kiện (phương pháp hội)" from={k.total} to={k.feasible}>
        <Text size="sm">Căn phải đạt mọi điều kiện. Một căn có thể vi phạm nhiều điều kiện cùng lúc.</Text>
        <Group gap="xs" mt={6}>
          <Badge variant="light" color="gray" tt="none" size="lg">R1 vượt ngân sách: {broke("R1")}</Badge>
          <Badge variant="light" color="gray" tt="none" size="lg">R3 thiếu phòng ngủ: {broke("R3")}</Badge>
          <Badge variant="light" color="gray" tt="none" size="lg">R4 giấy tờ chưa đạt: {broke("R4")}</Badge>
          <Badge variant="light" color="gray" tt="none" size="lg">R5 ngoài khu vực: {broke("R5")}</Badge>
        </Group>
      </Step>

      <Step code="R6" title="Vùng giao tốt nhất" from={k.feasible} to={k.in_zone}>
        <Text size="sm">{!z.circles ? "Không địa điểm nào đặt giới hạn km, nên bước này không loại căn nào."
          : k.in_zone === k.feasible && z.best < z.circles ? `Căn tốt nhất nằm trong ${z.best}/${z.circles} vòng tròn; bước này không loại căn nào.`
          : `Căn tốt nhất nằm trong ${z.best}/${z.circles} vòng tròn. ${k.in_zone < k.feasible ? "Chỉ giữ các căn đạt mức này." : "Bước này không loại căn nào."}`}{" "}
          Mức này tính từ chính các căn đang xét, không phải ngưỡng cố định.</Text>
      </Step>

      <Step code="F2" title="Lọc căn bị trội" from={k.in_zone} to={k.ranked}>
        <Text size="sm">Loại căn thua hoặc bằng một căn khác ở mọi tiêu chí và thua ở ít nhất một.</Text>
        {result.dominated.length > 0 && <Text size="sm" c="dimmed" mt={4}>{result.dominated.slice(0, 4).map((d) => `${name(d.id)} thua ${name(d.dominated_by)}`).join(" · ")}{result.dominated.length > 4 && ` · và ${result.dominated.length - 4} căn khác`}</Text>}
      </Step>

      <Step code="F3" title={cr === null ? "Trọng số cho trực tiếp" : "Trọng số bằng AHP"}
        aside={cr !== null && <Badge size="lg" tt="none" color={cr < meta.params.cr_threshold ? "leaf" : "orange.9"}>CR = {num(cr, 3)} {cr < meta.params.cr_threshold ? "< " : "≥ "}{num(meta.params.cr_threshold, 1)}</Badge>}>
        <Text size="sm">{cr === null ? "Trọng số = điểm trên thanh trượt chia cho tổng điểm. Cách này không có chỉ số nhất quán."
          : "Vector riêng chính của ma trận so sánh cặp 6 × 6. CR là chỉ số nhất quán của Saaty."}</Text>
        <Scroll><Table.Thead><Head first="" /></Table.Thead><Table.Tbody><Table.Tr><Table.Td>Trọng số w</Table.Td>{CODES.map((c) => <Table.Td key={c}>{pct(result.weights[c], 1)}</Table.Td>)}</Table.Tr></Table.Tbody></Scroll>
      </Step>

      <Step code="F4" title="Xếp hạng" aside={result.agreement !== null && <Badge size="lg" tt="none" variant="light">Spearman {num(result.agreement, 2)}</Badge>}>
        <Text fw={600} size="sm" mt={4}>Điểm chuẩn hóa r (0 đến 1)</Text>
        <Text size="sm" c="dimmed">Giá, đi lại: min / x. Pháp lý, an ninh, tiện ích: x / max. Diện tích: exp(−z²/2) với z = (x − x₀) / σ.</Text>
        <Scroll><Table.Thead><Head first="Căn" /></Table.Thead><Table.Tbody>
          {rows.map((r) => <Table.Tr key={r.id}><Table.Td>{name(r.id)}</Table.Td>{CODES.map((c) => <Table.Td key={c}>{num(r.normalized[c], 2)}</Table.Td>)}</Table.Tr>)}
        </Table.Tbody></Scroll>
        <Text fw={600} size="sm" mt="md">So hạng hai phương pháp</Text>
        <Text size="sm" c="dimmed">WSM: tổng của w × r. TOPSIS: S⁻ / (S* + S⁻), gần căn lý tưởng và xa căn tệ nhất.</Text>
        <Scroll><Table.Thead><Table.Tr><Table.Th>Căn</Table.Th><Table.Th>Điểm WSM</Table.Th><Table.Th>Hạng WSM</Table.Th><Table.Th>Điểm TOPSIS</Table.Th><Table.Th>Hạng TOPSIS</Table.Th></Table.Tr></Table.Thead><Table.Tbody>
          {rows.map((r) => <Table.Tr key={r.id}><Table.Td>{name(r.id)}</Table.Td><Table.Td>{num(r.wsm_score, 3)}</Table.Td><Table.Td fw={600}>{r.wsm_rank}</Table.Td><Table.Td>{num(r.topsis_score, 3)}</Table.Td><Table.Td fw={600}>{r.topsis_rank}</Table.Td></Table.Tr>)}
        </Table.Tbody></Scroll>
        <Group justify="space-between" mt="sm">
          {list.length > 8 ? <Button size="compact-sm" variant="subtle" onClick={() => setAll(!all)}>{all ? "Thu gọn bảng" : `Xem đủ ${list.length} căn`}</Button> : <span />}
          <Group gap="xs"><Text size="sm">Xếp danh sách theo</Text>
            <SegmentedControl size="xs" value={method} onChange={(v) => setMethod(v as Method)} data={[{ value: "wsm", label: "WSM" }, { value: "topsis", label: "TOPSIS" }]} /></Group>
        </Group>
      </Step>

      <Step code="F5" title="Luật cảnh báo">
        <Text size="sm">Nếu tiền còn lại dưới 6 tháng chi tiêu thì nhắc quỹ dự phòng: {warned("reserve_low")} căn.</Text>
        <Text size="sm">Nếu giấy tờ ở đúng mức tối thiểu và chưa có sổ thì nhắc kiểm tra: {warned("legal_at_minimum")} căn.</Text>
      </Step>
    </section>
  );
}

function Step({ code, title, from, to, aside, children }: { code: string; title: string; from?: number; to?: number; aside?: ReactNode; children: ReactNode }) {
  return (
    <div className="xstep">
      <span className="xcode">{code}</span>
      <div>
        <Group justify="space-between" gap="xs"><Title order={3} size="h5">{title}</Title>
          {from !== undefined ? <span className="fromto">{from} → <b>{to}</b> căn</span> : aside}</Group>
        {children}
      </div>
    </div>
  );
}
const Head = ({ first }: { first: string }) => <Table.Tr><Table.Th>{first}</Table.Th>{CODES.map((c) => <Table.Th key={c}>{NAMES[c]}</Table.Th>)}</Table.Tr>;
const Scroll = ({ children }: { children: ReactNode }) => <Table.ScrollContainer minWidth={520}><Table className="nums" verticalSpacing={5}>{children}</Table></Table.ScrollContainer>;
