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
  const limpo = String(value ?? '')
    .replace(/[<>"'&]/g, '')
    // Caracteres de controle (incl. tab/CR no início) fora: são o
    // disfarce clássico de fórmula de planilha ("\t=cmd").
    // eslint-disable-next-line no-control-regex -- remover controle é o objetivo
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .trim()
    .slice(0, 80);
  // Injeção de fórmula (CSV injection): id começando com = + - @ vira
  // fórmula se a tabela for aberta/exportada numa planilha. O apóstrofo
  // inicial força texto literal sem mudar o que a tela mostra.
  return /^[=+\-@]/.test(limpo) ? `'${limpo}` : limpo;
}

/** Separador do arquivo: decidido pelo cabeçalho (fora de aspas). */
function detectSeparator(headerLine: string): string {
  let inQuotes = false;
  let semis = 0;
  let commas = 0;
  for (const ch of headerLine) {
    if (ch === '"') inQuotes = !inQuotes;
    else if (!inQuotes && ch === ';') semis += 1;
    else if (!inQuotes && ch === ',') commas += 1;
  }
  return semis > commas ? ';' : ',';
}

/**
 * Divide uma linha CSV respeitando campos entre aspas ("ENT;1" é um
 * campo só, com "" como aspa escapada) — o split ingênuo quebrava o
 * id com separador dentro das aspas e deslocava todas as colunas.
 */
function splitLine(line: string, sep: string): string[] {
  const cols: string[] = [];
  let atual = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        atual += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        atual += ch;
      }
    } else if (ch === '"' && atual.trim() === '') {
      inQuotes = true;
      atual = '';
    } else if (ch === sep) {
      cols.push(atual.trim());
      atual = '';
    } else {
      atual += ch;
    }
  }
  cols.push(atual.trim());
  return cols;
}

/**
 * Número estrito do CSV: só decimal (com vírgula decimal quando o
 * separador é ";", formato do Excel pt-BR: 58,90 / 1.234,56).
 * Number() cru aceitava 0x10, 1e4 e "" como número — aqui não.
 */
function parseCsvNumber(raw: string | undefined, sep: string): number {
  const texto = (raw ?? '').trim();
  if (sep === ';') {
    // 58,90 e 1.234,56 (pt-BR) e também 58.90 (ponto decimal, 1–2 casas).
    if (/^-?\d{1,3}(\.\d{3})*(,\d+)?$|^-?\d+(,\d+)?$/.test(texto) && texto.includes(',')) {
      return Number(texto.replace(/\./g, '').replace(',', '.'));
    }
    if (/^-?\d+$/.test(texto)) return Number(texto);
    if (/^-?\d+\.\d{1,2}$/.test(texto)) return Number(texto);
    if (/^-?\d{1,3}(\.\d{3})+$/.test(texto)) {
      return Number(texto.replace(/\./g, ''));
    }
    return Number.NaN;
  }
  if (!/^-?\d+(\.\d+)?$/.test(texto)) return Number.NaN;
  return Number(texto);
}

export function parseDeliveriesCsv(textInput: string): CsvResult {
  const errors: string[] = [];
  const deliveries: Delivery[] = [];
  const text = typeof textInput === 'string' ? textInput : '';
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length === 0) return { deliveries, errors: ['Arquivo vazio.'] };
  if (lines.length - 1 > MAX_CSV_ROWS) {
    errors.push(`Limite de ${MAX_CSV_ROWS} linhas excedido (${lines.length - 1} linhas).`);
    return { deliveries, errors };
  }
  const sep = detectSeparator(lines[0]);
  const headers = splitLine(lines[0], sep).map((h) =>
    h.replace(/^\ufeff/, '').toLowerCase(),
  );
  const missing = EXPECTED_HEADERS.filter((h) => !headers.includes(h));
  if (missing.length > 0) {
    errors.push(`Cabeçalho incompleto, faltando: ${missing.join(', ')}.`);
    return { deliveries, errors };
  }
  const duplicados = headers.filter((h, i) => headers.indexOf(h) !== i);
  if (duplicados.length > 0) {
    errors.push(`Cabeçalho com coluna duplicada: ${[...new Set(duplicados)].join(', ')}.`);
    return { deliveries, errors };
  }
  const idx = (name: string): number => headers.indexOf(name);
  const seen = new Set<string>();

  for (let i = 1; i < lines.length; i++) {
    const cols = splitLine(lines[i], sep);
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
    const load = parseCsvNumber(cols[idx('carga_unidades')], sep);
    const cost = parseCsvNumber(cols[idx('custo_brl')], sep);
    // Carga é contagem de unidades: inteira, 1–10000. 0.4 arredondava
    // para 0 e entrava violando o próprio limite anunciado.
    if (!Number.isInteger(load) || load < 1 || load > 10000) {
      errors.push(`Linha ${rowNo}: carga_unidades inválida (1 a 10000).`);
      continue;
    }
    if (!Number.isFinite(cost) || cost < 0 || cost > 100000) {
      errors.push(`Linha ${rowNo}: custo_brl inválido (0 a 100000).`);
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
      loadUnits: load,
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
