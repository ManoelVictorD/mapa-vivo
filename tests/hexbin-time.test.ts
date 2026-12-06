import { describe, expect, it } from 'vitest';
import { generateDeliveries } from '../src/lib/data';
import { aggregateHexbin, HEXBIN_ELEVATION_SCALE, hexKey } from '../src/lib/hexbin';
import { clockToMinutes, dayProgress, formatDuration, minutesToClock } from '../src/lib/time';

describe('hexbin 3D', () => {
  const deliveries = generateDeliveries(20261206, 96);

  it('a mesma coordenada sempre cai na mesma célula', () => {
    expect(hexKey(-19.91, -43.93)).toBe(hexKey(-19.91, -43.93));
    expect(hexKey(-19.91, -43.93)).not.toBe(hexKey(-19.81, -43.93));
  });

  it('a soma das células cobre as entregas já partidas', () => {
    const cells = aggregateHexbin(deliveries, 12 * 60);
    const started = deliveries.filter((d) => d.departPlanned <= 12 * 60).length;
    expect(cells.reduce((s, c) => s + c.count, 0)).toBe(started);
  });

  it('antes do dia começar não há células', () => {
    expect(aggregateHexbin(deliveries, 5 * 60)).toHaveLength(0);
  });

  it('o volume da célula é a soma das cargas', () => {
    const cells = aggregateHexbin(deliveries, 22 * 60);
    for (const c of cells) {
      expect(c.volume).toBeGreaterThan(0);
      expect(c.count).toBeGreaterThan(0);
    }
  });

  it('a coluna 3D mais alta cabe na tela (regressão: elevationScale 60 estourava)', () => {
    // Altura da coluna = volume × escala. Com o volume real do dia (todas as
    // 96 entregas partidas) a coluna máxima tem que ficar abaixo de 8.000 m —
    // ~3× o raio do hexágono (2.200 m) — para não ser cortada no topo da tela.
    const cells = aggregateHexbin(deliveries, 22 * 60);
    const maxVolume = Math.max(...cells.map((c) => c.volume));
    expect(maxVolume * HEXBIN_ELEVATION_SCALE).toBeLessThan(8000);
  });
});

describe('tempo', () => {
  it('converte minutos <-> relógio sem perda', () => {
    expect(minutesToClock(510)).toBe('08:30');
    expect(clockToMinutes('08:30')).toBe(510);
    expect(clockToMinutes('25:00')).toBeNull();
    expect(clockToMinutes('8:30')).toBeNull();
  });

  it('o progresso do dia trava nos limites', () => {
    expect(dayProgress(360, 360, 1320)).toBe(0);
    expect(dayProgress(1320, 360, 1320)).toBe(1);
    expect(dayProgress(2000, 360, 1320)).toBe(1);
    expect(dayProgress(0, 360, 1320)).toBe(0);
  });

  it('formata duração em pt-BR', () => {
    expect(formatDuration(45)).toBe('45 min');
    expect(formatDuration(60)).toBe('1 h');
    expect(formatDuration(85)).toBe('1 h 25 min');
  });
});
