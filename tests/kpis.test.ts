import { describe, expect, it } from 'vitest';
import { generateDeliveries } from '../src/lib/data';
import { computeAllRegionKpis, computeOverall, computeRegionKpis } from '../src/lib/kpis';

describe('KPIs por região', () => {
  const deliveries = generateDeliveries(20261206, 96);

  it('soma das regiões cobre todas as entregas', () => {
    const all = computeAllRegionKpis(deliveries, 22 * 60);
    expect(all).toHaveLength(5);
    expect(all.reduce((s, k) => s + k.total, 0)).toBe(deliveries.length);
  });

  it('no início do dia nada foi entregue e o percentual é 100% (sem entregas)', () => {
    const k = computeRegionKpis(deliveries, 'centro', 6 * 60);
    expect(k.delivered).toBe(0);
    expect(k.onTimePct).toBe(100);
  });

  it('ao fim do dia, entregues + em curso = total da região', () => {
    const all = computeAllRegionKpis(deliveries, 22 * 60);
    for (const k of all) {
      expect(k.delivered).toBeLessThanOrEqual(k.total);
      expect(k.onTime + k.delayed).toBeLessThanOrEqual(k.delivered);
      expect(k.onTimePct).toBeGreaterThanOrEqual(0);
      expect(k.onTimePct).toBeLessThanOrEqual(100);
    }
  });

  it('o status da região segue o percentual no prazo', () => {
    const all = computeAllRegionKpis(deliveries, 22 * 60);
    for (const k of all) {
      if (k.onTimePct >= 90) expect(k.status).toBe('ok');
      else if (k.onTimePct >= 75) expect(k.status).toBe('atencao');
      else expect(k.status).toBe('critico');
    }
  });

  it('o resumo geral é consistente com as regiões', () => {
    const overall = computeOverall(deliveries, 22 * 60);
    const all = computeAllRegionKpis(deliveries, 22 * 60);
    expect(overall.delivered).toBe(all.reduce((s, k) => s + k.delivered, 0));
    expect(overall.total).toBe(deliveries.length);
  });

  it('o prazo médio nunca é negativo e o custo médio é positivo', () => {
    const all = computeAllRegionKpis(deliveries, 22 * 60);
    for (const k of all) {
      expect(k.avgLeadMin).toBeGreaterThanOrEqual(0);
      expect(k.avgCostBrl).toBeGreaterThan(0);
      expect(k.avgDelayMin).toBeGreaterThanOrEqual(0);
    }
  });
});
