import { Alert, Button, Group, Paper, Progress, SegmentedControl, Slider, Stack, Text, Title, UnstyledButton } from "@mantine/core";
import { IconAlertTriangle, IconArrowLeft, IconCircleCheck, IconPencil } from "@tabler/icons-react";
import { useState } from "react";
import { CODES, HELP, ICONS, NAMES, num, pairSentence, pct, SCALE } from "./labels";
import type { Code, Form, Meta, Result } from "./types";

interface Props { meta: Meta; form: Form; update: (p: Partial<Form>) => void; result: Result | null; busy: boolean }

export function Priorities({ meta, form, update, result, busy }: Props) {
  return (
    <Stack gap="lg">
      <div>
        <Title order={2} size="h3">Điều gì quan trọng với bạn?</Title>
        <Text c="dimmed">Câu trả lời quyết định căn nào được xếp trước.</Text>
      </div>
      <SegmentedControl fullWidth size="md" value={form.mode} onChange={(v) => update({ mode: v as Form["mode"] })} aria-label="Cách nhập ưu tiên"
        data={[{ value: "ahp", label: "So sánh từng cặp" }, { value: "quick", label: "Chế độ nhanh" }]} />
      {form.mode === "ahp" ? <Compare meta={meta} form={form} update={update} result={result} busy={busy} /> : <Sliders form={form} update={update} />}
    </Stack>
  );
}

function Compare({ meta, form, update, result, busy }: Props) {
  const total = meta.pairs.length;
  const done = form.pairs.filter((v) => v !== null).length;
  const [at, setAt] = useState<number | null>(() => { const i = form.pairs.indexOf(null); return i < 0 ? null : i; });

  const answer = (i: number, v: number) => {
    const pairs = form.pairs.map((x, k) => (k === i ? v : x));
    update({ pairs });
    const later = pairs.findIndex((x, k) => k > i && x === null), any = pairs.indexOf(null);
    setAt(later >= 0 ? later : any >= 0 ? any : null);
  };
  const restart = () => { update({ pairs: meta.pairs.map(() => null) }); setAt(0); };

  if (at === null) return <Summary meta={meta} form={form} result={busy ? null : result} onEdit={setAt} onRestart={restart} />;
  const pair = meta.pairs[at], value = form.pairs[at];
  return (
    <Paper p="lg" radius="lg" withBorder>
      <Group justify="space-between" mb={6}>
        <Text fw={600}>Câu {at + 1}/{total}</Text>
        <Text size="sm" c="dimmed">Đã trả lời {done}/{total}</Text>
      </Group>
      <Progress value={(done / total) * 100} aria-label="Tiến độ trả lời" />
      <Title order={3} size="h4" ta="center" mt="xl" mb="md">Với bạn, điều nào quan trọng hơn?</Title>
      <div className="versus">{pair.map((c) => <Side key={c} code={c} />)}</div>
      <div className="scale" role="group" aria-label="Mức quan trọng">
        {SCALE.map((v, k) => {
          const on = value !== null && Math.abs(value - v) < 1e-9;
          return (
            <button key={k} className={`lvl d${Math.abs(k - 3)}`} aria-pressed={on} aria-label={pairSentence(pair, v)} title={pairSentence(pair, v)} onClick={() => answer(at, v)}>
              <i /><span>{["Hơn rất nhiều", "Hơn nhiều", "Hơn", "Ngang nhau", "Hơn", "Hơn nhiều", "Hơn rất nhiều"][k]}</span>
            </button>
          );
        })}
      </div>
      <Text ta="center" size="sm" c="dimmed" mih={22}>{value !== null ? `Bạn đã chọn: ${pairSentence(pair, value)}.` : "Bấm một mức, câu tiếp theo sẽ tự hiện."}</Text>
      <Group justify="space-between" mt="lg">
        <Button variant="subtle" leftSection={<IconArrowLeft size={18} />} disabled={at === 0} onClick={() => setAt(at - 1)}>Câu trước</Button>
        {value !== null && <Button variant="light" onClick={() => setAt(done === total ? null : at + 1 < total ? at + 1 : form.pairs.indexOf(null))}>{done === total ? "Về kết quả" : "Câu sau"}</Button>}
      </Group>
    </Paper>
  );
}

function Side({ code }: { code: Code }) {
  const Icon = ICONS[code];
  return <div className="side"><Icon size={34} stroke={1.6} aria-hidden /><b>{NAMES[code]}</b><small>{HELP[code]}</small></div>;
}

function Summary({ meta, form, result, onEdit, onRestart }: { meta: Meta; form: Form; result: Result | null; onEdit: (i: number) => void; onRestart: () => void }) {
  const ok = result && !result.provisional && result.consistency_ratio !== null ? result : null;
  const bad = ok?.inconsistent_pair ?? null;
  return (
    <Stack gap="md">
      {ok && bad === null && (
        <Alert color="leaf" icon={<IconCircleCheck />} title="Các câu trả lời nhất quán">Chỉ số CR = {num(ok.consistency_ratio!, 3)}, dưới ngưỡng {num(meta.params.cr_threshold, 1)}.</Alert>
      )}
      {ok && bad !== null && <Conflict meta={meta} form={form} result={ok} index={bad} onEdit={onEdit} />}
      {ok && (
        <Paper p="lg" radius="lg" withBorder>
          <Title order={3} size="h5" mb="sm">Mức ưu tiên của bạn</Title>
          <WeightBars weights={ok.weights} />
        </Paper>
      )}
      <Paper p="lg" radius="lg" withBorder>
        <Group justify="space-between" mb="xs">
          <Title order={3} size="h5">Câu trả lời của bạn</Title>
          <Button variant="subtle" size="compact-sm" onClick={onRestart}>Làm lại từ đầu</Button>
        </Group>
        {meta.pairs.map((p, i) => (
          <UnstyledButton key={i} className={`answer${i === bad ? " bad" : ""}`} onClick={() => onEdit(i)}>
            <span>{i + 1}. {pairSentence(p, form.pairs[i]!)}</span><IconPencil size={16} aria-label="Sửa" />
          </UnstyledButton>
        ))}
      </Paper>
    </Stack>
  );
}

function Conflict({ meta, form, result, index, onEdit }: { meta: Meta; form: Form; result: Result; index: number; onEdit: (i: number) => void }) {
  const [a, b] = meta.pairs[index], wa = result.weights[a], wb = result.weights[b];
  const [hi, lo, ratio] = wa >= wb ? [a, b, wa / wb] : [b, a, wb / wa];
  return (
    <Alert color="orange" icon={<IconAlertTriangle />} title="Có câu trả lời mâu thuẫn nhau">
      <Text size="sm">
        Câu nên xem lại: <b>{pairSentence(meta.pairs[index], form.pairs[index]!)}</b>. Nhưng tính chung cả {meta.pairs.length} câu thì{" "}
        {ratio < 1.15 ? `${NAMES[a].toLowerCase()} và ${NAMES[b].toLowerCase()} gần như ngang nhau` : `${NAMES[hi].toLowerCase()} quan trọng gấp khoảng ${num(ratio, 1)} lần ${NAMES[lo].toLowerCase()}`}.
      </Text>
      <Text size="sm" mt={4}>Chỉ số CR = {num(result.consistency_ratio!, 3)}, nên dưới {num(meta.params.cr_threshold, 1)}. Bạn vẫn xem được gợi ý.</Text>
      <Button mt="sm" color="orange.9" size="sm" onClick={() => onEdit(index)}>Sửa câu này</Button>
    </Alert>
  );
}

function WeightBars({ weights }: { weights: Record<Code, number> }) {
  const top = Math.max(...Object.values(weights));
  return (
    <Stack gap={8}>
      {[...CODES].sort((a, b) => weights[b] - weights[a]).map((c) => {
        const Icon = ICONS[c];
        return (
          <div key={c} className="wbar">
            <span><Icon size={18} aria-hidden /> {NAMES[c]}</span>
            <i><i style={{ width: `${(weights[c] / top) * 100}%` }} /></i><b>{pct(weights[c])}</b>
          </div>
        );
      })}
    </Stack>
  );
}

function Sliders({ form, update }: { form: Form; update: (p: Partial<Form>) => void }) {
  const sum = CODES.reduce((s, c) => s + form.importance[c], 0);
  return (
    <Paper p="lg" radius="lg" withBorder>
      <Text size="sm" c="dimmed" mb="md">0 là bỏ qua, 9 là rất quan trọng.</Text>
      <Stack gap="lg">
        {CODES.map((c) => {
          const Icon = ICONS[c], v = form.importance[c];
          return (
            <div key={c}>
              <Group justify="space-between" wrap="nowrap" gap="xs">
                <Group gap={8} wrap="nowrap"><Icon size={20} aria-hidden /><div><Text fw={600} lh={1.3}>{NAMES[c]}</Text><Text size="sm" c="dimmed" lh={1.3}>{HELP[c]}</Text></div></Group>
                <Text fw={600} c={v ? "leaf.8" : "dimmed"}>{v ? pct(v / sum) : "Bỏ qua"}</Text>
              </Group>
              <Slider mt={6} min={0} max={9} step={1} value={v} thumbLabel={NAMES[c]} onChange={(x) => update({ importance: { ...form.importance, [c]: x } })} />
            </div>
          );
        })}
      </Stack>
      {sum === 0 && <Alert mt="md" color="orange">Đặt ít nhất một ưu tiên lớn hơn 0.</Alert>}
    </Paper>
  );
}
