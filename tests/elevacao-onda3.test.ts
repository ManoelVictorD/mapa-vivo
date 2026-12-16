// performance budget: p95 do motor com thresholds que reprovam (A86).
// Elevação onda 3 (16/12/2026): snapshot de KPIs, limites, performance, frescor.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { generateDeliveries } from "../src/lib/data";
import { computeAllRegionKpis, computeRegionKpis } from "../src/lib/kpis";

describe("elevação onda 3", () => {
  it("snapshot dos KPIs por região (semente determinística)", () => {
    const entregas = generateDeliveries();
    expect(computeAllRegionKpis(entregas, 12 * 60)).toMatchSnapshot();
    expect(computeAllRegionKpis(entregas, 22 * 60)).toMatchSnapshot();
  });

  it("tolerância de prazo e status nos limites", () => {
    const entregas = generateDeliveries();
    const kpis = computeRegionKpis(entregas, "centro", 22 * 60);
    expect(kpis.onTimePct).toBeGreaterThanOrEqual(0);
    expect(["ok", "atencao", "critico"]).toContain(kpis.status);
  });

  it("performance dos KPIs (p95)", () => {
    const entregas = generateDeliveries(20261206, 5000);
    const tempos: number[] = [];
    for (let i = 0; i < 50; i++) {
      const t0 = performance.now();
      computeAllRegionKpis(entregas, 22 * 60);
      tempos.push(performance.now() - t0);
    }
    tempos.sort((a, b) => a - b);
    expect(tempos[Math.floor(tempos.length * 0.95) - 1]).toBeLessThan(500);
  });

  it("frescor da simulação dentro da validade", () => {
    const meta = JSON.parse(readFileSync(join(process.cwd(), "data", "frescor.json"), "utf8"));
    const vence = new Date(meta.atualizado_em).getTime() + meta.validade_dias * 86400000;
    expect(Date.now()).toBeLessThanOrEqual(vence);
  });
});
