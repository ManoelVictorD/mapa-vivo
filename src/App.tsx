// VivaLog — torre de controle logística em tempo real (BH/RMBH).
// Layout HUD no padrão WareTrack: topbar 66px + cena em tela cheia com
// cartões de vidro fosco (KPIs, painel de detalhes, tracker, frota).
// A lógica é a do mapa-vivo (simulação determinística, KPIs, CSV) — só o
// visual mudou. Marca fictícia (VivaLog), dados sintéticos de BH/RMBH.
import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import CsvUpload from './components/CsvUpload';
import DataTable from './components/DataTable';
// Mapa deck.gl e painel ECharts também fora do bundle inicial.
const KpiPanel = lazy(() => import('./components/KpiPanel'));
const MapView = lazy(() => import('./components/MapView'));
import type { SelectedObject, CameraCmd } from './components/Scene3D';

// Cena 3D (three.js) fora do bundle inicial: a página abre e mostra o
// HUD na hora; o pátio entra em seguida (16/12/2026, timeout de carga).
const Scene3D = lazy(() => import('./components/Scene3D'));
import { DAY_END_MIN, DAY_START_MIN, WAREHOUSES, generateDeliveries, regionById, warehouseById } from './lib/data';
import { computeAllRegionKpis, computeOverall } from './lib/kpis';
import { aggregateHexbin } from './lib/hexbin';
import { stateAtTime } from './lib/simulation';
import { minutesToClock } from './lib/time';
import { BRAND } from './lib/theme';
import type { Delivery } from './lib/types';

const DEFAULT_DELIVERIES = generateDeliveries(20261206, 96);

const STATUS_LABEL: Record<string, string> = {
  parado: 'Parado no CD',
  carregando: 'Carregando',
  em_rota: 'Em rota',
  descarregando: 'Descarregando',
  retornando: 'Retornando ao CD',
};

const FORKLIFT_LABEL: Record<string, string> = {
  ociosa: 'Ociosa',
  carregando: 'Carregando',
  movendo: 'Em movimento',
};

const STATUS_CHIP: Record<string, 'green' | 'blue' | 'orange' | ''> = {
  parado: '',
  carregando: 'green',
  em_rota: 'blue',
  descarregando: 'green',
  retornando: '',
};

function LogoCube() {
  return (
    <svg width="37" height="37" viewBox="0 0 37 37" aria-hidden="true">
      <polygon points="18.5,2 34,11 18.5,19.5 3,11" fill="#8fa6f5" />
      <polygon points="3,11 18.5,19.5 18.5,35.5 3,27" fill="#2f5bea" />
      <polygon points="34,11 18.5,19.5 18.5,35.5 34,27" fill="#2347c9" />
    </svg>
  );
}

function CubeIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
      <path d="M12 2.5 21 7.5v9l-9 5-9-5v-9l9-5Z" />
      <path d="M12 12 21 7.5M12 12 3 7.5M12 12v9.5" />
    </svg>
  );
}

function TruckIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M1.5 6h12v10h-12z" />
      <path d="M13.5 9.5h4l3 3.5v3h-7" />
      <circle cx="6" cy="18" r="1.8" />
      <circle cx="17" cy="18" r="1.8" />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.5 2" />
    </svg>
  );
}

export default function App() {
  const [deliveries, setDeliveries] = useState<Delivery[]>(DEFAULT_DELIVERIES);
  const [customData, setCustomData] = useState(false);
  const [timeMin, setTimeMin] = useState(DAY_START_MIN);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(4);
  const [view, setView] = useState<'patio' | 'mapa'>('patio');
  const [selected, setSelected] = useState<SelectedObject>(null);
  const [showData, setShowData] = useState(false);
  const [fleetTab, setFleetTab] = useState<'trucks' | 'regions' | 'docks'>('trucks');
  const [cameraCmd, setCameraCmd] = useState<CameraCmd>(null);

  // O estado da operação é derivado do instante atual — rebobinar é
  // reconstruir do zero, sempre determinístico.
  const sim = useMemo(() => stateAtTime(deliveries, timeMin), [deliveries, timeMin]);
  const kpis = useMemo(() => computeAllRegionKpis(deliveries, timeMin), [deliveries, timeMin]);
  const overall = useMemo(() => computeOverall(deliveries, timeMin), [deliveries, timeMin]);
  const hexCells = useMemo(
    () => (view === 'mapa' ? aggregateHexbin(sim.deliveries, timeMin).length : 0),
    [sim.deliveries, timeMin, view],
  );
  const arcsActive = useMemo(
    () => sim.deliveries.filter((d) => d.departPlanned <= timeMin).length,
    [sim.deliveries, timeMin],
  );

  // ESP-16 (2026-12-29): titulo descritivo por vista e por aba da
  // frota, para a aba do navegador e o leitor de tela localizarem a
  // pessoa dentro da torre de controle.
  useEffect(() => {
    const vista = view === 'patio' ? 'Pátio 3D' : 'Mapa vivo';
    const aba =
      fleetTab === 'trucks'
        ? 'caminhões'
        : fleetTab === 'regions'
          ? 'regiões'
          : 'docas';
    document.title = `VivaLog: ${vista}, frota por ${aba} | Logística em tempo real`;
  }, [view, fleetTab]);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setTimeMin((t) => {
        if (t >= DAY_END_MIN) {
          setPlaying(false);
          return DAY_END_MIN;
        }
        return Math.min(DAY_END_MIN, t + speed);
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [playing, speed]);

  const selectedWarehouse =
    selected?.kind === 'warehouse' ? warehouseById(selected.id) : null;
  const selectedTruck =
    selected?.kind === 'truck' ? sim.trucks.find((t) => t.id === selected.id) : null;
  const selectedForklift =
    selected?.kind === 'forklift' ? sim.forklifts.find((f) => f.id === selected.id) : null;
  const selectedDelivery = selectedTruck?.deliveryId
    ? sim.deliveries.find((d) => d.id === selectedTruck.deliveryId)
    : null;
  const selectedRegion =
    selected?.kind === 'region' ? kpis.find((k) => k.region === selected.id) : null;

  const health = overall.onTimePct >= 90 ? 'Estamos bem' : overall.onTimePct >= 75 ? 'Atenção' : 'Crítico';
  const healthClass = overall.onTimePct >= 90 ? 'ok' : overall.onTimePct >= 75 ? 'warn' : 'bad';

  const trucksEnRoute = sim.trucks.filter((t) => t.status === 'em_rota').length;
  const docksOccupied = sim.docks.filter((d) => d.occupiedBy).length;
  const inTransitUnits = Object.values(sim.warehouses).reduce((s, w) => s + w.inTransitOut, 0);

  // Caminhão acompanhado pelo tracker: o selecionado, ou o primeiro ativo.
  const trackedTruck =
    selectedTruck ??
    sim.trucks.find((t) => t.status === 'em_rota' || t.status === 'descarregando' || t.status === 'carregando') ??
    null;
  const trackedDelivery = trackedTruck?.deliveryId
    ? sim.deliveries.find((d) => d.id === trackedTruck.deliveryId)
    : null;

  const sendCmd = (cmd: NonNullable<CameraCmd>['cmd']) =>
    setCameraCmd({ cmd, nonce: Date.now() });

  // Passos do tracker a partir do status do caminhão acompanhado.
  const trackerSteps = (() => {
    if (!trackedTruck || !trackedDelivery) return null;
    const s = trackedTruck.status;
    const done = (n: number) => (n <= (s === 'carregando' ? 1 : s === 'em_rota' ? 2 : s === 'descarregando' ? 3 : 4) ? 'done' : 'todo');
    const current = (n: number) =>
      (s === 'carregando' && n === 2) || (s === 'em_rota' && n === 3) || (s === 'descarregando' && n === 4)
        ? 'current'
        : done(n);
    const regionName = regionById(trackedDelivery.region).name;
    return [
      { label: 'Pedido confirmado', sub: `pedido ${trackedDelivery.id}`, state: done(1) },
      { label: 'Carregado', sub: `saída ${minutesToClock(trackedDelivery.departPlanned)}`, state: current(2) },
      { label: 'Em rota', sub: `chegada ${minutesToClock(trackedDelivery.arrivePlanned)}`, state: current(3) },
      { label: 'Descarregando', sub: `no destino · ${regionName}`, state: current(4) },
      {
        label: 'Entregue',
        sub: trackedDelivery.arriveActual
          ? `às ${minutesToClock(trackedDelivery.arriveActual)}`
          : `prev. ${minutesToClock(trackedDelivery.arrivePlanned)}`,
        state: s === 'retornando' ? 'done' : 'todo',
      },
    ] as Array<{ label: string; sub: string; state: 'done' | 'current' | 'todo' }>;
  })();
  const trackedDock = trackedTruck
    ? sim.docks.find((d) => d.occupiedBy === trackedTruck.id)
    : null;
  const trackedEta =
    trackedDelivery && trackedTruck?.status !== 'retornando'
      ? Math.max(0, trackedDelivery.arrivePlanned - timeMin)
      : null;

  return (
    <div className="app">
      <a className="skip-link" href="#conteudo">Pular para o conteúdo</a>
      <header className="topbar">
        <div className="brand">
          <span className="brand__logo" aria-hidden="true"><LogoCube /></span>
          <span>
            <h1 className="brand__name">{BRAND.name}</h1>
            <span className="brand__sub" style={{ display: 'block' }}>{BRAND.region}</span>
          </span>
        </div>

        <div className="view-switch" role="tablist" aria-label="Visão da operação">
          <button type="button" role="tab" aria-selected={view === 'patio'} onClick={() => setView('patio')}>
            Pátio 3D
          </button>
          <button type="button" role="tab" aria-selected={view === 'mapa'} onClick={() => setView('mapa')}>
            Mapa vivo
          </button>
        </div>

        <div className="timectl" role="group" aria-label="Controle de tempo da operação">
          <button
            type="button"
            className="timectl__btn"
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? 'Pausar simulação' : 'Reproduzir simulação'}
          >
            {playing ? '⏸' : '▶'}
          </button>
          <input
            type="range"
            min={DAY_START_MIN}
            max={DAY_END_MIN}
            step={5}
            value={timeMin}
            onChange={(e) => setTimeMin(Number(e.target.value))}
            aria-label="Horário da operação"
            aria-valuetext={minutesToClock(timeMin)}
          />
          <select value={speed} onChange={(e) => setSpeed(Number(e.target.value))} aria-label="Velocidade da simulação">
            <option value={1}>1×</option>
            <option value={4}>4×</option>
            <option value={16}>16×</option>
          </select>
          <output className="timectl__clock" aria-live="polite">{minutesToClock(timeMin)}</output>
        </div>

        <div className="tb-right">
          <span className="live-pill">
            <span className="live-dot" aria-hidden="true" />
            <span className="live-pill__label">Live</span>
          </span>
          <span className="health" role="status" aria-label={`Saúde da operação: ${health}`}>
            <span className={`health-dot ${healthClass}`} aria-hidden="true" />
            <strong>{health}</strong>
          </span>
          <button
            type="button"
            className="tb-btn"
            onClick={() => setShowData((v) => !v)}
            aria-expanded={showData}
          >
            Dados
          </button>
          <span className="tb-user">
            <span className="tb-user__avatar" aria-hidden="true">OP</span>
            <span className="tb-user__text">
              <span className="tb-user__name">{BRAND.operator}</span>
              <span className="tb-user__role">{BRAND.operatorRole}</span>
            </span>
          </span>
        </div>
      </header>

      <main id="conteudo" tabIndex={-1} className="stage-wrap">
        <div className="stage">
          {view === 'patio' ? (
            <Suspense fallback={<div className="cena-carregando" role="status">Carregando o pátio 3D…</div>}>
              <Scene3D sim={sim} selected={selected} onSelect={setSelected} cameraCmd={cameraCmd} />
            </Suspense>
          ) : (
            <Suspense fallback={<div className="cena-carregando" role="status">Carregando o mapa vivo…</div>}>
              <MapView deliveries={sim.deliveries} timeMin={timeMin} cameraCmd={cameraCmd} />
            </Suspense>
          )}
        </div>

        <div className="hud">
          {/* KPI cards (topo esquerdo) */}
          <div className="hud-region kpis" aria-label="Indicadores da operação">
            <div className="card kpi">
              <span className="kpi__tile" aria-hidden="true"><CubeIcon /></span>
              <span className="kpi__body">
                <span className="kpi__title" style={{ display: 'block' }}>Entregas concluídas</span>
                <span className="kpi__row">
                  <span className="kpi__value">{overall.delivered}</span>
                  <span className="kpi__delta">↑ {overall.delivered - overall.delayed} no prazo</span>
                </span>
                <span className="kpi__sub" style={{ display: 'block' }}>de {overall.total} entregas do dia</span>
              </span>
            </div>
            <div className="card kpi">
              <span className="kpi__tile" aria-hidden="true"><TruckIcon /></span>
              <span className="kpi__body">
                <span className="kpi__title" style={{ display: 'block' }}>Caminhões em rota</span>
                <span className="kpi__row">
                  <span className="kpi__value">{trucksEnRoute}</span>
                  <span className="kpi__delta">↑ {docksOccupied} nas docas</span>
                </span>
                <span className="kpi__sub" style={{ display: 'block' }}>12 caminhões na frota</span>
              </span>
            </div>
            <div className="card kpi">
              <span className="kpi__tile" aria-hidden="true"><ClockIcon /></span>
              <span className="kpi__body">
                <span className="kpi__title" style={{ display: 'block' }}>No prazo</span>
                <span className="kpi__row">
                  <span className="kpi__value">{overall.onTimePct}%</span>
                  <span
                    className="kpi__delta"
                    style={overall.onTimePct >= 90 ? undefined : { color: 'var(--orange)' }}
                  >
                    {overall.onTimePct >= 90 ? '↑ meta 90% atingida' : '↓ abaixo da meta 90%'}
                  </span>
                </span>
                <span className="kpi__sub" style={{ display: 'block' }}>{overall.delayed} atrasadas · {overall.delivered} entregues</span>
              </span>
            </div>
          </div>

          {/* Controles do mapa (direita, vertical) */}
          <div className="hud-region mapctl" aria-label="Controles do mapa">
            <div className="card mapctl__card">
              <button type="button" className="mapctl__btn" onClick={() => sendCmd('zoomIn')} aria-label="Aproximar">+</button>
              <button type="button" className="mapctl__btn" onClick={() => sendCmd('zoomOut')} aria-label="Afastar">−</button>
              <span className="mapctl__sep" aria-hidden="true" />
              <button type="button" className="mapctl__btn" onClick={() => sendCmd('rotateLeft')} aria-label="Girar para a esquerda">⟲</button>
              <button type="button" className="mapctl__btn" onClick={() => sendCmd('rotateRight')} aria-label="Girar para a direita">⟳</button>
              <span className="mapctl__sep" aria-hidden="true" />
              <button type="button" className="mapctl__btn" onClick={() => sendCmd('home')} aria-label="Voltar à visão inicial">⌂</button>
            </div>
          </div>

          {/* Painel de detalhes (direita, 336px) */}
          <aside className="hud-region detail" aria-label="Detalhes" tabIndex={0}>
            <div className="card detail__card">
              {selectedWarehouse && (
                <>
                  <div className="detail__head">
                    <span className="detail__tile" aria-hidden="true"><CubeIcon /></span>
                    <span>
                      <span className="detail__eyebrow">Armazém · {selectedWarehouse.shortName}</span>
                      <span className="detail__name" style={{ display: 'block' }}>{selectedWarehouse.name}</span>
                      <span className="detail__sub" style={{ display: 'block' }}>Capacidade {selectedWarehouse.capacity.toLocaleString('pt-BR')} un.</span>
                    </span>
                    <span className="detail__actions">
                      <button type="button" className="detail__close" onClick={() => setSelected(null)} aria-label="Fechar detalhes">✕</button>
                    </span>
                  </div>
                  <div className="detail__chiprow"><span className="chip chip--green">Operacional</span></div>
                  <dl className="detail__rows">
                    <div className="detail__row"><dt>Estoque</dt><dd>{sim.warehouses[selectedWarehouse.id].stock.toLocaleString('pt-BR')} / {selectedWarehouse.capacity.toLocaleString('pt-BR')} un.</dd></div>
                    <div className="detail__row"><dt>Em trânsito (saída)</dt><dd>{sim.warehouses[selectedWarehouse.id].inTransitOut} un.</dd></div>
                    <div className="detail__row"><dt>Entregas concluídas</dt><dd>{sim.warehouses[selectedWarehouse.id].delivered}</dd></div>
                    <div className="detail__row"><dt>Docas</dt><dd>{docksOccupied}/{WAREHOUSES.reduce((s, w) => s + w.docks, 0)} ocupadas</dd></div>
                  </dl>
                  <div className="bar" style={{ marginTop: 10 }} aria-label={`Estoque ${Math.round((sim.warehouses[selectedWarehouse.id].stock / selectedWarehouse.capacity) * 100)}% da capacidade`}>
                    <span className="bar__fill" style={{ width: `${(sim.warehouses[selectedWarehouse.id].stock / selectedWarehouse.capacity) * 100}%` }} />
                  </div>
                </>
              )}
              {selectedTruck && (
                <>
                  <div className="detail__head">
                    <span className="detail__tile" aria-hidden="true"><TruckIcon /></span>
                    <span>
                      <span className="detail__eyebrow">Caminhão · {warehouseById(selectedTruck.homeWarehouseId).shortName}</span>
                      <span className="detail__name" style={{ display: 'block' }}>{selectedTruck.plate}</span>
                      <span className="detail__sub" style={{ display: 'block' }}>Base {warehouseById(selectedTruck.homeWarehouseId).shortName}</span>
                    </span>
                    <span className="detail__actions">
                      <button type="button" className="detail__close" onClick={() => setSelected(null)} aria-label="Fechar detalhes">✕</button>
                    </span>
                  </div>
                  <div className="detail__chiprow">
                    <span className={`chip${STATUS_CHIP[selectedTruck.status] ? ` chip--${STATUS_CHIP[selectedTruck.status]}` : ''}`}>{STATUS_LABEL[selectedTruck.status]}</span>
                  </div>
                  <dl className="detail__rows">
                    <div className="detail__row"><dt>Status</dt><dd>{STATUS_LABEL[selectedTruck.status]}</dd></div>
                    <div className="detail__row"><dt>Base</dt><dd>{warehouseById(selectedTruck.homeWarehouseId).shortName}</dd></div>
                    <div className="detail__row"><dt>Carga</dt><dd>{selectedTruck.loadUnits} un.</dd></div>
                    {selectedDelivery && (
                      <>
                        <div className="detail__row"><dt>Entrega</dt><dd>{selectedDelivery.id}, {regionById(selectedDelivery.region).name}</dd></div>
                        <div className="detail__row"><dt>Partida prevista</dt><dd>{minutesToClock(selectedDelivery.departPlanned)}</dd></div>
                        <div className="detail__row"><dt>Chegada prevista</dt><dd>{minutesToClock(selectedDelivery.arrivePlanned)}</dd></div>
                      </>
                    )}
                  </dl>
                  <div className="bar" style={{ marginTop: 10 }} aria-label={`Progresso da rota ${Math.round(selectedTruck.progress * 100)}%`}>
                    <span className="bar__fill bar__fill--green" style={{ width: `${selectedTruck.progress * 100}%` }} />
                  </div>
                </>
              )}
              {selectedForklift && (
                <>
                  <div className="detail__head">
                    <span className="detail__tile" aria-hidden="true"><CubeIcon /></span>
                    <span>
                      <span className="detail__eyebrow">Empilhadeira · {warehouseById(selectedForklift.warehouseId).shortName}</span>
                      <span className="detail__name" style={{ display: 'block' }}>{selectedForklift.id}</span>
                      <span className="detail__sub" style={{ display: 'block' }}>Doca {selectedForklift.dock + 1}</span>
                    </span>
                    <span className="detail__actions">
                      <button type="button" className="detail__close" onClick={() => setSelected(null)} aria-label="Fechar detalhes">✕</button>
                    </span>
                  </div>
                  <div className="detail__chiprow">
                    <span className={`chip${selectedForklift.state === 'carregando' ? ' chip--green' : ''}`}>{FORKLIFT_LABEL[selectedForklift.state]}</span>
                  </div>
                  <dl className="detail__rows">
                    <div className="detail__row"><dt>Estado</dt><dd>{FORKLIFT_LABEL[selectedForklift.state]}</dd></div>
                    <div className="detail__row"><dt>Armazém</dt><dd>{warehouseById(selectedForklift.warehouseId).shortName}</dd></div>
                    <div className="detail__row"><dt>Doca</dt><dd>{selectedForklift.dock + 1}</dd></div>
                  </dl>
                </>
              )}
              {selectedRegion && (
                <>
                  <div className="detail__head">
                    <span className="detail__tile" aria-hidden="true"><ClockIcon /></span>
                    <span>
                      <span className="detail__eyebrow">Região · BH/RMBH</span>
                      <span className="detail__name" style={{ display: 'block' }}>{selectedRegion.regionName}</span>
                      <span className="detail__sub" style={{ display: 'block' }}>{selectedRegion.delivered}/{selectedRegion.total} entregues</span>
                    </span>
                    <span className="detail__actions">
                      <button type="button" className="detail__close" onClick={() => setSelected(null)} aria-label="Fechar detalhes">✕</button>
                    </span>
                  </div>
                  <div className="detail__chiprow">
                    <span className={`chip${selectedRegion.status === 'ok' ? ' chip--green' : selectedRegion.status === 'atencao' ? ' chip--orange' : ' chip--red'}`}>
                      {selectedRegion.status === 'ok' ? 'OK' : selectedRegion.status === 'atencao' ? 'Atenção' : 'Crítico'}
                    </span>
                  </div>
                  <dl className="detail__rows">
                    <div className="detail__row"><dt>Entregues</dt><dd>{selectedRegion.delivered}/{selectedRegion.total}</dd></div>
                    <div className="detail__row"><dt>No prazo</dt><dd>{selectedRegion.onTimePct}%</dd></div>
                    <div className="detail__row"><dt>Prazo médio</dt><dd>{selectedRegion.avgLeadMin} min</dd></div>
                    <div className="detail__row"><dt>Atraso médio</dt><dd>{selectedRegion.avgDelayMin} min</dd></div>
                    <div className="detail__row"><dt>Custo médio</dt><dd>R$ {selectedRegion.avgCostBrl.toFixed(2).replace('.', ',')}</dd></div>
                    <div className="detail__row"><dt>Volume</dt><dd>{selectedRegion.totalLoadUnits} un.</dd></div>
                  </dl>
                  <div className="bar" style={{ marginTop: 10 }} aria-label={`${selectedRegion.onTimePct}% no prazo`}>
                    <span className={`bar__fill${selectedRegion.status === 'ok' ? ' bar__fill--green' : selectedRegion.status === 'atencao' ? ' bar__fill--orange' : ''}`} style={{ width: `${selectedRegion.onTimePct}%` }} />
                  </div>
                </>
              )}
              {!selected && (
                <>
                  <div className="detail__head">
                    <span className="detail__tile" aria-hidden="true"><CubeIcon /></span>
                    <span>
                      <span className="detail__eyebrow">VivaLog · BH/RMBH</span>
                      <span className="detail__name" style={{ display: 'block' }}>Operação agora</span>
                      <span className="detail__sub" style={{ display: 'block' }}>{minutesToClock(timeMin)}, clique num armazém, caminhão ou empilhadeira na cena para ver o status.</span>
                    </span>
                  </div>
                  <div className="detail__section">
                    <div className="detail__tiles">
                      <div className="detail__tile-stat"><b>{overall.delivered}</b><span>Entregues</span></div>
                      <div className="detail__tile-stat"><b>{overall.onTimePct}%</b><span>No prazo</span></div>
                      <div className="detail__tile-stat"><b>{trucksEnRoute}/12</b><span>Caminhões em rota</span></div>
                      <div className="detail__tile-stat"><b>{inTransitUnits}</b><span>Unidades em trânsito</span></div>
                    </div>
                  </div>
                  {view === 'mapa' && (
                    <div className="detail__section">
                      <h3>Mapa vivo</h3>
                      <p style={{ margin: '0 0 4px', fontSize: 12, color: 'var(--text-2)' }}>
                        {arcsActive} arcos ativos · {hexCells} células de densidade
                      </p>
                      <p style={{ margin: 0, fontSize: 12, color: 'var(--text-2)' }}>
                        Arco azul: origem · arco âmbar: no prazo · arco vermelho: atrasado.
                        A altura dos hexágonos é o volume de entregas na região.
                      </p>
                    </div>
                  )}
                  <div className="detail__section">
                    <h3>Últimos eventos</h3>
                    <ol className="detail__events">
                      {[...sim.events].slice(-5).reverse().map((e, i) => (
                        <li key={`${e.at}-${i}`}>
                          <strong>{minutesToClock(e.at)}</strong>, {e.message}
                        </li>
                      ))}
                      {sim.events.length === 0 && <li>Nenhum evento ainda, o dia começa às 06:00.</li>}
                    </ol>
                  </div>
                </>
              )}
            </div>
          </aside>

          {/* Shipment tracker (embaixo esquerda, 860px) */}
          <div className="hud-region tracker" aria-label="Acompanhamento de entrega">
            <div className="card tracker__card">
              <div className="tracker__main">
                <div className="tracker__head">
                  <span aria-hidden="true" style={{ color: 'var(--blue)', display: 'inline-flex' }}><TruckIcon /></span>
                  <span className="tracker__title">Acompanhamento de entrega</span>
                  <span className="tracker__meta">
                    {trackedTruck ? `${trackedTruck.plate} · VivaLog` : 'Nenhum caminhão ativo'}
                  </span>
                </div>
                {trackerSteps ? (
                  <div className="tracker__steps">
                    {trackerSteps.map((step, i) => (
                      <div key={step.label} className={`tracker__step tracker__step--${step.state}`}>
                        <span className="tracker__dot">{step.state === 'done' ? '✓' : i + 1}</span>
                        <div className="tracker__label">{step.label}</div>
                        <div className="tracker__sub">{step.sub}</div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="tracker__empty">Selecione um caminhão para acompanhar a entrega.</p>
                )}
              </div>
              {trackedTruck && trackedDelivery && (
                <button
                  type="button"
                  className="tracker__ship"
                  onClick={() => setSelected({ kind: 'truck', id: trackedTruck.id })}
                  title={`Selecionar caminhão ${trackedTruck.plate}`}
                >
                  <span aria-hidden="true" style={{ color: 'var(--blue)', display: 'inline-flex' }}><TruckIcon /></span>
                  <span className="tracker__ship-id">#{trackedDelivery.id}</span>
                  <span className="tracker__ship-to">Para: {regionById(trackedDelivery.region).name}</span>
                  <span className={`chip${STATUS_CHIP[trackedTruck.status] ? ` chip--${STATUS_CHIP[trackedTruck.status]}` : ''}`}>{STATUS_LABEL[trackedTruck.status]}</span>
                  <span className="tracker__ship-foot">
                    {warehouseById(trackedTruck.homeWarehouseId).shortName}
                    {trackedDock ? ` · Doca ${trackedDock.dock + 1}` : ''}
                    {trackedEta !== null ? ` · ${trackedEta} min restantes` : ' · entregue'}
                  </span>
                  <span aria-hidden="true">›</span>
                </button>
              )}
            </div>
          </div>

          {/* Fleet panel (embaixo direita, 430px) */}
          <div className="hud-region fleet" aria-label="Frota e regiões">
            <div className="card fleet__card">
              <div className="fleet__head">
                <div className="fleet__tabs" role="tablist" aria-label="Abas da frota">
                  <button type="button" role="tab" aria-selected={fleetTab === 'trucks'} onClick={() => setFleetTab('trucks')}>
                    Caminhões {sim.trucks.length}
                  </button>
                  <button type="button" role="tab" aria-selected={fleetTab === 'regions'} onClick={() => setFleetTab('regions')}>
                    Regiões {kpis.length}
                  </button>
                  <button type="button" role="tab" aria-selected={fleetTab === 'docks'} onClick={() => setFleetTab('docks')}>
                    Docas {docksOccupied}/{sim.docks.length}
                  </button>
                </div>
                <span className="fleet__site">BH/RMBH</span>
              </div>
              <ul className="fleet__rows">
                {fleetTab === 'trucks' &&
                  sim.trucks.map((t) => (
                    <li key={t.id} className="fleet__row">
                      <button
                        type="button"
                        onClick={() => setSelected({ kind: 'truck', id: t.id })}
                        aria-pressed={selected?.kind === 'truck' && selected.id === t.id}
                      >
                        <span className="fleet__row-id">
                          <span className="fleet__row-title">{t.plate}</span>
                          <span className="fleet__row-sub">{warehouseById(t.homeWarehouseId).shortName}</span>
                        </span>
                        <span className="fleet__row-mid">
                          <span className="fleet__dot" style={{ background: t.status === 'em_rota' ? 'var(--blue)' : t.status === 'carregando' || t.status === 'descarregando' ? 'var(--green)' : 'var(--gray-chip)' }} aria-hidden="true" />{' '}
                          {STATUS_LABEL[t.status]}
                        </span>
                        <span className="fleet__row-right">{t.loadUnits} un.</span>
                        <span aria-hidden="true">›</span>
                      </button>
                    </li>
                  ))}
                {fleetTab === 'regions' &&
                  kpis.map((k) => (
                    <li key={k.region} className="fleet__row">
                      <button
                        type="button"
                        onClick={() => setSelected({ kind: 'region', id: k.region })}
                        aria-pressed={selected?.kind === 'region' && selected.id === k.region}
                      >
                        <span className="fleet__row-id">
                          <span className="fleet__row-title">{k.regionName}</span>
                          <span className="fleet__row-sub">{k.delivered}/{k.total} entregues</span>
                        </span>
                        <span className="fleet__row-mid">
                          <span className="fleet__dot" style={{ background: k.status === 'ok' ? 'var(--green)' : k.status === 'atencao' ? 'var(--orange)' : 'var(--red)' }} aria-hidden="true" />{' '}
                          {k.status === 'ok' ? 'OK' : k.status === 'atencao' ? 'Atenção' : 'Crítico'}
                        </span>
                        <span className="fleet__row-right">{k.onTimePct}% no prazo</span>
                        <span aria-hidden="true">›</span>
                      </button>
                    </li>
                  ))}
                {fleetTab === 'docks' &&
                  sim.docks.map((d) => {
                    const truck = d.occupiedBy ? sim.trucks.find((t) => t.id === d.occupiedBy) : null;
                    return (
                      <li key={`${d.warehouseId}-${d.dock}`} className="fleet__row">
                        <button
                          type="button"
                          onClick={() =>
                            truck
                              ? setSelected({ kind: 'truck', id: truck.id })
                              : setSelected({ kind: 'warehouse', id: d.warehouseId })
                          }
                          aria-pressed={false}
                        >
                          <span className="fleet__row-id">
                            <span className="fleet__row-title">Doca {d.dock + 1}</span>
                            <span className="fleet__row-sub">{warehouseById(d.warehouseId).shortName}</span>
                          </span>
                          <span className="fleet__row-mid">
                            {truck ? `Caminhão ${truck.plate}` : 'Livre'}
                          </span>
                          <span className={`chip${truck ? ' chip--green' : ''}`}>{truck ? 'Ocupada' : 'Livre'}</span>
                          <span aria-hidden="true">›</span>
                        </button>
                      </li>
                    );
                  })}
              </ul>
            </div>
          </div>

          {/* Drawer de dados (gráficos, tabela, CSV) */}
          {showData && (
            <div className="card data-drawer" role="dialog" aria-label="Dados da operação">
              <div className="data-drawer__head">
                <div>
                  <h2>Dados da operação</h2>
                  <p>Gráficos, tabela de entregas e importação de CSV, tudo processado no seu navegador.</p>
                </div>
                <button
                  type="button"
                  className="tb-btn"
                  style={{ marginLeft: 'auto' }}
                  onClick={() => setShowData(false)}
                >
                  Fechar
                </button>
              </div>
              <div className="data-drawer__body">
                <Suspense fallback={<p role="status">Carregando os indicadores…</p>}>
                  <KpiPanel deliveries={deliveries} kpis={kpis} timeMin={timeMin} />
                </Suspense>
                <DataTable deliveries={sim.deliveries} />
                <section aria-label="Seus dados">
                  <h3>Seus dados</h3>
                  <p>{customData ? 'Usando o seu CSV.' : 'Usando dados sintéticos de exemplo (96 entregas, BH/RMBH).'}</p>
                  <CsvUpload
                    onLoad={(d) => {
                      setDeliveries(d);
                      setCustomData(true);
                      setTimeMin(DAY_START_MIN);
                      setPlaying(true);
                    }}
                    onReset={() => {
                      setDeliveries(DEFAULT_DELIVERIES);
                      setCustomData(false);
                      setTimeMin(DAY_START_MIN);
                    }}
                  />
                  <p className="fineprint">O arquivo é processado só no seu navegador, nada é enviado a nenhum servidor.</p>
                </section>
                <p className="footer-note">
                  VivaLog v1, marca fictícia; dados sintéticos e documentados (nenhum dado real de empresa).
                  Inspiração de design e dinâmica: WareTrack, de Enricho Alkalas (projeto privado, divulgado
                  por Valter Perez no LinkedIn), torre de controle logística 3D em tempo real.
                  Mapa base: Esri Light Gray Canvas via deck.gl TileLayer (© Esri · HERE · Garmin · FAO · NOAA · USGS).
                  Armazéns: {WAREHOUSES.map((w) => w.name).join(' · ')}
                </p>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
