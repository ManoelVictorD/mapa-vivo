// Mapa vivo no padrão WareTrack: basemap claro Esri Light Gray Canvas
// (sem chave, verificado com HTTP 200 em 2026-12-06), hexbins e arcos na
// rampa azul → âmbar → vermelho, overlays de vidro fosco.
// Ordem dos placeholders Esri: {z}/{y}/{x} (y antes de x).
// Cada entrega é um arco origem -> destino; a densidade vira hexágonos 3D
// cuja altura é o volume.
import { useMemo, useState } from 'react';
import DeckGL from 'deck.gl';
import { ArcLayer, BitmapLayer, HexagonLayer } from 'deck.gl';
import type { PickingInfo } from '@deck.gl/core';
import { TileLayer } from '@deck.gl/geo-layers';
import type { TileLayerProps } from '@deck.gl/geo-layers';
import { MAP_COLORS } from '../lib/theme';
import { warehouseById } from '../lib/data';
import { aggregateHexbin, HEXBIN_ELEVATION_SCALE } from '../lib/hexbin';
import type { Delivery } from '../lib/types';
import type { CameraCmd } from './Scene3D';
import {
  classificaGpuTier,
  movimentoReduzido,
  perfilQualidadeAdaptativa,
  sondaSinaisGpu,
} from '../lib/gpu-quality';

/** Dado de um arco (uma entrega) no ArcLayer. */
interface ArcDatum {
  id: string;
  source: [number, number];
  target: [number, number];
  delayed: boolean;
  load: number;
}

/** Props que o TileLayer entrega ao renderSubLayers. */
type RenderSubLayersProps = Parameters<
  NonNullable<TileLayerProps<string>['renderSubLayers']>
>[0];

const HOME_VIEW = { longitude: -43.95, latitude: -19.9, zoom: 10, pitch: 45, bearing: 0 };

export default function MapView({
  deliveries,
  timeMin,
  cameraCmd = null,
}: {
  deliveries: Delivery[];
  timeMin: number;
  cameraCmd?: CameraCmd;
}) {
  // Tier de GPU medido (A169) tambem no mapa deck.gl (WebGL).
  const [tier] = useState(() => classificaGpuTier(sondaSinaisGpu()));
  const perfil = perfilQualidadeAdaptativa(tier);
  const [viewState, setViewState] = useState(() =>
    movimentoReduzido() ? { ...HOME_VIEW, pitch: 0 } : HOME_VIEW,
  );
  const [prevCmdNonce, setPrevCmdNonce] = useState<number | null>(null);

  // Controles do mapa (zoom/rotação/home) aplicados ao viewState do deck.gl.
  // Padrão React para "ajustar estado quando uma prop muda": setState durante
  // a renderização (re-render imediato, sem commit) — não num efeito.
  if (cameraCmd && cameraCmd.nonce !== prevCmdNonce) {
    setPrevCmdNonce(cameraCmd.nonce);
    setViewState((v) => {
      if (cameraCmd.cmd === 'zoomIn') return { ...v, zoom: Math.min(v.zoom + 1, 16) };
      if (cameraCmd.cmd === 'zoomOut') return { ...v, zoom: Math.max(v.zoom - 1, 7) };
      if (cameraCmd.cmd === 'rotateLeft') return { ...v, bearing: v.bearing - 30 };
      if (cameraCmd.cmd === 'rotateRight') return { ...v, bearing: v.bearing + 30 };
      return HOME_VIEW;
    });
  }

  // Renderiza um tile de imagem (base ou rótulos) no retângulo do tile.
  // Compartilhado pelos dois TileLayers (Esri Base + Esri Reference).
  const renderTileSubLayers = (props: RenderSubLayersProps) => {
    const { boundingBox } = props.tile;
    return new BitmapLayer({
      ...props,
      data: undefined,
      image: props.data,
      bounds: [boundingBox[0][0], boundingBox[0][1], boundingBox[1][0], boundingBox[1][1]],
    });
  };

  const arcs = useMemo(
    (): ArcDatum[] =>
      deliveries
        .filter((d) => d.departPlanned <= timeMin)
        .map((d) => {
          const origin = warehouseById(d.originId);
          return {
            id: d.id,
            source: [origin.lng, origin.lat] as [number, number],
            target: [d.destLng, d.destLat] as [number, number],
            delayed: d.status === 'atrasada',
            load: d.loadUnits,
          };
        }),
    [deliveries, timeMin],
  );

  const cells = useMemo(
    () => aggregateHexbin(deliveries, timeMin),
    [deliveries, timeMin],
  );

  const layers = [
    new TileLayer({
      id: 'base',
      // Esri Light Gray Canvas — gratuito, sem chave. Ordem Esri: {z}/{y}/{x}.
      data: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}',
      minZoom: 0,
      maxZoom: 19,
      tileSize: 256,
      renderSubLayers: renderTileSubLayers,
    }),
    new TileLayer({
      id: 'labels',
      // Rótulos do Esri Light Gray Canvas (PNG com transparência, sobre a base).
      data: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
      minZoom: 0,
      maxZoom: 19,
      tileSize: 256,
      renderSubLayers: renderTileSubLayers,
    }),
    new HexagonLayer({
      id: 'hexbin',
      data: cells,
      getPosition: (c) => [c.lng, c.lat],
      getElevationWeight: (c) => c.volume,
      getColorWeight: (c) => c.delayed,
      elevationScale: HEXBIN_ELEVATION_SCALE,
      radius: 2200,
      extruded: true,
      coverage: 0.9,
      upperPercentile: 100,
      colorRange: MAP_COLORS.hexRange,
      pickable: true,
      onHover: (): boolean => true,
    }),
    new ArcLayer({
      id: 'arcs',
      data: arcs,
      getSourcePosition: (d) => d.source,
      getTargetPosition: (d) => d.target,
      getSourceColor: MAP_COLORS.arcSource,
      getTargetColor: (d) => (d.delayed ? MAP_COLORS.arcTargetLate : MAP_COLORS.arcTargetOnTime),
      getWidth: (d) => Math.min(6, 1 + d.load / 30),
      getHeight: 0.4,
      pickable: true,
      onHover: (): boolean => true,
    }),
  ];

  // Câmera 100% controlada (viewState + onViewStateChange; o valor inicial
  // vem do useState(HOME_VIEW)). NÃO passar `initialViewState` junto: o
  // deck.gl avisa no console ("View state tracking is disabled") quando
  // os dois são fornecidos — e o A39 exige console silencioso.
  if (tier === 'sem-webgl') {
    return (
      <div className="cena-carregando" role="status" data-fallback-sem-webgl="true" data-gpu-tier={tier}>
        <p>
          O mapa precisa de WebGL, indisponível neste navegador. As mesmas entregas
          estão no botão Dados e nos KPIs: {deliveries.length} entregas no dia,{' '}
          {deliveries.filter((d) => d.status === 'atrasada').length} atrasadas.
        </p>
      </div>
    );
  }

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }} data-gpu-tier={tier}>
      <DeckGL
        useDevicePixels={perfil.pixelRatioMax}
        viewState={viewState}
        onViewStateChange={(e) => setViewState(e.viewState as typeof HOME_VIEW)}
        controller
        layers={layers}
        getTooltip={(info: PickingInfo) => {
          const obj = info.object as { id?: unknown } | null | undefined;
          return obj && typeof obj.id === 'string' ? `Entrega ${obj.id}` : null;
        }}
      />
      {/* Legenda e contagem de arcos/células vivem no painel de detalhes do
          HUD (App) — aqui ficam só o mapa e a atribuição do basemap. */}
      <div
        style={{
          position: 'absolute',
          right: 12,
          bottom: 12,
          fontSize: 10,
          color: '#565f73',
          pointerEvents: 'none',
        }}
      >
        Mapa base © Esri · HERE · Garmin · FAO · NOAA · USGS
      </div>
    </div>
  );
}
