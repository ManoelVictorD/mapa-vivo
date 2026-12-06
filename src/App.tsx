import { useEffect, useMemo, useState } from 'react';
import CsvUpload from './components/CsvUpload';
import DataTable from './components/DataTable';
import KpiPanel from './components/KpiPanel';
import MapView from './components/MapView';
import Scene3D, { type SelectedObject } from './components/Scene3D';
import TimeScrubber from './components/TimeScrubber';
import { DAY_END_MIN, DAY_START_MIN, WAREHOUSES, generateDeliveries, warehouseById } from './lib/data';
import { computeAllRegionKpis, computeOverall } from './lib/kpis';
import { stateAtTime } from './lib/simulation';
import { minutesToClock } from './lib/time';
import type { Delivery } from './lib/types';

const DEFAULT_DELIVERIES = generateDeliveries(20261206, 96);

const STATUS_LABEL: Record<string, string> = {
  parado: 'Parado no CD',
  carregando: 'Carregando',
  em_rota: 'Em rota',
  descarregando: 'Descarregando',
  retornando: 'Retornando ao CD',
};

export default function App() {
  const [deliveries, setDeliveries] = useState<Delivery[]>(DEFAULT_DELIVERIES);
  const [customData, setCustomData] = useState(false);
  const [timeMin, setTimeMin] = useState(DAY_START_MIN);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(4);
  const [view, setView] = useState<'patio' | 'mapa'>('patio');
  const [selected, setSelected] = useState<SelectedObject>(null);
  const [showTable, setShowTable] = useState(false);

  // O estado da operação é derivado do instante atual — rebobinar é
  // reconstruir do zero, sempre determinístico.
  const sim = useMemo(() => stateAtTime(deliveries, timeMin), [deliveries, timeMin]);
  const kpis = useMemo(() => computeAllRegionKpis(deliveries, timeMin), [deliveries, timeMin]);
  const overall = useMemo(() => computeOverall(deliveries, timeMin), [deliveries, timeMin]);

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

  const health = overall.onTimePct >= 90 ? 'Estamos bem' : overall.onTimePct >= 75 ? 'Atenção' : 'Crítico';

  return (
    <div className="app">
      <a className="skip-link" href="#conteudo">Pular para o conteúdo</a>
      <header className="topbar">
        <div>
          <h1>Mapa-vivo</h1>
          <p className="subtitle">Torre de controle logística em tempo real — Belo Horizonte / RMBH</p>
        </div>
        <div className="health" role="status" aria-label={`Saúde da operação: ${health}`}>
          <span className={`health-dot ${overall.onTimePct >= 90 ? 'ok' : overall.onTimePct >= 75 ? 'warn' : 'bad'}`} />
          <strong>{health}</strong>
          <span>{overall.delivered} entregues · {overall.delayed} atrasadas · {overall.onTimePct}% no prazo</span>
        </div>
      </header>

      <main id="conteudo">
        <div className="view-tabs" role="tablist" aria-label="Visão da operação">
          <button role="tab" aria-selected={view === 'patio'} onClick={() => setView('patio')}>
            Pátio 3D — armazéns e frota
          </button>
          <button role="tab" aria-selected={view === 'mapa'} onClick={() => setView('mapa')}>
            Mapa vivo — arcos e hexbin 3D
          </button>
          <button type="button" onClick={() => setShowTable((v) => !v)} aria-expanded={showTable}>
            {showTable ? 'Ocultar tabela de dados' : 'Ver tabela de dados (acessível)'}
          </button>
        </div>

        <TimeScrubber
          timeMin={timeMin}
          playing={playing}
          speed={speed}
          onTimeChange={(t) => setTimeMin(t)}
          onPlayPause={() => setPlaying((p) => !p)}
          onSpeedChange={setSpeed}
          onReset={() => {
            setTimeMin(DAY_START_MIN);
            setPlaying(true);
          }}
        />

        <div className="layout">
          <section className="stage" aria-label={view === 'patio' ? 'Cena 3D do pátio logístico' : 'Mapa vivo da operação'}>
            {view === 'patio' ? (
              <Scene3D sim={sim} selected={selected} onSelect={setSelected} />
            ) : (
              <MapView deliveries={sim.deliveries} timeMin={timeMin} />
            )}
            <p className="hint">
              {view === 'patio'
                ? 'Arraste para orbitar, role para zoom. Clique num armazém, caminhão ou empilhadeira para ver o status. A altura do armazém é o estoque.'
                : 'Arraste para navegar, role para zoom. Cada arco é uma entrega; a altura dos hexágonos é o volume de entregas na região.'}
            </p>
          </section>

          <aside className="sidebar" aria-label="Painel de status">
            <section className="panel">
              <h2>Operação agora — {minutesToClock(timeMin)}</h2>
              <dl className="stats">
                <div><dt>Entregas do dia</dt><dd>{deliveries.length}</dd></div>
                <div><dt>Entregues</dt><dd>{overall.delivered}</dd></div>
                <div><dt>Atrasadas</dt><dd>{overall.delayed}</dd></div>
                <div><dt>No prazo</dt><dd>{overall.onTimePct}%</dd></div>
                <div><dt>Unidades em trânsito</dt><dd>{Object.values(sim.warehouses).reduce((s, w) => s + w.inTransitOut, 0)}</dd></div>
                <div><dt>Caminhões em rota</dt><dd>{sim.trucks.filter((t) => t.status === 'em_rota').length}/12</dd></div>
              </dl>
            </section>

            <section className="panel" aria-label="Objeto selecionado">
              <h2>{selected ? 'Objeto selecionado' : 'Nada selecionado'}</h2>
              {!selected && <p>Clique num armazém, caminhão ou empilhadeira na cena 3D — ou numa região na lista abaixo — para ver o status.</p>}
              {selectedWarehouse && (
                <dl className="stats">
                  <div><dt>Armazém</dt><dd>{selectedWarehouse.name}</dd></div>
                  <div><dt>Estoque</dt><dd>{sim.warehouses[selectedWarehouse.id].stock.toLocaleString('pt-BR')} / {selectedWarehouse.capacity.toLocaleString('pt-BR')} un.</dd></div>
                  <div><dt>Em trânsito (saída)</dt><dd>{sim.warehouses[selectedWarehouse.id].inTransitOut} un.</dd></div>
                  <div><dt>Entregas concluídas</dt><dd>{sim.warehouses[selectedWarehouse.id].delivered}</dd></div>
                  <div><dt>Docas</dt><dd>{sim.docks.filter((d) => d.warehouseId === selectedWarehouse.id && d.occupiedBy).length}/{selectedWarehouse.docks} ocupadas</dd></div>
                </dl>
              )}
              {selectedTruck && (
                <dl className="stats">
                  <div><dt>Caminhão</dt><dd>{selectedTruck.plate}</dd></div>
                  <div><dt>Status</dt><dd>{STATUS_LABEL[selectedTruck.status]}</dd></div>
                  <div><dt>Base</dt><dd>{warehouseById(selectedTruck.homeWarehouseId).shortName}</dd></div>
                  <div><dt>Carga</dt><dd>{selectedTruck.loadUnits} un.</dd></div>
                  {selectedDelivery && (
                    <>
                      <div><dt>Entrega</dt><dd>{selectedDelivery.id} — {selectedDelivery.region}</dd></div>
                      <div><dt>Partida prevista</dt><dd>{minutesToClock(selectedDelivery.departPlanned)}</dd></div>
                      <div><dt>Chegada prevista</dt><dd>{minutesToClock(selectedDelivery.arrivePlanned)}</dd></div>
                    </>
                  )}
                </dl>
              )}
              {selectedForklift && (
                <dl className="stats">
                  <div><dt>Empilhadeira</dt><dd>{selectedForklift.id}</dd></div>
                  <div><dt>Estado</dt><dd>{selectedForklift.state}</dd></div>
                  <div><dt>Armazém</dt><dd>{warehouseById(selectedForklift.warehouseId).shortName}</dd></div>
                  <div><dt>Doca</dt><dd>{selectedForklift.dock + 1}</dd></div>
                </dl>
              )}
              {selected && <button type="button" onClick={() => setSelected(null)}>Limpar seleção</button>}
            </section>

            <section className="panel">
              <h2>KPIs por região — onde agir</h2>
              <ul className="regions">
                {kpis.map((k) => (
                  <li key={k.region}>
                    <button
                      type="button"
                      onClick={() => setSelected({ kind: 'region', id: k.region })}
                      aria-pressed={selected?.kind === 'region' && selected.id === k.region}
                    >
                      <span>{k.regionName}</span>
                      <span>{k.onTimePct}% no prazo · {k.delivered}/{k.total} entregues</span>
                      <span className={`badge ${k.status}`}>{k.status === 'ok' ? 'OK' : k.status === 'atencao' ? 'Atenção' : 'Crítico'}</span>
                    </button>
                  </li>
                ))}
              </ul>
              {selected?.kind === 'region' && (
                <dl className="stats">
                  {(() => {
                    const k = kpis.find((x) => x.region === selected.id)!;
                    return (
                      <>
                        <div><dt>Prazo médio</dt><dd>{k.avgLeadMin} min</dd></div>
                        <div><dt>Atraso médio</dt><dd>{k.avgDelayMin} min</dd></div>
                        <div><dt>Custo médio</dt><dd>R$ {k.avgCostBrl.toFixed(2).replace('.', ',')}</dd></div>
                        <div><dt>Volume</dt><dd>{k.totalLoadUnits} un.</dd></div>
                      </>
                    );
                  })()}
                </dl>
              )}
            </section>

            <section className="panel">
              <KpiPanel deliveries={deliveries} kpis={kpis} timeMin={timeMin} />
            </section>

            <section className="panel">
              <h2>Últimos eventos</h2>
              <ol className="events">
                {[...sim.events].slice(-8).reverse().map((e, i) => (
                  <li key={`${e.at}-${i}`}>
                    <strong>{minutesToClock(e.at)}</strong> — {e.message}
                  </li>
                ))}
                {sim.events.length === 0 && <li>Nenhum evento ainda — o dia começa às 06:00.</li>}
              </ol>
            </section>

            <section className="panel">
              <h2>Seus dados</h2>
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
              <p className="fineprint">O arquivo é processado só no seu navegador — nada é enviado a nenhum servidor.</p>
            </section>
          </aside>
        </div>

        {showTable && <DataTable deliveries={sim.deliveries} />}

        <footer className="footer">
          <p>
            Mapa-vivo v1 — dados sintéticos e documentados (nenhum dado real de empresa).
            Inspiração de design e dinâmica: WareTrack, de Valter Perez — sistema de gestão
            logística em tempo real estilo jogo de estratégia (React + React Three Fiber).
            Mapa base: Esri Dark Gray Canvas via deck.gl TileLayer (© Esri · HERE · Garmin · FAO · NOAA · USGS).
          </p>
          <p>Armazéns: {WAREHOUSES.map((w) => w.name).join(' · ')}</p>
        </footer>
      </main>
    </div>
  );
}
