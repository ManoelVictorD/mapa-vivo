// Tipos centrais do mapa-vivo. Todo texto visível ao usuário é pt-BR;
// identificadores de código ficam em inglês.

export type RegionId = 'centro' | 'norte' | 'sul' | 'leste' | 'oeste';

export type DeliveryStatus =
  | 'agendada'
  | 'carregando'
  | 'em_rota'
  | 'descarregando'
  | 'entregue'
  | 'atrasada';

export interface Region {
  id: RegionId;
  name: string;
  /** Centro geográfico da região (Belo Horizonte / RMBH). */
  lat: number;
  lng: number;
  /** Posição na cena 3D (unidades de cena). */
  x: number;
  z: number;
}

export interface Warehouse {
  id: string;
  name: string;
  shortName: string;
  lat: number;
  lng: number;
  /** Posição na cena 3D. */
  x: number;
  z: number;
  capacity: number;
  initialStock: number;
  docks: number;
}

export interface Delivery {
  id: string;
  originId: string;
  region: RegionId;
  destLat: number;
  destLng: number;
  destX: number;
  destZ: number;
  /** Minutos desde 00:00. */
  departPlanned: number;
  arrivePlanned: number;
  /** Minutos desde 00:00; null = ainda não saiu/chegou. */
  departActual: number | null;
  arriveActual: number | null;
  loadUnits: number;
  costBrl: number;
  status: DeliveryStatus;
  truckId: string;
}

export interface TruckState {
  id: string;
  plate: string;
  homeWarehouseId: string;
  status: 'parado' | 'carregando' | 'em_rota' | 'descarregando' | 'retornando';
  /** Entrega ativa (null = sem entrega). */
  deliveryId: string | null;
  /** 0..1 ao longo da rota ativa. */
  progress: number;
  /** Posição atual na cena 3D. */
  x: number;
  z: number;
  loadUnits: number;
}

export interface ForkliftState {
  id: string;
  warehouseId: string;
  dock: number;
  x: number;
  z: number;
  state: 'ociosa' | 'carregando' | 'movendo';
  targetX: number;
  targetZ: number;
}

export interface DockState {
  warehouseId: string;
  dock: number;
  occupiedBy: string | null;
}

export interface SimEvent {
  /** Minutos desde 00:00. */
  at: number;
  kind: 'saida' | 'chegada' | 'atraso' | 'carga' | 'descarga';
  message: string;
  deliveryId?: string;
  truckId?: string;
}

export interface SimState {
  /** Minutos desde 00:00 (o relógio da simulação). */
  timeMin: number;
  warehouses: Record<string, { stock: number; inTransitOut: number; delivered: number }>;
  trucks: TruckState[];
  forklifts: ForkliftState[];
  docks: DockState[];
  deliveries: Delivery[];
  events: SimEvent[];
  totalDelivered: number;
  totalDelayed: number;
}

/** Responde rápido: estamos bem? o que mudou? onde eu ajo? */
export interface RegionKpis {
  region: RegionId;
  regionName: string;
  total: number;
  delivered: number;
  onTime: number;
  delayed: number;
  onTimePct: number;
  avgLeadMin: number;
  avgDelayMin: number;
  avgCostBrl: number;
  totalLoadUnits: number;
  status: 'ok' | 'atencao' | 'critico';
}

export interface HexCell {
  /** Centro da célula (lat/lng). */
  lat: number;
  lng: number;
  count: number;
  volume: number;
  delayed: number;
}
