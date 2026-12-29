import { CloseButton, Group, Text, Title } from "@mantine/core";
import { IconCircleCheck, IconCircleX } from "@tabler/icons-react";
import { CODES, NAMES, num, rawText, ty } from "./labels";
import type { Apartment, Meta, Ranked, Result } from "./types";

export function DetailPanel({ r, meta, result, apartment, onClose }: { r: Ranked; meta: Meta; result: Result; apartment: Apartment; onClose?: () => void }) {
  const top = Math.max(...Object.values(result.weights));
  return (
    <>
      {onClose && <Group justify="space-between" wrap="nowrap" mb={4}><Title order={3} size="h5">{apartment.title}</Title><CloseButton aria-label="Đóng chi tiết" onClick={onClose} /></Group>}
      <Text fw={600} size="sm">Vì sao căn này được {num(r.wsm_score * 100)} điểm?</Text>
      <Text size="xs" c="dimmed" mb={6}>Cả thanh là điểm tối đa theo ưu tiên của bạn, phần xanh là điểm đạt được.</Text>
      {CODES.filter((c) => result.weights[c] > 0).map((c) => (
        <div key={c} className="cbar">
          <span>{NAMES[c]}</span>
          <span><i style={{ width: `${(result.weights[c] / top) * 100}%` }}><i style={{ width: `${r.normalized[c] * 100}%` }} /></i></span>
          <span>{num(r.contributions[c] * 100, 1)}/{num(result.weights[c] * 100, 1)}</span>
        </div>
      ))}
      <dl className="facts">
        <dt>Tổng chi, gồm phí</dt><dd>{ty(r.total_cost_vnd)}</dd>
        <dt>Còn lại sau khi mua</dt><dd>{ty(r.remaining_vnd)}</dd>
        <dt>Giấy tờ</dt><dd>{rawText("c4", r, meta)}</dd>
        <dt>An ninh</dt><dd>{rawText("c5", r, meta)}</dd>
        <dt>Tiện ích trong {num(meta.params.amenity_radius_km)} km</dt><dd>{num(r.raw.c6)}</dd>
        {result.places.map((p, i) => (
          <div key={p.id} className="fact"><dt>Tới {p.name}</dt><dd>
            {num(r.distances_km[i], 1)} km{" "}
            {r.inside[i] !== null && (r.inside[i]
              ? <IconCircleCheck size={16} color="#1c7a50" aria-label="trong vòng mong muốn" />
              : <IconCircleX size={16} color="#a34700" aria-label="ngoài vòng mong muốn" />)}</dd></div>
        ))}
      </dl>
    </>
  );
}
