// Dados sintéticos realistas de Belo Horizonte / RMBH.
// NENHUM dado real de empresa: tudo é gerado por semente determinística
// (mulberry32) para que a simulação seja reproduzível e testável.
// Coordenadas reais aproximadas de bairros/municípios da RMBH.

import type { Delivery, Region, RegionId, Warehouse } from './types';

export const DAY_START_MIN = 6 * 60; // 06:00
export const DAY_END_MIN = 22 * 60; // 22:00

export const REGIONS: Region[] = [
  { id: 'centro', name: 'Centro', lat: -19.9167, lng: -43.9345, x: 0, z: 0 },
  { id: 'norte', name: 'Norte', lat: -19.8142, lng: -43.9546, x: -6, z: -14 },
  { id: 'sul', name: 'Sul', lat: -19.9767, lng: -43.9267, x: 4, z: 14 },
  { id: 'leste', name: 'Leste', lat: -19.8986, lng: -43.8583, x: 14, z: -4 },
  { id: 'oeste', name: 'Oeste', lat: -19.9324, lng: -44.0128, x: -14, z: 4 },
];

export const WAREHOUSES: Warehouse[] = [
  {
    id: 'cd-central', name: 'CD Central — Belo Horizonte', shortName: 'CD Central',
    lat: -19.9167, lng: -43.9345, x: 0, z: 0, capacity: 12000, initialStock: 8400, docks: 4,
  },
  {
    id: 'cd-norte', name: 'CD Norte — Santa Luzia', shortName: 'CD Norte',
    lat: -19.7695, lng: -43.8523, x: -10, z: -18, capacity: 9000, initialStock: 5100, docks: 3,
  },
  {
    id: 'cd-sul', name: 'CD Sul — Nova Lima', shortName: 'CD Sul',
    lat: -19.9859, lng: -43.8472, x: 8, z: 18, capacity: 8000, initialStock: 6200, docks: 3,
  },
  {
    id: 'cd-oeste', name: 'CD Oeste — Contagem', shortName: 'CD Oeste',
    lat: -19.9317, lng: -44.0536, x: -18, z: 8, capacity: 10000, initialStock: 7300, docks: 4,
  },
];

export const TRUCK_PLATES = [
  'QXA-1A23', 'RMB-4B56', 'PZK-7C89', 'LHT-2D10', 'BHZ-9E34',
  'MGO-3F67', 'TXP-5G21', 'VLT-8H45', 'NVS-6J78', 'CRG-1K90',
  'FLT-4L12', 'ROD-7M35',
];

/** RNG determinístico (mulberry32) — mesma semente, mesmos dados. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const REGION_SPREAD: Record<RegionId, { lat: number; lng: number }> = {
  centro: { lat: 0.012, lng: 0.014 },
  norte: { lat: 0.02, lng: 0.018 },
  sul: { lat: 0.018, lng: 0.016 },
  leste: { lat: 0.014, lng: 0.02 },
  oeste: { lat: 0.016, lng: 0.02 },
};

/** Gera as entregas do dia. Determinístico para a semente dada. */
export function generateDeliveries(seed = 20261206, countInput = 96): Delivery[] {
  const rand = mulberry32(Number.isFinite(seed) ? seed : 20261206);
  // Contagem fracionária gerava uma a mais (2.5 -> 3); gigante travaria
  // a aba. Inteiro travado em 0–5000 (o teto do CSV importado).
  const count = Number.isFinite(countInput)
    ? Math.max(0, Math.min(5000, Math.floor(countInput)))
    : 96;
  const deliveries: Delivery[] = [];
  const regionIds: RegionId[] = ['centro', 'norte', 'sul', 'leste', 'oeste'];
  // Pico da manhã (08h–11h) e da tarde (14h–17h): mistura de duas janelas.
  for (let i = 0; i < count; i++) {
    const regionId = regionIds[Math.floor(rand() * regionIds.length)];
    const region = REGIONS.find((r) => r.id === regionId)!;
    const warehouse = WAREHOUSES[Math.floor(rand() * WAREHOUSES.length)];
    const morning = rand() < 0.55;
    const departHour = morning ? 7 + rand() * 4 : 12 + rand() * 6;
    const departPlanned = Math.round(departHour * 60);
    const leadMin = 35 + Math.round(rand() * 85); // 35–120 min de rota
    const arrivePlanned = departPlanned + leadMin;
    // Atraso realista: ~22% das entregas atrasam de 5 a 45 min.
    const delayed = rand() < 0.22;
    const delayMin = delayed ? 5 + Math.round(rand() * 40) : 0;
    const spread = REGION_SPREAD[regionId];
    const destLat = region.lat + (rand() - 0.5) * 2 * spread.lat;
    const destLng = region.lng + (rand() - 0.5) * 2 * spread.lng;
    const loadUnits = 8 + Math.round(rand() * 92);
    deliveries.push({
      id: `ENT-${String(i + 1).padStart(3, '0')}`,
      originId: warehouse.id,
      region: regionId,
      destLat,
      destLng,
      // Posição na cena 3D: projeta o destino em volta do centro da região.
      destX: region.x + (destLng - region.lng) * 220,
      destZ: region.z + (destLat - region.lat) * 220,
      departPlanned,
      arrivePlanned,
      departActual: null,
      arriveActual: null,
      loadUnits,
      costBrl: Math.round((18 + rand() * 64 + loadUnits * 0.35) * 100) / 100,
      status: 'agendada',
      truckId: TRUCK_PLATES[i % TRUCK_PLATES.length],
    });
    // Guarda o atraso planejado no custo? Não — o atraso é aplicado pela
    // simulação ao chegar; o valor fica implícito em `delayed`/`delayMin`
    // através de `arrivePlanned + delayMin` calculado em simulation.ts.
    void delayMin;
  }
  deliveries.sort((a, b) => a.departPlanned - b.departPlanned);
  return deliveries;
}

/** Atraso (min) de cada entrega, determinístico por id — usado pela simulação. */
export function plannedDelayMin(delivery: Delivery): number {
  const id = typeof delivery?.id === 'string' ? delivery.id : '';
  // Ids do gerador (ENT-001) mantêm a semente histórica. Ids do CSV
  // (PEDIDO-A, x, ENT-xyz) caíam todos em Number(...) = NaN -> mesma
  // semente para todo mundo: atraso idêntico/correlacionado em todas
  // as entregas importadas. Fora do padrão, a semente é o hash do id.
  const sufixo = id.slice(4);
  let seed: number;
  if (/^\d+$/.test(sufixo)) {
    seed = 9000 + Number(sufixo);
  } else {
    let hash = 0;
    for (const ch of id) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
    seed = 9000 + hash;
  }
  const rand = mulberry32(seed);
  const delayed = rand() < 0.22;
  return delayed ? 5 + Math.round(rand() * 40) : 0;
}

export function warehouseById(id: string): Warehouse {
  const w = WAREHOUSES.find((x) => x.id === id);
  if (!w) throw new Error(`Armazém desconhecido: ${id}`);
  return w;
}

export function regionById(id: RegionId): Region {
  return REGIONS.find((r) => r.id === id) ?? REGIONS[0];
}

/** Converte lat/lng para a cena 3D (projeção linear centrada em BH). */
export function latLngToScene(lat: number, lng: number): { x: number; z: number } {
  const safeLat = Number.isFinite(lat) ? lat : -19.9167;
  const safeLng = Number.isFinite(lng) ? lng : -43.9345;
  return { x: (safeLng + 43.9345) * 220, z: (safeLat + 19.9167) * 220 };
}
