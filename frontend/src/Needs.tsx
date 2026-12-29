import { ActionIcon, Button, Checkbox, Chip, Group, NumberInput, Paper, Select, Stack, Switch, Text, TextInput, Title } from "@mantine/core";
import { IconBriefcase, IconSchool, IconTrash } from "@tabler/icons-react";
import { KINDS, num } from "./labels";
import type { Form, Meta, Place, PlaceKind } from "./types";
import { MAX_PLACES } from "./useAdvisor";

interface Props {
  meta: Meta; form: Form; update: (p: Partial<Form>) => void;
  adding: PlaceKind | null; setAdding: (k: PlaceKind | null) => void;
}
const PLACE_ICON = { work: IconBriefcase, school: IconSchool };
const toNum = (v: string | number) => (v === "" || !Number.isFinite(Number(v)) ? null : Number(v));
const vi = { decimalSeparator: ",", thousandSeparator: ".", allowNegative: false } as const;

export function Needs({ meta, form, update, adding, setAdding }: Props) {
  const patch = (id: string, p: Partial<Place>) => update({ places: form.places.map((x) => (x.id === id ? { ...x, ...p } : x)) });
  const full = form.places.length >= MAX_PLACES;
  const all = form.area_ids.length === meta.areas.length;
  return (
    <Stack gap="lg">
      <div>
        <Title order={2} size="h3">Bạn cần căn hộ thế nào?</Title>
        <Text c="dimmed">Bản đồ cập nhật ngay khi bạn thay đổi.</Text>
      </div>

      <Paper component="section" p="md" radius="lg" withBorder>
        <Title order={3} size="h5" mb={4}>Gia đình thường đi đâu?</Title>
        <Text size="sm" c="dimmed" mb="sm">Kéo ghim trên bản đồ để đổi vị trí. Để trống số km nếu xa bao nhiêu cũng được.</Text>
        <Stack gap="sm">
          {form.places.map((p) => {
            const Icon = PLACE_ICON[p.kind];
            return (
              <div key={p.id} className={`place ${p.kind}`}>
                <Group wrap="nowrap" gap="xs">
                  <TextInput flex={1} maxLength={60} value={p.name} placeholder={KINDS[p.kind]} leftSection={<Icon size={18} />}
                    aria-label={`Tên ${KINDS[p.kind].toLowerCase()}`} onChange={(e) => patch(p.id, { name: e.currentTarget.value })} />
                  <ActionIcon variant="subtle" color="gray" size="lg" aria-label={`Xóa ${p.name || KINDS[p.kind]}`}
                    onClick={() => update({ places: form.places.filter((x) => x.id !== p.id) })}><IconTrash size={18} /></ActionIcon>
                </Group>
                <Group grow gap="xs" mt="xs">
                  <NumberInput {...vi} label="Muốn cách trong" suffix=" km" min={0.1} max={100} clampBehavior="none" placeholder="Không giới hạn"
                    value={p.max_km ?? ""} onChange={(v) => patch(p.id, { max_km: toNum(v) })} />
                  <Select label="Số ngày đi" allowDeselect={false} value={String(p.days)} onChange={(v) => v && patch(p.id, { days: Number(v) })}
                    data={[1, 2, 3, 4, 5, 6, 7].map((n) => ({ value: String(n), label: `${n} ngày/tuần` }))} />
                </Group>
              </div>
            );
          })}
          <Group gap="xs">
            {(["work", "school"] as const).map((k) => {
              const Icon = PLACE_ICON[k];
              return (
                <Button key={k} variant={adding === k ? "filled" : "light"} leftSection={<Icon size={18} />} disabled={full} aria-pressed={adding === k}
                  onClick={() => setAdding(adding === k ? null : k)}>Thêm {KINDS[k].toLowerCase()}</Button>
              );
            })}
          </Group>
          {full && <Text size="sm" c="dimmed">Tối đa {MAX_PLACES} địa điểm.</Text>}
          <Switch checked={form.zone_only} onChange={(e) => update({ zone_only: e.currentTarget.checked })}
            label="Chỉ gợi ý căn gần được nhiều nơi nhất" description="Tắt để xem cả căn nằm ngoài các vòng tròn." />
        </Stack>
      </Paper>

      <Paper component="section" p="md" radius="lg" withBorder>
        <Title order={3} size="h5" mb="sm">Tiền và căn hộ</Title>
        <div className="grid2">
          <NumberInput {...vi} label="Ngân sách" suffix=" tỷ" step={0.1} min={0.1} max={1000} clampBehavior="none"
            description={`Gồm phí giao dịch ${num(meta.params.transaction_fee_rate * 100)}%`} value={form.budget_ty ?? ""} onChange={(v) => update({ budget_ty: toNum(v) })} />
          <NumberInput {...vi} label="Chi tiêu mỗi tháng" suffix=" triệu" min={0} max={10000} clampBehavior="none"
            description="Để tính quỹ dự phòng" value={form.expense_tr ?? ""} onChange={(v) => update({ expense_tr: toNum(v) })} />
          <Select label="Phòng ngủ" allowDeselect={false} value={String(form.min_bedrooms)} onChange={(v) => v && update({ min_bedrooms: Number(v) })}
            data={[1, 2, 3, 4].map((n) => ({ value: String(n), label: n === 4 ? "4 phòng" : `Từ ${n} phòng` }))} />
          <NumberInput {...vi} label="Diện tích mong muốn" suffix=" m²" min={1} max={1000} clampBehavior="none"
            value={form.ideal_size_m2 ?? ""} onChange={(v) => update({ ideal_size_m2: toNum(v) })} />
        </div>
        <Select mt="sm" label="Giấy tờ tối thiểu" allowDeselect={false} value={String(form.min_legal_level)}
          onChange={(v) => v && update({ min_legal_level: Number(v) })}
          data={[5, 4, 3, 2, 1].map((n) => ({ value: String(n), label: meta.params.legal_levels[n] }))} />
      </Paper>

      <Paper component="section" p="md" radius="lg" withBorder>
        <Group justify="space-between" mb="sm">
          <Title order={3} size="h5">Khu vực chấp nhận</Title>
          <Checkbox label="Tất cả" checked={all} indeterminate={!all && form.area_ids.length > 0}
            onChange={() => update({ area_ids: all ? [] : meta.areas.map((a) => a.id) })} />
        </Group>
        <Chip.Group multiple value={form.area_ids.map(String)} onChange={(v: string[]) => update({ area_ids: v.map(Number) })}>
          <Group gap="xs">{meta.areas.map((a) => <Chip key={a.id} value={String(a.id)} variant="light">{a.name}</Chip>)}</Group>
        </Chip.Group>
      </Paper>
    </Stack>
  );
}
