// Mapa vivo: deck.gl (TileLayer de base + ArcLayer + HexagonLayer).
// Base CARTO dark-matter via tiles públicos (sem chave, sem MapLibre).
// Cada entrega é um arco animado origem -> destino; a densidade vira
// hexágonos 3D cuja altura é o volume.
import { useMemo, useState } from 'react';
import DeckGL from 'deck.gl';
import { ArcLayer, BitmapLayer, HexagonLayer } from 'deck.gl';
import type { PickingInfo } from '@deck.gl/core';
import { TileLayer } from '@deck.gl/geo-layers';
import type { TileLayerProps } from '@deck.gl/geo-layers';
import { WAREHOUSES, warehouseById } from '../lib/data';
import { aggregateHexbin } from '../lib/hexbin';
import type { Delivery, HexCell } from '../lib/types';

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

export default function MapView({
  deliveries,
  timeMin,
}: {
  deliveries: Delivery[];
  timeMin: number;
}) {
  const [hover, setHover] = useState<string | null>(null);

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
      data: 'https://basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png',
      minZoom: 0,
      maxZoom: 19,
      tileSize: 256,
      renderSubLayers: (props: RenderSubLayersProps) => {
        const { boundingBox } = props.tile;
        return new BitmapLayer({
          ...props,
          data: undefined,
          image: props.data,
          bounds: [boundingBox[0][0], boundingBox[0][1], boundingBox[1][0], boundingBox[1][1]],
        });
      },
    }),
    new HexagonLayer({
      id: 'hexbin',
      data: cells,
      getPosition: (c) => [c.lng, c.lat],
      getElevationWeight: (c) => c.volume,
      getColorWeight: (c) => c.delayed,
      elevationScale: 60,
      radius: 2200,
      extruded: true,
      coverage: 0.9,
      upperPercentile: 100,
      colorRange: [
        [0, 212, 184],
        [0, 160, 140],
        [255, 176, 32],
        [255, 120, 40],
        [255, 92, 92],
        [200, 40, 40],
      ],
      pickable: true,
      onHover: (info: PickingInfo<HexCell>): boolean => {
        if (info.object) {
          setHover(
            `${info.object.count} entregas · ${info.object.volume} unidades · ${info.object.delayed} atrasadas`,
          );
        } else setHover(null);
        return true;
      },
    }),
    new ArcLayer({
      id: 'arcs',
      data: arcs,
      getSourcePosition: (d) => d.source,
      getTargetPosition: (d) => d.target,
      getSourceColor: [0, 212, 184],
      getTargetColor: (d) => (d.delayed ? [255, 92, 92] : [255, 176, 32]),
      getWidth: (d) => Math.min(6, 1 + d.load / 30),
      getHeight: 0.4,
      pickable: true,
      onHover: (info: PickingInfo<ArcDatum>): boolean => {
        if (info.object) setHover(`Entrega ${info.object.id} · ${info.object.load} unidades`);
        else setHover(null);
        return true;
      },
    }),
  ];

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <DeckGL
        initialViewState={{ longitude: -43.95, latitude: -19.9, zoom: 10.5, pitch: 50, bearing: 0 }}
        controller
        layers={layers}
        getTooltip={(info: PickingInfo) => {
          const obj = info.object as { id?: unknown } | null | undefined;
          return obj && typeof obj.id === 'string' ? `Entrega ${obj.id}` : null;
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: 12,
          bottom: 12,
          background: 'rgba(10,22,40,0.9)',
          border: '1px solid #00D4B8',
          borderRadius: 8,
          padding: '8px 12px',
          fontSize: 13,
          color: '#e8f1f8',
          pointerEvents: 'none',
        }}
        aria-live="polite"
      >
        {hover ?? `${arcs.length} arcos ativos · ${cells.length} células de densidade`}
      </div>
      <div
        style={{
          position: 'absolute',
          right: 12,
          top: 12,
          background: 'rgba(10,22,40,0.9)',
          border: '1px solid #1e3a56',
          borderRadius: 8,
          padding: '8px 12px',
          fontSize: 12,
          color: '#9fb3c8',
        }}
      >
        {WAREHOUSES.map((w) => (
          <div key={w.id}>◆ {w.shortName}</div>
        ))}
        <div style={{ marginTop: 4 }}>— arco teal: no prazo · arco vermelho: atrasado</div>
      </div>
    </div>
  );
}
