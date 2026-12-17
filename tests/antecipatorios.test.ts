// Testes antecipatórios (A109, 17/12/2026): metamórfico, golden e
// combinatorial sobre a simulação logística.
import { describe, expect, it } from 'vitest';
import { DAY_END_MIN, DAY_START_MIN, generateDeliveries } from '../src/lib/data';
const DEFAULT_DELIVERIES = generateDeliveries(20261206, 96);
import { stateAtTime } from '../src/lib/simulation';
import { computeOverall } from '../src/lib/kpis';

describe('antecipatórios — metamórfico', () => {
  it('entregas concluídas nunca diminuem ao avançar o relógio', () => {
    let anterior = -1;
    for (let t = DAY_START_MIN; t <= DAY_END_MIN; t += 60) {
      const feitas = stateAtTime(DEFAULT_DELIVERIES, t).totalDelivered;
      expect(feitas).toBeGreaterThanOrEqual(anterior);
      anterior = feitas;
    }
  });
  it('embaralhar a ordem das entregas não muda o KPI geral', () => {
    const a = computeOverall(DEFAULT_DELIVERIES, DAY_END_MIN);
    const b = computeOverall([...DEFAULT_DELIVERIES].reverse(), DAY_END_MIN);
    expect(b).toEqual(a);
  });
});

describe('antecipatórios — golden + combinatorial', () => {
  it('golden: dataset de exemplo tem 96 entregas', () => {
    expect(DEFAULT_DELIVERIES).toHaveLength(96);
  });
  it('combinatorial: todo horário do dia produz estado consistente', () => {
    for (let t = DAY_START_MIN; t <= DAY_END_MIN; t += 30) {
      const s = stateAtTime(DEFAULT_DELIVERIES, t);
      expect(s.deliveries).toHaveLength(DEFAULT_DELIVERIES.length);
    }
  });
});
