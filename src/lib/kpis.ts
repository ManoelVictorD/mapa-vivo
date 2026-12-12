// KPIs por região — calculados a partir das entregas no instante atual.
// "No prazo" = chegada real (ou prevista, se ainda não chegou) dentro do
// prazo planejado + tolerância de 10 min.

import { REGIONS, plannedDelayMin } from './data';
import type { Delivery, RegionId, RegionKpis } from './types';

const ON_TIME_TOLERANCE_MIN = 10;

export function computeRegionKpis(
  deliveries: Delivery[],
  regionId: RegionId,
  timeMin: number,
): RegionKpis {
  // Região fora da lista não pode derrubar a tela com TypeError.
  const region = REGIONS.find((r) => r.id === regionId);
  const list = (Array.isArray(deliveries) ? deliveries : []).filter(
    (d) => d && d.region === regionId,
  );
  const started = list.filter((d) => d.departPlanned <= timeMin);
  let delivered = 0;
  let onTime = 0;
  let delayed = 0;
  let leadSum = 0;
  let leadCount = 0;
  let delaySum = 0;
  let costSum = 0;
  let loadSum = 0;

  for (const d of started) {
    const delay = plannedDelayMin(d);
    const arriveActual = d.arrivePlanned + delay;
    costSum += d.costBrl;
    loadSum += d.loadUnits;
    if (arriveActual + 15 <= timeMin) {
      delivered += 1;
      leadSum += arriveActual - d.departPlanned;
      leadCount += 1;
      if (delay <= ON_TIME_TOLERANCE_MIN) onTime += 1;
      else {
        delayed += 1;
        delaySum += delay;
      }
    } else if (timeMin > d.arrivePlanned && delay > ON_TIME_TOLERANCE_MIN) {
      // Já passou do prazo e ainda não chegou: conta como atrasada em curso.
      delayed += 1;
      delaySum += delay;
    }
  }

  const total = list.length;
  const onTimePct = delivered === 0 ? 100 : Math.round((onTime / delivered) * 100);
  const status: RegionKpis['status'] =
    onTimePct >= 90 ? 'ok' : onTimePct >= 75 ? 'atencao' : 'critico';

  return {
    region: regionId,
    regionName: region?.name ?? String(regionId),
    total,
    delivered,
    onTime,
    delayed,
    onTimePct,
    avgLeadMin: leadCount === 0 ? 0 : Math.round(leadSum / leadCount),
    avgDelayMin: delayed === 0 ? 0 : Math.round(delaySum / delayed),
    avgCostBrl: started.length === 0 ? 0 : Math.round((costSum / started.length) * 100) / 100,
    totalLoadUnits: loadSum,
    status,
  };
}

export function computeAllRegionKpis(
  deliveries: Delivery[],
  timeMin: number,
): RegionKpis[] {
  return REGIONS.map((r) => computeRegionKpis(deliveries, r.id, timeMin));
}

/** Resumo geral do dia até o instante atual. */
export function computeOverall(
  deliveries: Delivery[],
  timeMin: number,
): { total: number; delivered: number; delayed: number; onTimePct: number; loadUnits: number } {
  const all = computeAllRegionKpis(deliveries, timeMin);
  const delivered = all.reduce((s, k) => s + k.delivered, 0);
  const delayed = all.reduce((s, k) => s + k.delayed, 0);
  const onTime = all.reduce((s, k) => s + k.onTime, 0);
  return {
    total: deliveries.length,
    delivered,
    delayed,
    onTimePct: delivered === 0 ? 100 : Math.round((onTime / delivered) * 100),
    loadUnits: all.reduce((s, k) => s + k.totalLoadUnits, 0),
  };
}
