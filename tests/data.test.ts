import { describe, expect, it } from 'vitest';
import {
  DAY_END_MIN,
  DAY_START_MIN,
  REGIONS,
  WAREHOUSES,
  generateDeliveries,
  latLngToScene,
  plannedDelayMin,
  warehouseById,
} from '../src/lib/data';

describe('integridade dos dados sintéticos', () => {
  const deliveries = generateDeliveries(20261206, 96);

  it('gera exatamente a quantidade pedida, ordenada pela partida', () => {
    expect(deliveries).toHaveLength(96);
    for (let i = 1; i < deliveries.length; i++) {
      expect(deliveries[i].departPlanned).toBeGreaterThanOrEqual(deliveries[i - 1].departPlanned);
    }
  });

  it('a geração é determinística para a mesma semente', () => {
    const again = generateDeliveries(20261206, 96);
    expect(again).toEqual(deliveries);
    expect(generateDeliveries(1, 96)).not.toEqual(deliveries);
  });

  it('todas as entregas estão dentro do dia operacional e têm origem válida', () => {
    for (const d of deliveries) {
      expect(d.departPlanned).toBeGreaterThanOrEqual(DAY_START_MIN);
      expect(d.departPlanned).toBeLessThan(DAY_END_MIN);
      expect(d.arrivePlanned).toBeGreaterThan(d.departPlanned);
      expect(() => warehouseById(d.originId)).not.toThrow();
      expect(REGIONS.some((r) => r.id === d.region)).toBe(true);
      expect(d.loadUnits).toBeGreaterThan(0);
      expect(d.costBrl).toBeGreaterThan(0);
    }
  });

  it('ids são únicos e caminhões pertencem à frota', () => {
    const ids = new Set(deliveries.map((d) => d.id));
    expect(ids.size).toBe(deliveries.length);
    const plates = new Set([
      'QXA-1A23', 'RMB-4B56', 'PZK-7C89', 'LHT-2D10', 'BHZ-9E34', 'MGO-3F67',
      'TXP-5G21', 'VLT-8H45', 'NVS-6J78', 'CRG-1K90', 'FLT-4L12', 'ROD-7M35',
    ]);
    for (const d of deliveries) expect(plates.has(d.truckId)).toBe(true);
  });

  it('os armazéns têm capacidade maior que o estoque inicial', () => {
    for (const w of WAREHOUSES) {
      expect(w.capacity).toBeGreaterThan(w.initialStock);
      expect(w.docks).toBeGreaterThanOrEqual(3);
    }
    expect(WAREHOUSES).toHaveLength(4);
  });

  it('o atraso planejado fica entre 0 e 45 min', () => {
    for (const d of deliveries) {
      const delay = plannedDelayMin(d);
      expect(delay).toBeGreaterThanOrEqual(0);
      expect(delay).toBeLessThanOrEqual(45);
    }
    // Há atrasos no dia (o cenário não é perfeito demais).
    const delays = deliveries.map(plannedDelayMin);
    expect(delays.some((x) => x > 0)).toBe(true);
  });

  it('a projeção lat/lng -> cena é estável e centrada em BH', () => {
    const c = latLngToScene(-19.9167, -43.9345);
    expect(c.x).toBeCloseTo(0);
    expect(c.z).toBeCloseTo(0);
    expect(latLngToScene(-19.9, -43.9)).toEqual(latLngToScene(-19.9, -43.9));
  });
});
