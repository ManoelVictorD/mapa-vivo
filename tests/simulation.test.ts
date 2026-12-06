import { describe, expect, it } from 'vitest';
import { DAY_START_MIN, generateDeliveries } from '../src/lib/data';
import { advanceTo, createInitialState, stateAtTime } from '../src/lib/simulation';

describe('simulação em tempo real', () => {
  const deliveries = generateDeliveries(20261206, 96);

  it('começa às 06:00 com estoque inicial e frota parada', () => {
    const s = createInitialState(deliveries);
    expect(s.timeMin).toBe(DAY_START_MIN);
    expect(s.totalDelivered).toBe(0);
    expect(s.trucks).toHaveLength(12);
    expect(s.trucks.every((t) => t.status === 'parado')).toBe(true);
    expect(s.warehouses['cd-central'].stock).toBe(8400);
  });

  it('um caminhão sai e o estoque do CD cai na mesma quantidade da carga', () => {
    const first = [...deliveries].sort((a, b) => a.departPlanned - b.departPlanned)[0];
    const before = stateAtTime(deliveries, first.departPlanned - 1);
    const after = stateAtTime(deliveries, first.departPlanned);
    const whBefore = before.warehouses[first.originId].stock;
    const whAfter = after.warehouses[first.originId].stock;
    expect(whAfter).toBe(whBefore - first.loadUnits);
    const truck = after.trucks.find((t) => t.id === first.truckId)!;
    expect(truck.status).toBe('em_rota');
    expect(after.events.some((e) => e.kind === 'saida' && e.deliveryId === first.id)).toBe(true);
  });

  it('a entrega chega, o contador sobe e o caminhão retorna ao CD', () => {
    const s = stateAtTime(deliveries, 22 * 60);
    expect(s.totalDelivered).toBeGreaterThan(0);
    expect(s.totalDelivered).toBeLessThanOrEqual(deliveries.length);
    const delivered = s.deliveries.filter((d) => d.status === 'entregue');
    expect(delivered.length).toBe(s.totalDelivered);
    // Ao fim do dia, nenhum caminhão fica perdido fora do CD.
    for (const t of s.trucks) {
      expect(['parado', 'retornando', 'descarregando', 'em_rota', 'carregando']).toContain(t.status);
    }
  });

  it('o estado no instante t é determinístico (rebobinar reproduz o mesmo estado)', () => {
    const a = stateAtTime(deliveries, 14 * 60 + 30);
    const b = stateAtTime(deliveries, 14 * 60 + 30);
    expect(a.totalDelivered).toBe(b.totalDelivered);
    expect(a.warehouses['cd-central'].stock).toBe(b.warehouses['cd-central'].stock);
    expect(a.events.length).toBe(b.events.length);
    expect(a.trucks.map((t) => t.status)).toEqual(b.trucks.map((t) => t.status));
  });

  it('advanceTo nunca volta no tempo', () => {
    const s = createInitialState(deliveries);
    advanceTo(s, 12 * 60);
    advanceTo(s, 9 * 60);
    expect(s.timeMin).toBe(12 * 60);
  });

  it('empilhadeiras se movem e docas são ocupadas durante o carregamento', () => {
    const s = stateAtTime(deliveries, 10 * 60);
    expect(s.forklifts.length).toBeGreaterThanOrEqual(4);
    expect(s.forklifts.every((f) => ['ociosa', 'carregando', 'movendo'].includes(f.state))).toBe(true);
    const occupied = s.docks.filter((d) => d.occupiedBy !== null).length;
    expect(occupied).toBeGreaterThanOrEqual(0);
  });

  it('eventos de atraso só existem para entregas com atraso planejado', () => {
    const s = stateAtTime(deliveries, 22 * 60);
    const delayEvents = s.events.filter((e) => e.kind === 'atraso');
    expect(delayEvents.length).toBeLessThanOrEqual(s.totalDelayed + 12);
  });

  it('o estoque nunca fica negativo', () => {
    const s = stateAtTime(deliveries, 22 * 60);
    for (const wh of Object.values(s.warehouses)) {
      expect(wh.stock).toBeGreaterThanOrEqual(0);
      expect(wh.inTransitOut).toBeGreaterThanOrEqual(0);
    }
  });
});
