// Teste adversário (A21) — mapa-vivo.
//
// Vetores tentados contra a importação de CSV (`src/lib/csv.ts`), as
// utilidades de tempo (`src/lib/time.ts`), a simulação
// (`src/lib/simulation.ts`) e os KPIs (`src/lib/kpis.ts`). O sistema
// deve REJEITAR a linha hostil (validação) ou tratá-la como dado com
// valor seguro — nunca travar, nunca devolver NaN para a tela e nunca
// deixar marcação/HTML passar para a exibição.
//
// Executado com `npm test` (inclui este arquivo).
import { describe, expect, it } from 'vitest';
import { parseDeliveriesCsv, sanitizeText, MAX_CSV_ROWS } from '../src/lib/csv';
import { clockToMinutes, dayProgress, formatDuration, minutesToClock } from '../src/lib/time';
import { advanceTo, createInitialState, stateAtTime } from '../src/lib/simulation';
import { computeOverall, computeRegionKpis } from '../src/lib/kpis';
import { generateDeliveries, plannedDelayMin } from '../src/lib/data';

const HEADER = 'id,origem,regiao,partida_prevista,chegada_prevista,carga_unidades,custo_brl';
const row = (over: string) => `${HEADER}\n${over}`;

describe('vetores 1–4: marcação e ids hostis no CSV', () => {
  it('HTML no id é higienizado (sem < > " \' &)', () => {
    const { deliveries, errors } = parseDeliveriesCsv(
      row('<script>alert(1)</script>,cd-central,centro,07:30,08:45,42,58.90'),
    );
    expect(errors).toEqual([]);
    expect(deliveries).toHaveLength(1);
    expect(deliveries[0].id).not.toMatch(/[<>"'&]/);
    expect(deliveries[0].id).toBe('scriptalert(1)/script');
  });

  it('origem com HTML é rejeitada (não está na lista de CDs)', () => {
    const { deliveries, errors } = parseDeliveriesCsv(
      row('ENT-001,<img src=x onerror=alert(1)>,centro,07:30,08:45,42,58.90'),
    );
    expect(deliveries).toHaveLength(0);
    expect(errors.join(' ')).toMatch(/origem desconhecida/);
  });

  it('id __proto__ é tratado como id normal (sem poluição, com dedup)', () => {
    const { deliveries, errors } = parseDeliveriesCsv(
      `${HEADER}\n__proto__,cd-central,centro,07:30,08:45,42,58.90\n__proto__,cd-norte,norte,08:00,09:20,18,41.30`,
    );
    expect(deliveries).toHaveLength(1);
    expect(deliveries[0].id).toBe('__proto__');
    expect(errors.join(' ')).toMatch(/duplicado/);
    expect(({} as Record<string, unknown>).poluido).toBeUndefined();
  });

  it('sanitizeText corta texto gigante e remove marcação', () => {
    expect(sanitizeText('<b>' + 'x'.repeat(200))).toHaveLength(80);
    expect(sanitizeText('  ENT-001  ')).toBe('ENT-001');
  });
});

describe('vetores 5–9: números e horários absurdos no CSV', () => {
  it('carga/custo 0, negativo, acima do teto, 1e999 e texto são rejeitados', () => {
    for (const [carga, custo] of [
      ['0', '10'], ['-5', '10'], ['10001', '10'], ['abc', '10'],
      ['10', '-1'], ['10', '100001'], ['10', '1e999'], ['1e999', '10'],
    ]) {
      const { deliveries, errors } = parseDeliveriesCsv(
        row(`ENT-001,cd-central,centro,07:30,08:45,${carga},${custo}`),
      );
      expect(deliveries).toHaveLength(0);
      expect(errors.length).toBeGreaterThan(0);
    }
  });

  it('horários inválidos são rejeitados; formato é HH:MM estrito', () => {
    expect(clockToMinutes('24:00')).toBeNull();
    expect(clockToMinutes('7:30')).toBeNull();
    expect(clockToMinutes('07:30:00')).toBeNull();
    expect(clockToMinutes('abc')).toBeNull();
    expect(clockToMinutes('00:00')).toBe(0);
    expect(clockToMinutes('23:59')).toBe(1439);
    for (const [partida, chegada] of [['25:99', '08:45'], ['07:30', '24:00'], ['07:30', '07:30'], ['08:45', '07:30']]) {
      const { deliveries } = parseDeliveriesCsv(row(`ENT-001,cd-central,centro,${partida},${chegada},42,58.90`));
      expect(deliveries).toHaveLength(0);
    }
  });

  it('região desconhecida e origem desconhecida são rejeitadas; CENTRO (maiúsculo) aceito', () => {
    const { deliveries: d1 } = parseDeliveriesCsv(row('ENT-001,cd-central,atlantida,07:30,08:45,42,58.90'));
    expect(d1).toHaveLength(0);
    const { deliveries: d2 } = parseDeliveriesCsv(row('ENT-001,cd-fantasma,centro,07:30,08:45,42,58.90'));
    expect(d2).toHaveLength(0);
    const { deliveries: d3, errors } = parseDeliveriesCsv(row('ENT-001,cd-central,CENTRO,07:30,08:45,42,58.90'));
    expect(errors).toEqual([]);
    expect(d3).toHaveLength(1);
    expect(d3[0].region).toBe('centro');
  });

  it('separador ; funciona; arquivo vazio e cabeçalho incompleto são rejeitados', () => {
    const { deliveries, errors } = parseDeliveriesCsv(
      'id;origem;regiao;partida_prevista;chegada_prevista;carga_unidades;custo_brl\nENT-001;cd-central;centro;07:30;08:45;42;58.90',
    );
    expect(errors).toEqual([]);
    expect(deliveries).toHaveLength(1);
    expect(parseDeliveriesCsv('').errors).toEqual(['Arquivo vazio.']);
    expect(parseDeliveriesCsv('id,origem,regiao\nENT-001,cd-central,centro').deliveries).toHaveLength(0);
    const comProto = parseDeliveriesCsv('__proto__,origem,regiao,partida_prevista,chegada_prevista,carga_unidades,custo_brl\nENT-001,cd-central,centro,07:30,08:45,42,58.90');
    expect(comProto.deliveries).toHaveLength(0);
    expect(comProto.errors.join(' ')).toMatch(/Cabeçalho incompleto/);
  });

  it('5.001 linhas: arquivo inteiro rejeitado, nenhuma entrega entra', () => {
    const linhas = Array.from({ length: MAX_CSV_ROWS + 1 }, (_, i) => `ENT-${i},cd-central,centro,07:30,08:45,42,58.90`);
    const { deliveries, errors } = parseDeliveriesCsv([HEADER, ...linhas].join('\n'));
    expect(deliveries).toHaveLength(0);
    expect(errors.join(' ')).toMatch(/Limite de 5000/);
  });
});

describe('vetores 10–13: tempo e simulação hostis', () => {
  it('advanceTo com Infinity retorna (não trava) e para no teto de um dia', () => {
    const state = advanceTo(createInitialState(generateDeliveries()), Number.POSITIVE_INFINITY);
    expect(Number.isFinite(state.timeMin)).toBe(true);
    expect(state.timeMin).toBeLessThanOrEqual(6 * 60 + 24 * 60);
  });

  it('stateAtTime com NaN/Infinity devolve estado finito', () => {
    for (const t of [Number.NaN, Number.POSITIVE_INFINITY, -100]) {
      const state = stateAtTime(generateDeliveries(), t);
      expect(Number.isFinite(state.timeMin)).toBe(true);
      expect(state.timeMin).toBeGreaterThanOrEqual(6 * 60);
    }
  });

  it('utilidades de tempo com NaN/Infinity devolvem valor seguro, não "NaN:NaN"', () => {
    expect(minutesToClock(Number.NaN)).toBe('00:00');
    expect(minutesToClock(Number.POSITIVE_INFINITY)).toBe('00:00');
    expect(dayProgress(Number.NaN, 360, 1320)).toBe(0);
    expect(formatDuration(Number.NaN)).toBe('0 min');
    expect(formatDuration(Number.POSITIVE_INFINITY)).toBe('0 min');
  });

  it('atraso planejado de id __proto__ é finito e determinístico', () => {
    const delay = plannedDelayMin({ id: '__proto__' } as never);
    expect(Number.isFinite(delay)).toBe(true);
    expect(delay).toBeGreaterThanOrEqual(0);
    expect(delay).toBeLessThanOrEqual(45);
  });
});

describe('vetores 14–15: KPIs com zero entregas', () => {
  it('zero entregas não gera NaN nos KPIs', () => {
    const kpi = computeRegionKpis([], 'centro', 600);
    expect(kpi.onTimePct).toBe(100);
    expect(kpi.avgLeadMin).toBe(0);
    expect(kpi.avgDelayMin).toBe(0);
    expect(kpi.avgCostBrl).toBe(0);
    const overall = computeOverall([], 600);
    expect(overall.onTimePct).toBe(100);
    expect(Number.isFinite(overall.loadUnits)).toBe(true);
  });

  it('CSV válido importado entra na simulação sem NaN nos KPIs', () => {
    const { deliveries } = parseDeliveriesCsv(row('ENT-001,cd-central,centro,07:30,08:45,42,58.90'));
    const overall = computeOverall(deliveries, 1320);
    expect(Number.isFinite(overall.onTimePct)).toBe(true);
    expect(Number.isFinite(overall.loadUnits)).toBe(true);
  });
});

describe('regressão auditoria 12/12 frente 3 grupo C', () => {
  it('CSV pt-BR com ; e decimal com vírgula é aceito (Excel brasileiro)', () => {
    const csv =
      'id;origem;regiao;partida_prevista;chegada_prevista;carga_unidades;custo_brl\n' +
      'ENT-1;cd-central;centro;07:30;08:45;42;58,90';
    const { deliveries, errors } = parseDeliveriesCsv(csv);
    expect(errors).toEqual([]);
    expect(deliveries[0].costBrl).toBe(58.9);
  });

  it('campo entre aspas com separador dentro não desloca as colunas', () => {
    const csv =
      'id;origem;regiao;partida_prevista;chegada_prevista;carga_unidades;custo_brl\n' +
      '"ENT;1";cd-central;centro;07:30;08:45;42;58.90';
    const { deliveries, errors } = parseDeliveriesCsv(csv);
    expect(errors).toEqual([]);
    expect(deliveries[0].id).toBe('ENT;1');
  });

  it('carga fracionária/hex/científica é rejeitada, não arredondada para 0', () => {
    for (const carga of ['0.4', '1e4', '0x10', '42.5']) {
      const { deliveries, errors } = parseDeliveriesCsv(
        row(`ENT-1,cd-central,centro,07:30,08:45,${carga},58.90`),
      );
      expect(deliveries).toHaveLength(0);
      expect(errors.join(' ')).toMatch(/carga_unidades inválida/);
    }
    const custoHex = parseDeliveriesCsv(row('ENT-1,cd-central,centro,07:30,08:45,42,0x10'));
    expect(custoHex.deliveries).toHaveLength(0);
  });

  it('id de fórmula de planilha é neutralizado e cabeçalho duplicado rejeitado', () => {
    const { deliveries } = parseDeliveriesCsv(row('=cmd|calc,cd-central,centro,07:30,08:45,42,58.90'));
    expect(deliveries[0].id.startsWith('=')).toBe(false);
    const dup = parseDeliveriesCsv(`${HEADER},id\nENT-1,cd-central,centro,07:30,08:45,42,58.90,ENT-2`);
    expect(dup.deliveries).toHaveLength(0);
    expect(dup.errors.join(' ')).toMatch(/duplicada/);
  });

  it('tempo negativo e progresso com NaN devolvem valor seguro', () => {
    expect(minutesToClock(-30)).toBe('23:30');
    expect(minutesToClock(1500)).toBe('01:00');
    expect(dayProgress(500, Number.NaN, 600)).toBe(0);
    expect(dayProgress(500, 0, Number.NaN)).toBe(0);
  });

  it('atraso de ids de CSV não é idêntico para todos (sem correlação)', () => {
    const ids = ['PEDIDO-A', 'PEDIDO-B', 'PEDIDO-C', 'PEDIDO-D', 'PEDIDO-E', 'PEDIDO-F', 'x', 'ENT-xyz'];
    const delays = ids.map((id) => plannedDelayMin({ id } as never));
    expect(new Set(delays).size).toBeGreaterThan(1);
    expect(generateDeliveries(1, 2.5)).toHaveLength(2);
    expect(generateDeliveries(1, -5)).toHaveLength(0);
  });

  it('KPI de região inválida não lança', () => {
    expect(() => computeRegionKpis([], 'marte' as never, 600)).not.toThrow();
    expect(computeRegionKpis([], 'marte' as never, 600).regionName).toBe('marte');
  });

  it('simulação com o CSV máximo termina rápido (sem refiltrar por minuto)', () => {
    const linhas = [HEADER];
    for (let i = 0; i < MAX_CSV_ROWS; i += 1) {
      linhas.push(`ENT-${i},cd-central,centro,07:30,08:45,42,58.90`);
    }
    const { deliveries } = parseDeliveriesCsv(linhas.join('\n'));
    expect(deliveries).toHaveLength(MAX_CSV_ROWS);
    const inicio = Date.now();
    const state = stateAtTime(deliveries, 22 * 60);
    expect(Date.now() - inicio).toBeLessThan(1000);
    expect(state.totalDelivered).toBeGreaterThan(0);
  });
});
