// Design system do mapa-vivo — reconstrução no padrão WareTrack.
//
// FONTE DO DESIGN (não há código-fonte público do WareTrack para copiar):
// - WareTrack é um projeto PRIVADO de Enricho Alkalas
//   (https://enrichoalkalas.my.id/portfolio/warehouse-3d), construído com
//   Claude Opus 5.5 (creditado a Dilum Sanjaya) e divulgado por Valter Perez
//   no LinkedIn. A arquitetura (tick 10 Hz, FSMs, store única, instancing)
//   está documentada no portfólio; o visual, no vídeo/post do LinkedIn.
// - Os valores abaixo são os tokens visíveis do WareTrack (tema claro pastel
//   "clay", azul #2f5bea), validados contra o vídeo e contra a
//   reimplementação pública de terceiros NguyenThong251/waretrack-3d
//   (usada SÓ como referência de tokens visuais — nenhum código copiado).
// - A marca é FICTÍCIA (VivaLog) — não é o WareTrack, não é a mesma empresa.
//   Os dados continuam sintéticos de BH/RMBH, próprios do mapa-vivo.
//
// Este módulo é a ÚNICA fonte de verdade das cores: Scene3D, MapView,
// KpiPanel e App importam daqui. Nada de hex solto nos componentes.

/** Marca fictícia da operação (não é uma empresa real). */
export const BRAND = {
  name: 'VivaLog',
  tagline: 'Torre de controle logística em tempo real',
  region: 'Belo Horizonte / RMBH',
  operator: 'Operador',
  operatorRole: 'Torre de controle',
} as const;

/** Paleta 3D "clay" pastel — mesmos valores do WareTrack. */
export const CLAY = {
  sky: '#eef1fa', // fundo da cena + fog
  ground: '#e3e7f3', // chão base fora dos lotes
  lot: '#edf0f8', // pátio pavimentado dentro do lote
  sidewalk: '#f6f7fc',
  curb: '#dfe4f1',
  road: '#c6cff0', // asfalto periwinkle
  roadDark: '#b7c2ea',
  roadLine: '#ffffff', // faixas e tracejados
  grass: '#d5f0de', // grama menta
  grassGlow: '#c6f0d4',
  yellowLine: '#f2c14e', // contornos de baias e vagas

  // marca / prédios
  blue: '#2f5bea', // azul primário (telhados, cabines, pins)
  blueDark: '#2347c9',
  blueMid: '#4a70f0',
  blueLight: '#8fa6f5',
  wall: '#eef0f6', // paredes brancas/cinza
  wallShade: '#dfe3ee',
  roofWhite: '#f3f5fa',
  doorFrame: '#2447c8',
  doorInside: '#c9cfdc',
  doorRoll: '#d6dbe6',

  // veículos
  white: '#f7f8fc',
  black: '#22252e',
  tire: '#2b2e37',
  hub: '#c3c9d6',
  glassDark: '#1d2433',
  forkYellow: '#f5b72e',
  forkBlue: '#3d5af1',

  // carga / props
  cardboard: '#d9aa72',
  cardboardLight: '#e6bf8c',
  wood: '#d2a679',
  tree: '#6dd197',
  treeDark: '#52b97c',
  trunk: '#8a5a3b',
  fencePanel: '#dfe5f3',
  container: '#2bb5a6',

  // destaque / seleção
  select: '#3b5bdb',
  selectGlow: '#5a7cff',
} as const;

/** Tokens da UI (vidro fosco sobre a cena) — mesmos valores do WareTrack. */
export const UI = {
  bgCard: 'rgba(255, 255, 255, 0.94)',
  blur: 'saturate(160%) blur(14px)',
  border: 'rgba(222, 228, 242, 0.95)',
  shadow: '0 10px 30px rgba(36, 56, 120, 0.10), 0 1px 2px rgba(36, 56, 120, 0.06)',
  radius: 14,
  text: '#151a2d',
  text2: '#5d6579',
  text3: '#8a92a6',
  line: '#edf0f6',
  blue: '#2f5bea',
  blue600: '#2347c9',
  blue50: '#eaf0ff',
  blue100: '#dbe4ff',
  green: '#2e9e5b',
  green50: '#e6f6ec',
  greenBar: '#34c26b',
  orange: '#e07b18',
  orange50: '#fff1df',
  red: '#ef3b45',
  grayChip: '#8a92a6',
  gray50: '#f1f3f7',
  cyan: '#4cb3d8',
  track: '#eef1f6',
  hover: '#f6f8fc',
  topbarBg: 'rgba(244, 248, 253, 0.92)',
  liveBg: '#ddf0e5',
  liveDot: '#2fbf5f',
} as const;

/** Status de entrega/caminhão → cor de chip (vocabulário do WareTrack). */
export const STATUS_COLOR: Record<string, string> = {
  parado: UI.grayChip,
  carregando: UI.green,
  em_rota: UI.blue,
  descarregando: UI.green,
  retornando: UI.grayChip,
  atrasada: UI.red,
  entregue: UI.green,
  agendada: UI.grayChip,
};

/** Cores dos hexbins/arcos do Mapa vivo (rampa azul → âmbar → vermelho). */
export const MAP_COLORS = {
  arcSource: [47, 91, 234] as [number, number, number],
  arcTargetOnTime: [224, 123, 24] as [number, number, number],
  arcTargetLate: [239, 59, 69] as [number, number, number],
  hexRange: [
    [143, 166, 245],
    [74, 112, 240],
    [47, 91, 234],
    [35, 71, 201],
    [224, 123, 24],
    [239, 59, 69],
  ] as [number, number, number][],
} as const;
