// Agregação hexagonal (hexbin) para o HexagonLayer do deck.gl:
// a altura do hexágono é o volume de entregas naquela célula.

import type { Delivery, HexCell } from './types';

/** Tamanho aproximado da célula em graus (~2,2 km em BH). */
export const HEX_SIZE_DEG = 0.02;

/** Chave axial de uma célula hexagonal (pointy-top, coordenadas axiais). */
export function hexKey(lat: number, lng: number, size = HEX_SIZE_DEG): string {
  // Grade simples e estável: arredonda lat/lng para a malha.
  const cx = Math.round(lng / size);
  const cy = Math.round(lat / size);
  return `${cx}:${cy}`;
}

export function aggregateHexbin(
  deliveries: Delivery[],
  timeMin: number,
  size = HEX_SIZE_DEG,
): HexCell[] {
  const cells = new Map<string, HexCell>();
  for (const d of deliveries) {
    if (d.departPlanned > timeMin) continue;
    const key = hexKey(d.destLat, d.destLng, size);
    const lat = Math.round(d.destLat / size) * size;
    const lng = Math.round(d.destLng / size) * size;
    const cell = cells.get(key) ?? { lat, lng, count: 0, volume: 0, delayed: 0 };
    cell.count += 1;
    cell.volume += d.loadUnits;
    if (d.arrivePlanned < timeMin && d.status === 'atrasada') cell.delayed += 1;
    cells.set(key, cell);
  }
  return [...cells.values()].sort((a, b) => b.volume - a.volume);
}
