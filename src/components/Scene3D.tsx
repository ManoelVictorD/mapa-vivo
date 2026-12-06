// Cena 3D logística estilo WareTrack: armazéns, caminhões, docas e
// empilhadeiras como objetos clicáveis; cada clique abre o status.
// React Three Fiber — sem Unity, tudo no navegador.
import { OrbitControls } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { WAREHOUSES, warehouseById } from '../lib/data';
import type { SimState } from '../lib/types';

export type SelectedObject =
  | { kind: 'warehouse'; id: string }
  | { kind: 'truck'; id: string }
  | { kind: 'forklift'; id: string }
  | { kind: 'region'; id: string }
  | null;

const STATUS_COLOR: Record<string, string> = {
  parado: '#5b7a99',
  carregando: '#FFB020',
  em_rota: '#00D4B8',
  descarregando: '#FFB020',
  retornando: '#5b7a99',
};

function WarehouseMesh({
  id,
  stock,
  capacity,
  onSelect,
  selected,
}: {
  id: string;
  stock: number;
  capacity: number;
  onSelect: (s: SelectedObject) => void;
  selected: boolean;
}) {
  const w = warehouseById(id);
  const fill = stock / capacity;
  const height = 2 + fill * 3;
  return (
    <group position={[w.x, 0, w.z]}>
      {/* Prédio do armazém — a altura codifica o estoque (3D com significado). */}
      <mesh
        position={[0, height / 2, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onSelect({ kind: 'warehouse', id });
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
      >
        <boxGeometry args={[7, height, 5]} />
        <meshStandardMaterial color={selected ? '#00D4B8' : '#5a9bd4'} emissive={selected ? '#00D4B8' : '#000000'} emissiveIntensity={selected ? 0.35 : 0} />
      </mesh>
      {/* Telhado / docas */}
      <mesh position={[0, height + 0.15, 0]}>
        <boxGeometry args={[7.4, 0.3, 5.4]} />
        <meshStandardMaterial color="#8fb8dd" />
      </mesh>
      {Array.from({ length: w.docks }, (_, d) => (
        <mesh key={d} position={[-3 + d * 2, 0.25, 3.1]}>
          <boxGeometry args={[1.6, 0.5, 1]} />
          <meshStandardMaterial color="#FFB020" />
        </mesh>
      ))}
      {/* Pátio */}
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[12, 11]} />
        <meshStandardMaterial color="#33597f" />
      </mesh>
    </group>
  );
}

function TruckMesh({
  x,
  z,
  status,
  plate,
  onSelect,
  selected,
}: {
  x: number;
  z: number;
  status: string;
  plate: string;
  onSelect: (s: SelectedObject) => void;
  selected: boolean;
}) {
  const color = STATUS_COLOR[status] ?? '#5b7a99';
  return (
    <group
      position={[x, 0.6, z]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect({ kind: 'truck', id: plate });
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Baú */}
      <mesh position={[0, 0.5, 0.4]}>
        <boxGeometry args={[1.6, 1.4, 2.6]} />
        <meshStandardMaterial color={color} emissive={selected ? color : '#000000'} emissiveIntensity={selected ? 0.4 : 0} />
      </mesh>
      {/* Cabine */}
      <mesh position={[0, 0.35, -1.6]}>
        <boxGeometry args={[1.5, 1, 1]} />
        <meshStandardMaterial color="#e8f1f8" />
      </mesh>
      {/* Rodas */}
      {[-0.8, 0.8].map((wx) =>
        [-1.2, 0.6, 1.4].map((wz) => (
          <mesh key={`${wx}-${wz}`} position={[wx, -0.35, wz]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.32, 0.32, 0.2, 12]} />
            <meshStandardMaterial color="#0a0f16" />
          </mesh>
        )),
      )}
    </group>
  );
}

function ForkliftMesh({
  x,
  z,
  state,
  id,
  onSelect,
}: {
  x: number;
  z: number;
  state: string;
  id: string;
  onSelect: (s: SelectedObject) => void;
}) {
  return (
    <group
      position={[x, 0.4, z]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect({ kind: 'forklift', id });
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      <mesh position={[0, 0.3, 0]}>
        <boxGeometry args={[0.9, 0.7, 1.2]} />
        <meshStandardMaterial color={state === 'carregando' ? '#FFB020' : '#7dd8c8'} />
      </mesh>
      <mesh position={[0, 0.9, 0.2]}>
        <boxGeometry args={[0.8, 0.8, 0.9]} />
        <meshStandardMaterial color="#4a7ba6" />
      </mesh>
    </group>
  );
}

export default function Scene3D({
  sim,
  selected,
  onSelect,
}: {
  sim: SimState;
  selected: SelectedObject;
  onSelect: (s: SelectedObject) => void;
}) {
  return (
    <Canvas
      camera={{ position: [34, 32, 34], fov: 50 }}
      aria-label="Cena 3D da operação logística: armazéns, caminhões, docas e empilhadeiras clicáveis"
      role="img"
    >
      {/* Contraste agressivo (2026-12-06): o clareamento anterior foi insuficiente — a cena continuava ilegível no site ao vivo. Cores 2–3× mais claras + luzes fortes; o fundo #0A1628 foi mantido para preservar a identidade escura. */}
      <ambientLight intensity={2.0} />
      <hemisphereLight args={['#cfe4ff', '#3a5a78', 1.0]} />
      <directionalLight position={[20, 30, 10]} intensity={2.5} />
      {/* Luz de preenchimento do lado oposto — as faces voltadas para a câmera não podem ficar na sombra. */}
      <directionalLight position={[-25, 20, -15]} intensity={1.0} />
      <color attach="background" args={['#0A1628']} />
      {/* Chão da operação */}
      <mesh position={[0, -0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[90, 90]} />
        <meshStandardMaterial color="#2c4f74" />
      </mesh>
      {/* Vias entre os CDs — azul-acinzentado claro para contrastar com o piso (#2c4f74); a via antiga (#2a5278) era praticamente indistinguível do piso no site ao vivo. */}
      <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[70, 2]} />
        <meshStandardMaterial color="#7ba7c9" />
      </mesh>
      {WAREHOUSES.map((w) => (
        <WarehouseMesh
          key={w.id}
          id={w.id}
          stock={sim.warehouses[w.id].stock}
          capacity={w.capacity}
          onSelect={onSelect}
          selected={selected?.kind === 'warehouse' && selected.id === w.id}
        />
      ))}
      {sim.trucks.map((t) => (
        <TruckMesh
          key={t.id}
          x={t.x}
          z={t.z}
          status={t.status}
          plate={t.plate}
          onSelect={onSelect}
          selected={selected?.kind === 'truck' && selected.id === t.id}
        />
      ))}
      {sim.forklifts.map((f) => (
        <ForkliftMesh
          key={f.id}
          x={f.x}
          z={f.z}
          state={f.state}
          id={f.id}
          onSelect={onSelect}
        />
      ))}
      {/* Marcadores de destino das entregas em rota */}
      {sim.deliveries
        .filter((d) => d.status === 'em_rota' || d.status === 'atrasada')
        .slice(0, 24)
        .map((d) => (
          <mesh key={d.id} position={[d.destX, 0.8, d.destZ]}>
            <coneGeometry args={[0.7, 1.6, 8]} />
            <meshStandardMaterial color={d.status === 'atrasada' ? '#ff5c5c' : '#00D4B8'} />
          </mesh>
        ))}
      <OrbitControls enableDamping makeDefault />
    </Canvas>
  );
}
