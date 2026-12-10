// fuzz-csv.ts — fuzzing da importação de CSV do usuário (A46, baseline v2.9).
//
// Entrada NÃO CONFIÁVEL: qualquer texto colado ou importado como CSV de
// entregas. A propriedade prova que `parseDeliveriesCsv` nunca lança exceção
// e que toda entrega devolvida respeita o contrato documentado no cabeçalho
// de `src/lib/csv.ts` (origem e região conhecidas, carga 1–10000, custo
// 0–100000, chegada depois da partida, ids únicos, caminhão atribuído).
// Erros de validação documentados: linhas fora do formato viram entradas em
// `errors` (nunca exceção) e a entrega é descartada.
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { EXPECTED_HEADERS, MAX_CSV_ROWS, parseDeliveriesCsv } from '../src/lib/csv';
import type { CsvResult } from '../src/lib/csv';

const RUNS = Number(
  (
    globalThis as {
      process?: { env?: Record<string, string | undefined> };
    }
  ).process?.env?.['FUZZ_RUNS'] ?? 1000,
);

const REGIONS = ['centro', 'norte', 'sul', 'leste', 'oeste'];
const ORIGINS = ['cd-central', 'cd-norte', 'cd-sul', 'cd-oeste'];

function expectValidResult(result: CsvResult): void {
  expect(result.deliveries.length).toBeLessThanOrEqual(MAX_CSV_ROWS);
  const ids = new Set<string>();
  for (const delivery of result.deliveries) {
    expect(REGIONS).toContain(delivery.region);
    expect(ORIGINS).toContain(delivery.originId);
    expect(Number.isInteger(delivery.loadUnits)).toBe(true);
    expect(delivery.loadUnits).toBeGreaterThanOrEqual(1);
    expect(delivery.loadUnits).toBeLessThanOrEqual(10000);
    expect(delivery.costBrl).toBeGreaterThanOrEqual(0);
    expect(delivery.costBrl).toBeLessThanOrEqual(100000);
    expect(delivery.departPlanned).toBeLessThan(delivery.arrivePlanned);
    expect(delivery.truckId.length).toBeGreaterThan(0);
    expect(ids.has(delivery.id)).toBe(false);
    ids.add(delivery.id);
  }
  for (const error of result.errors) {
    expect(typeof error).toBe('string');
  }
}

describe('fuzzing da importação de CSV (A46)', () => {
  it('texto arbitrário nunca quebra o parser e devolve entregas válidas', () => {
    fc.assert(
      fc.property(fc.string(), (text) => {
        expectValidResult(parseDeliveriesCsv(text));
      }),
      { numRuns: RUNS },
    );
  });

  it('linhas arbitrárias sob o cabeçalho válido nunca quebram o parser', () => {
    fc.assert(
      fc.property(
        fc.array(fc.string({ maxLength: 60 }), { maxLength: 20 }),
        (lines) => {
          const text = [EXPECTED_HEADERS.join(','), ...lines].join('\n');
          expectValidResult(parseDeliveriesCsv(text));
        },
      ),
      { numRuns: RUNS },
    );
  });
});
