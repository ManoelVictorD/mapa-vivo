// Importação de CSV do usuário — validada, limitada e higienizada.
// Formato esperado (cabeçalho exato, ponto e vírgula ou vírgula):
// id,origem,regiao,partida_prevista,chegada_prevista,carga_unidades,custo_brl
// Horários em HH:MM. Região: centro | norte | sul | leste | oeste.
// Origem: id de um CD (cd-central, cd-norte, cd-sul, cd-oeste).
// Nada do arquivo é executado; strings são higienizadas antes de exibir.

import { REGIONS, WAREHOUSES, latLngToScene } from './data';
import { clockToMinutes } from './time';
import type { Delivery, RegionId } from './types';

export const MAX_CSV_ROWS = 5000;
export const EXPECTED_HEADERS = [
  'id',
  'origem',
  'regiao',
  'partida_prevista',
  'chegada_prevista',
  'carga_unidades',
  'custo_brl',
];

export interface CsvResult {
  deliveries: Delivery[];
  errors: string[];
}

/** Remove caracteres de marcação e espaços — defesa contra injeção de HTML. */
export function sanitizeText(value: string): string {
  return value.replace(/[<>"'&]/g, '').trim().slice(0, 80);
}

function splitLine(line: string): string[] {
  const sep = line.includes(';') ? ';' : ',';
  return line.split(sep).map((c) => c.trim());
}

export function parseDeliveriesCsv(text: string): CsvResult {
  const errors: string[] = [];
  const deliveries: Delivery[] = [];
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length === 0) return { deliveries, errors: ['Arquivo vazio.'] };
  if (lines.length - 1 > MAX_CSV_ROWS) {
    errors.push(`Limite de ${MAX_CSV_ROWS} linhas excedido (${lines.length - 1} linhas).`);
    return { deliveries, errors };
  }
  const headers = splitLine(lines[0]).map((h) => h.toLowerCase());
  const missing = EXPECTED_HEADERS.filter((h) => !headers.includes(h));
  if (missing.length > 0) {
    errors.push(`Cabeçalho incompleto — faltando: ${missing.join(', ')}.`);
    return { deliveries, errors };
  }
  const idx = (name: string): number => headers.indexOf(name);
  const seen = new Set<string>();

  for (let i = 1; i < lines.length; i++) {
    const cols = splitLine(lines[i]);
    const rowNo = i + 1;
    const id = sanitizeText(cols[idx('id')] ?? '');
    if (!id) {
      errors.push(`Linha ${rowNo}: id vazio.`);
      continue;
    }
    if (seen.has(id)) {
      errors.push(`Linha ${rowNo}: id duplicado (${id}).`);
      continue;
    }
    seen.add(id);
    const originId = sanitizeText(cols[idx('origem')] ?? '');
    if (!WAREHOUSES.some((w) => w.id === originId)) {
      errors.push(`Linha ${rowNo}: origem desconhecida (${originId || 'vazia'}).`);
      continue;
    }
    const regionRaw = sanitizeText(cols[idx('regiao')] ?? '').toLowerCase();
    if (!REGIONS.some((r) => r.id === regionRaw)) {
      errors.push(`Linha ${rowNo}: região inválida (${regionRaw || 'vazia'}).`);
      continue;
    }
    const region = regionRaw as RegionId;
    const depart = clockToMinutes(cols[idx('partida_prevista')] ?? '');
    const arrive = clockToMinutes(cols[idx('chegada_prevista')] ?? '');
    if (depart === null || arrive === null) {
      errors.push(`Linha ${rowNo}: horário inválido (use HH:MM).`);
      continue;
    }
    if (arrive <= depart) {
      errors.push(`Linha ${rowNo}: chegada precisa ser depois da partida.`);
      continue;
    }
    const load = Number(cols[idx('carga_unidades')]);
    const cost = Number(cols[idx('custo_brl')]);
    if (!Number.isFinite(load) || load <= 0 || load > 10000) {
      errors.push(`Linha ${rowNo}: carga_unidades inválida (1–10000).`);
      continue;
    }
    if (!Number.isFinite(cost) || cost < 0 || cost > 100000) {
      errors.push(`Linha ${rowNo}: custo_brl inválido (0–100000).`);
      continue;
    }
    const regionDef = REGIONS.find((r) => r.id === region)!;
    // Destino sintético dentro da região (o CSV do usuário não traz
    // coordenadas; o destino é distribuído na região, determinístico por id).
    let hash = 0;
    for (const ch of id) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
    const destLat = regionDef.lat + ((hash % 100) / 100 - 0.5) * 0.03;
    const destLng = regionDef.lng + (((hash >> 7) % 100) / 100 - 0.5) * 0.03;
    const { x, z } = latLngToScene(destLat, destLng);
    deliveries.push({
      id,
      originId,
      region,
      destLat,
      destLng,
      destX: x,
      destZ: z,
      departPlanned: depart,
      arrivePlanned: arrive,
      departActual: null,
      arriveActual: null,
      loadUnits: Math.round(load),
      costBrl: Math.round(cost * 100) / 100,
      status: 'agendada',
      truckId: '',
    });
  }
  // Distribui as entregas importadas entre os caminhões da frota.
  const plates = [
    'QXA-1A23', 'RMB-4B56', 'PZK-7C89', 'LHT-2D10', 'BHZ-9E34', 'MGO-3F67',
    'TXP-5G21', 'VLT-8H45', 'NVS-6J78', 'CRG-1K90', 'FLT-4L12', 'ROD-7M35',
  ];
  deliveries
    .sort((a, b) => a.departPlanned - b.departPlanned)
    .forEach((d, i) => {
      d.truckId = plates[i % plates.length];
    });
  return { deliveries, errors };
}

/** Gera um CSV de exemplo válido para download. */
export function exampleCsv(): string {
  const header = EXPECTED_HEADERS.join(',');
  const rows = [
    'ENT-001,cd-central,centro,07:30,08:45,42,58.90',
    'ENT-002,cd-oeste,norte,08:00,09:20,18,41.30',
    'ENT-003,cd-sul,sul,09:15,10:30,65,72.10',
  ];
  return [header, ...rows].join('\n');
}
