import L from "leaflet";
import { useEffect, useMemo } from "react";
import { Circle, CircleMarker, MapContainer, Marker, Polyline, TileLayer, Tooltip, useMap, useMapEvents } from "react-leaflet";
import { num, PLACE_COLORS, rankOf, ty } from "./labels";
import type { Apartment, Form, Meta, Method, Place, Ranked, Result } from "./types";
import { placeName } from "./useAdvisor";

interface Props {
  meta: Meta; form: Form; result: Result | null; apartments: Map<number, Apartment>; step: number; method: Method; selected: Ranked | null;
  adding: boolean; onAdd: (lat: number, lon: number) => void; onSelect: (id: number) => void; onMove: (id: string, lat: number, lon: number) => void;
}
const FIT = "#1c7a50", LOSE = "#b7791f", OUT = "#9aa8a1", NEAR = "#3b5bb5";

export function MapView(props: Props) {
  const { meta, form, result, apartments, step, method, selected } = props;
  const bounds = useMemo(() => L.latLngBounds(meta.apartments.map((a) => [a.lat, a.lon])), [meta]);
  const ranks = step === 3 && result !== null && !result.provisional;
  const km = meta.params.amenity_radius_km;
  const here = selected ? apartments.get(selected.id)! : null;
  const near = here ? meta.amenities.filter((m) => L.latLng(here.lat, here.lon).distanceTo([m.lat, m.lon]) <= km * 1000) : [];
  const dot = (id: number, color: string, detail: string) => {
    const a = apartments.get(id)!;
    return (
      <CircleMarker key={`${id}-${color}`} center={[a.lat, a.lon]} radius={6} pathOptions={{ color: "#fff", weight: 1.5, fillColor: color, fillOpacity: 0.9 }}>
        <Tooltip><b>{a.title}, {ty(a.price_vnd)}</b><br />{detail}</Tooltip>
      </CircleMarker>
    );
  };
  return (
    <>
      <MapContainer bounds={bounds} className={props.adding ? "adding" : ""}>
        <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" maxZoom={19}
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' />
        <Behaviour adding={props.adding} onAdd={props.onAdd} focus={here} />
        {form.places.map((p) => <PlacePin key={p.id} place={p} roadFactor={meta.params.road_factor} onMove={props.onMove} />)}

        {!result && meta.apartments.map((a) => dot(a.id, OUT, `${num(a.size_m2)} m²`))}
        {result?.infeasible.map((d) => dot(d.id, OUT, d.reasons.map((r) => r.detail).join("; ")))}
        {result?.dominated.map((d) => dot(d.id, ranks ? LOSE : FIT, ranks ? `Thua ${apartments.get(d.dominated_by)!.title}` : "Phù hợp nhu cầu"))}
        {!ranks && result?.ranked.map((r) => dot(r.id, FIT, "Phù hợp nhu cầu"))}

        {here && <>
          <Circle center={[here.lat, here.lon]} radius={km * 1000} interactive={false} pathOptions={{ color: FIT, weight: 1, fillOpacity: 0.07 }} />
          {form.places.map((p) => <Polyline key={p.id} positions={[[here.lat, here.lon], [p.lat, p.lon]]} interactive={false} pathOptions={{ color: PLACE_COLORS[p.kind], weight: 2, dashArray: "6 6" }} />)}
          {near.map((m) => <CircleMarker key={m.id} center={[m.lat, m.lon]} radius={5} pathOptions={{ color: NEAR, weight: 2, fillColor: "#fff", fillOpacity: 1 }}><Tooltip><b>{m.name}</b><br />{m.kind}</Tooltip></CircleMarker>)}
        </>}
        {ranks && result!.ranked.map((r) => <RankPin key={r.id} r={r} a={apartments.get(r.id)!} n={rankOf(r, method)} on={r.id === selected?.id} onSelect={props.onSelect} />)}
      </MapContainer>
      <ul className="legend">
        <li><i style={{ background: result ? FIT : OUT }} />{ranks ? "Được xếp hạng (số là hạng)" : result ? "Phù hợp nhu cầu" : "Căn hộ"}</li>
        {ranks && result!.dominated.length > 0 && <li><i style={{ background: LOSE }} />Kém hơn hẳn căn khác</li>}
        {result && <li><i style={{ background: OUT }} />Không đạt điều kiện</li>}
        {here && <li><i style={{ background: "#fff", border: `2px solid ${NEAR}` }} />Tiện ích gần căn đang chọn</li>}
      </ul>
    </>
  );
}

function Behaviour({ adding, onAdd, focus }: { adding: boolean; onAdd: Props["onAdd"]; focus: Apartment | null }) {
  const map = useMap();
  useMapEvents({ click: (e) => { if (adding) { const q = e.latlng.wrap(); onAdd(q.lat, q.lng); } } });
  useEffect(() => { map.getContainer().classList.toggle("adding", adding); }, [map, adding]);
  // đưa căn đang chọn vào vùng nhìn thấy, chừa chỗ cho khung chi tiết bên phải
  useEffect(() => {
    if (!focus) return;
    const right = map.getSize().x > 700 ? 420 : 40;
    map.panInside([focus.lat, focus.lon], { paddingTopLeft: [60, 60], paddingBottomRight: [right, 60] });
  }, [map, focus]);
  // bản đồ bị ẩn ở bước 2 và đổi cỡ theo cửa sổ
  useEffect(() => {
    const ro = new ResizeObserver(() => map.invalidateSize());
    ro.observe(map.getContainer());
    return () => ro.disconnect();
  }, [map]);
  return null;
}

function PlacePin({ place, roadFactor, onMove }: { place: Place; roadFactor: number; onMove: Props["onMove"] }) {
  const name = placeName(place);
  const icon = useMemo(() => {
    const el = document.createElement("span"); // text node, nên tên người dùng nhập không chèn được HTML
    el.className = place.kind; el.textContent = name;
    return L.divIcon({ className: "place-pin", html: el, iconSize: [0, 0] });
  }, [name, place.kind]);
  return (
    <>
      <Marker position={[place.lat, place.lon]} draggable icon={icon} zIndexOffset={2000} alt={name} title={name}
        eventHandlers={{ dragend: (e) => { const q = (e.target as L.Marker).getLatLng().wrap(); onMove(place.id, q.lat, q.lng); } }} />
      {/* khoảng cách ước tính = chim bay x hệ số, nên bán kính vẽ phải chia lại cho hệ số */}
      {place.max_km !== null && place.max_km > 0 && place.max_km <= 100 && (
        <Circle center={[place.lat, place.lon]} radius={(place.max_km / roadFactor) * 1000} interactive={false}
          pathOptions={{ color: PLACE_COLORS[place.kind], weight: 2, fillOpacity: 0.03 }} />
      )}
    </>
  );
}

function RankPin({ r, a, n, on, onSelect }: { r: Ranked; a: Apartment; n: number; on: boolean; onSelect: (id: number) => void }) {
  const size = n <= 5 || on ? 32 : 24;
  const icon = useMemo(() => L.divIcon({ className: `pin${on ? " on" : ""}`, html: String(n), iconSize: [size, size] }), [n, on, size]);
  return (
    <Marker position={[a.lat, a.lon]} icon={icon} zIndexOffset={on ? 1500 : 1000 - n} alt={`Hạng ${n}: ${a.title}`} eventHandlers={{ click: () => onSelect(r.id) }}>
      <Tooltip><b>{a.title}, {ty(a.price_vnd)}</b><br />Hạng {n}, {num(a.size_m2)} m²</Tooltip>
    </Marker>
  );
}
