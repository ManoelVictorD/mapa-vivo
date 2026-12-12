// Motor de simulação em tempo real — puro, determinístico e testável.
// Um caminhão sai → a carga e o estoque atualizam; uma entrega chega →
// os contadores e os KPIs mudam. O estado em qualquer instante `t` é
// reproduzível: `stateAtTime(deliveries, t)` reconstrói do zero, o que
// permite rebobinar o dia no controle de tempo sem estado fantasma.

import {
  DAY_START_MIN,
  TRUCK_PLATES,
  WAREHOUSES,
  plannedDelayMin,
  warehouseById,
} from './data';
import { minutesToClock } from './time';
import type {
  Delivery,
  ForkliftState,
  SimEvent,
  SimState,
  TruckState,
} from './types';

const LOAD_MIN = 15; // carregamento antes da saída
const UNLOAD_MIN = 15; // descarga na chegada
const MAX_EVENTS = 200;
// Teto de avanço: um dia operacional inteiro a partir do início.
// Sem o teto, `advanceTo(state, Infinity)` travava a aba para sempre
// (o `while` nunca terminava) — ver teste adversário.
const MAX_ADVANCE_MIN = DAY_START_MIN + 24 * 60;

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function createInitialState(deliveries: Delivery[]): SimState {
  const trucks: TruckState[] = TRUCK_PLATES.map((plate, i) => {
    const home = WAREHOUSES[i % WAREHOUSES.length];
    return {
      id: plate,
      plate,
      homeWarehouseId: home.id,
      status: 'parado',
      deliveryId: null,
      progress: 0,
      x: home.x,
      z: home.z,
      loadUnits: 0,
    };
  });
  const forklifts: ForkliftState[] = WAREHOUSES.flatMap((w, wi) => {
    const count = wi === 0 || wi === 3 ? 2 : 1;
    return Array.from({ length: count }, (_, k) => ({
      id: `EMP-${w.shortName.replace('CD ', '')}-${k + 1}`,
      warehouseId: w.id,
      dock: k,
      x: w.x + 3 + k * 2,
      z: w.z + 4,
      state: 'ociosa' as const,
      targetX: w.x + 3 + k * 2,
      targetZ: w.z + 4,
    }));
  });
  return {
    timeMin: DAY_START_MIN,
    warehouses: Object.fromEntries(
      WAREHOUSES.map((w) => [
        w.id,
        { stock: w.initialStock, inTransitOut: 0, delivered: 0 },
      ]),
    ),
    trucks,
    forklifts,
    docks: WAREHOUSES.flatMap((w) =>
      Array.from({ length: w.docks }, (_, d) => ({
        warehouseId: w.id,
        dock: d,
        occupiedBy: null as string | null,
      })),
    ),
    deliveries: (Array.isArray(deliveries) ? deliveries : [])
      .filter((d) => d && typeof d === 'object')
      .map((d) => ({
        ...d,
        status: 'agendada' as const,
        departActual: null,
        arriveActual: null,
      })),
    events: [],
    totalDelivered: 0,
    totalDelayed: 0,
  };
}

function pushEvent(state: SimState, event: SimEvent): void {
  state.events.push(event);
  if (state.events.length > MAX_EVENTS) {
    state.events.splice(0, state.events.length - MAX_EVENTS);
  }
}

/**
 * Filas por caminhão e índice por id, calculados UMA vez por estado.
 * Antes, `queueFor` filtrava+ordenava as entregas para cada caminhão
 * em cada minuto simulado: com o CSV máximo (5.000 entregas) o
 * `stateAtTime` do fim do dia levava ~1,3 s — e a tela recalcula a
 * cada tick. As entregas são os mesmos objetos (status muta no lugar),
 * então a fila cacheada continua válida durante todo o avanço.
 */
const queueCache = new WeakMap<Delivery[], Map<string, Delivery[]>>();
const byIdCache = new WeakMap<Delivery[], Map<string, Delivery>>();

function queuesFor(state: SimState): Map<string, Delivery[]> {
  let queues = queueCache.get(state.deliveries);
  if (!queues) {
    queues = new Map();
    for (const d of state.deliveries) {
      const fila = queues.get(d.truckId) ?? [];
      fila.push(d);
      queues.set(d.truckId, fila);
    }
    for (const fila of queues.values()) {
      fila.sort((a, b) => a.departPlanned - b.departPlanned);
    }
    queueCache.set(state.deliveries, queues);
  }
  return queues;
}

function deliveryById(state: SimState, id: string | null): Delivery | undefined {
  if (id === null) return undefined;
  let index = byIdCache.get(state.deliveries);
  if (!index) {
    index = new Map(state.deliveries.map((d) => [d.id, d]));
    byIdCache.set(state.deliveries, index);
  }
  return index.get(id);
}

/** Fila de entregas de um caminhão, ordenada pela partida planejada. */
function queueFor(state: SimState, truckId: string): Delivery[] {
  return queuesFor(state).get(truckId) ?? [];
}

/**
 * Avança a simulação minuto a minuto até `toMin`.
 * Rebobinar = reconstruir do zero com `stateAtTime` (não chamar com toMin menor).
 */
export function advanceTo(state: SimState, toMin: number): SimState {
  if (!Number.isFinite(toMin) && toMin !== Number.POSITIVE_INFINITY) return state;
  const target = Math.min(Math.max(state.timeMin, toMin), MAX_ADVANCE_MIN);
  while (state.timeMin < target) {
    state.timeMin += 1;
    stepMinute(state);
  }
  return state;
}

/** Estado determinístico da operação no instante `t`. */
export function stateAtTime(deliveries: Delivery[], t: number): SimState {
  const state = createInitialState(deliveries);
  return advanceTo(state, Math.max(DAY_START_MIN, t));
}

function stepMinute(state: SimState): void {
  const t = state.timeMin;

  for (const truck of state.trucks) {
    const queue = queueFor(state, truck.id);
    // Continua a entrega atual; só começa outra quando está parado.
    const continuing = queue.find((d) => d.id === truck.deliveryId);
    const next =
      truck.status === 'parado'
        ? queue.find((d) => d.status === 'agendada' && d.departPlanned - LOAD_MIN <= t)
        : undefined;
    const active = continuing ?? next;
    if (!active) {
      if (truck.status !== 'parado') {
        truck.status = 'parado';
        truck.deliveryId = null;
        truck.progress = 0;
        const home = warehouseById(truck.homeWarehouseId);
        truck.x = home.x;
        truck.z = home.z;
        truck.loadUnits = 0;
      }
      continue;
    }

    const origin = WAREHOUSES.find((w) => w.id === active.originId);
    if (!origin || !state.warehouses[active.originId]) {
      // Origem desconhecida (dado fora do CSV validado): marca como
      // entregue e libera o caminhão — nunca derruba a simulação.
      active.status = 'entregue';
      truck.status = 'parado';
      truck.deliveryId = null;
      continue;
    }
    const delay = plannedDelayMin(active);
    const arriveActual = active.arrivePlanned + delay;
    const unloadEnd = arriveActual + UNLOAD_MIN;
    const returnEnd = unloadEnd + (active.arrivePlanned - active.departPlanned);

    // Efeitos de saída/chegada são guardados pelos campos departActual /
    // arriveActual (não pelo status): um caminhão ocupado pode pegar a
    // próxima entrega já depois da partida prevista — nesse caso a saída
    // acontece "atrasada" no minuto em que ele fica livre, sem pular o ciclo.
    const doDepart = () => {
      if (active.departActual !== null) return;
      active.departActual = active.departPlanned;
      if (active.status === 'agendada' || active.status === 'carregando') {
        active.status = 'em_rota';
      }
      const wh = state.warehouses[active.originId];
      wh.stock = Math.max(0, wh.stock - active.loadUnits);
      wh.inTransitOut += active.loadUnits;
      releaseDock(state, truck.id);
      pushEvent(state, {
        at: t,
        kind: 'saida',
        message: `${truck.plate} saiu do ${origin.shortName} com ${active.loadUnits} unidades para ${active.region} (${active.id}).`,
        deliveryId: active.id,
        truckId: truck.id,
      });
    };
    const doArrive = () => {
      if (active.arriveActual !== null) return;
      doDepart();
      const wasLate = delay > 0;
      active.status = 'descarregando';
      active.arriveActual = arriveActual;
      const wh = state.warehouses[active.originId];
      wh.inTransitOut = Math.max(0, wh.inTransitOut - active.loadUnits);
      wh.delivered += 1;
      state.totalDelivered += 1;
      if (wasLate) state.totalDelayed += 1;
      pushEvent(state, {
        at: t,
        kind: 'chegada',
        message: `${truck.plate} chegou ao destino (${active.id})${wasLate ? ` com ${delay} min de atraso` : ' no prazo'}.`,
        deliveryId: active.id,
        truckId: truck.id,
      });
    };

    if (t < active.departPlanned) {
      // Carregando no CD de origem.
      if (active.status === 'agendada') {
        active.status = 'carregando';
        occupyDock(state, active.originId, truck.id);
        pushEvent(state, {
          at: t,
          kind: 'carga',
          message: `${truck.plate} começou a carregar ${active.loadUnits} unidades no ${origin.shortName} (${active.id}).`,
          deliveryId: active.id,
          truckId: truck.id,
        });
      }
      truck.status = 'carregando';
      truck.deliveryId = active.id;
      truck.progress = 0;
      truck.x = origin.x + 2;
      truck.z = origin.z + 3;
      truck.loadUnits = active.loadUnits;
    } else if (t < arriveActual) {
      // Em rota: origem -> destino.
      doDepart();
      if (t > active.arrivePlanned && active.status === 'em_rota' && delay > 0) {
        active.status = 'atrasada';
        pushEvent(state, {
          at: t,
          kind: 'atraso',
          message: `${active.id} passou do prazo previsto (${minutesToClock(active.arrivePlanned)}) — atraso de ${delay} min.`,
          deliveryId: active.id,
          truckId: truck.id,
        });
      }
      const span = arriveActual - active.departPlanned;
      const p = span > 0 ? (t - active.departPlanned) / span : 1;
      truck.status = 'em_rota';
      truck.deliveryId = active.id;
      truck.progress = Math.min(1, Math.max(0, p));
      truck.x = lerp(origin.x, active.destX, truck.progress);
      truck.z = lerp(origin.z, active.destZ, truck.progress);
      truck.loadUnits = active.loadUnits;
    } else if (t < unloadEnd) {
      // Descarregando no destino.
      doArrive();
      truck.status = 'descarregando';
      truck.deliveryId = active.id;
      truck.progress = 1;
      truck.x = active.destX;
      truck.z = active.destZ;
      truck.loadUnits = active.loadUnits;
    } else if (t < returnEnd) {
      // Retornando vazio ao CD de origem. A entrega já está concluída
      // (status 'entregue'); o caminhão continua vinculado a ela pelo
      // deliveryId até voltar ao CD — é o que anima o retorno.
      // (doArrive cobre a retirada muito tardia: entrega pega depois da
      // janela de descarga — conta a chegada antes de fechar o ciclo.)
      doArrive();
      if (active.status === 'descarregando') {
        active.status = 'entregue';
        pushEvent(state, {
          at: t,
          kind: 'descarga',
          message: `${active.id} entregue — ${active.loadUnits} unidades descarregadas.`,
          deliveryId: active.id,
          truckId: truck.id,
        });
      }
      const span = returnEnd - unloadEnd;
      const p = span > 0 ? (t - unloadEnd) / span : 1;
      truck.status = 'retornando';
      truck.deliveryId = active.id;
      truck.progress = Math.min(1, Math.max(0, p));
      truck.x = lerp(active.destX, origin.x, truck.progress);
      truck.z = lerp(active.destZ, origin.z, truck.progress);
      truck.loadUnits = 0;
    } else {
      // Ciclo concluído.
      doArrive();
      if (active.status !== 'entregue') active.status = 'entregue';
      truck.status = 'parado';
      truck.deliveryId = null;
      truck.progress = 0;
      truck.x = origin.x;
      truck.z = origin.z;
      truck.loadUnits = 0;
    }
  }

  // Empilhadeiras: movem-se entre as docas do próprio CD; ficam
  // "carregando" quando há um caminhão carregando naquele CD.
  for (const fork of state.forklifts) {
    const wh = warehouseById(fork.warehouseId);
    const loadingHere = state.trucks.some(
      (tr) =>
        tr.status === 'carregando' &&
        tr.deliveryId !== null &&
        deliveryById(state, tr.deliveryId)?.originId === fork.warehouseId,
    );
    if (loadingHere) {
      fork.state = 'carregando';
    } else {
      // Passeio determinístico entre docas: alvo muda a cada 20 min.
      const slot = Math.floor(t / 20) + fork.dock;
      const targetX = wh.x + 2 + ((slot * 7) % 9);
      const targetZ = wh.z + 5 + ((slot * 5) % 6);
      fork.targetX = targetX;
      fork.targetZ = targetZ;
      const dx = targetX - fork.x;
      const dz = targetZ - fork.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.4) {
        fork.state = 'movendo';
        const step = Math.min(dist, 0.9);
        fork.x += (dx / dist) * step;
        fork.z += (dz / dist) * step;
      } else {
        fork.state = 'ociosa';
      }
    }
  }
}

function occupyDock(state: SimState, warehouseId: string, truckId: string): void {
  const dock = state.docks.find(
    (d) => d.warehouseId === warehouseId && d.occupiedBy === null,
  );
  if (dock) dock.occupiedBy = truckId;
}

function releaseDock(state: SimState, truckId: string): void {
  const dock = state.docks.find((d) => d.occupiedBy === truckId);
  if (dock) dock.occupiedBy = null;
}
