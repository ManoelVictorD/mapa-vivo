// Agregação hexagonal (hexbin) para o HexagonLayer do deck.gl:
// a altura do hexágono é o volume de entregas naquela célula.

import type { Delivery, HexCell } from './types';

/** Tamanho aproximado da célula em graus (~2,2 km em BH). */
export const HEX_SIZE_DEG = 0.02;

/**
 * Escala de elevação das colunas 3D (HexagonLayer): altura = volume × escala.
 * O volume realista de uma célula é ~300–800 unidades; com escala 8 a coluna
 * máxima fica em ~2.400–6.400 m (~1–3× o raio de 2.200 m) — proporcional.
 * A escala 60 anterior gerava colunas de 18.000–48.000 m (10–20× o raio),
 * cortadas no topo da tela. Manter sincronizado com o MapView.tsx.
 */
export const HEXBIN_ELEVATION_SCALE = 8;

/** Chave axial de uma célula hexagonal (pointy-top, coordenadas axiais). */
function safeSize(size: number): number {
  return Number.isFinite(size) && size > 0 ? size : HEX_SIZE_DEG;
}

export function hexKey(lat: number, lng: number, size = HEX_SIZE_DEG): string {
  // size 0/NaN gerava chaves "Infinity:Infinity"/"NaN:NaN" e células
  // fantasmas; coordenada não finita cai no centro (0,0 da grade).
  const s = safeSize(size);
  const safeLat = Number.isFinite(lat) ? lat : 0;
  const safeLng = Number.isFinite(lng) ? lng : 0;
  const cx = Math.round(safeLng / s);
  const cy = Math.round(safeLat / s);
  return `${cx}:${cy}`;
}

export function aggregateHexbin(
  deliveries: Delivery[],
  timeMin: number,
  size = HEX_SIZE_DEG,
): HexCell[] {
  const cells = new Map<string, HexCell>();
  const s = safeSize(size);
  for (const d of Array.isArray(deliveries) ? deliveries : []) {
    if (!d || d.departPlanned > timeMin) continue;
    if (!Number.isFinite(d.destLat) || !Number.isFinite(d.destLng)) continue;
    const key = hexKey(d.destLat, d.destLng, s);
    const lat = Math.round(d.destLat / s) * s;
    const lng = Math.round(d.destLng / s) * s;
    const cell = cells.get(key) ?? { lat, lng, count: 0, volume: 0, delayed: 0 };
    cell.count += 1;
    cell.volume += Number.isFinite(d.loadUnits) ? d.loadUnits : 0;
    if (d.arrivePlanned < timeMin && d.status === 'atrasada') cell.delayed += 1;
    cells.set(key, cell);
  }
  return [...cells.values()].sort((a, b) => b.volume - a.volume);
}
