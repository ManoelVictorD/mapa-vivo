// Cena 3D logística no padrão WareTrack: pátio claro "clay" pastel,
// armazéns de paredes brancas e telhado azul, caminhões azuis/brancos,
// empilhadeiras amarelas, vias periwinkle, sombras suaves.
// React Three Fiber — sem Unity, tudo no navegador.
//
// Referência de design (sem código copiado): WareTrack, projeto privado de
// Enricho Alkalas (portfólio) — câmera FOV 28, NeutralToneMapping 1.2,
// hemi 1.3 + sol 2.6 + fill 0.3, materiais matte roughness 0.78.
// A altura do armazém continua codificando o estoque (recurso do mapa-vivo).
import { useEffect, useMemo, useRef, useState } from 'react';
import { OrbitControls } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { CLAY } from '../lib/theme';
import { WAREHOUSES, warehouseById } from '../lib/data';
import type { SimState } from '../lib/types';
import {
  MonitorQualidadeAdaptativa,
  classificaGpuTier,
  movimentoReduzido,
  perfilQualidadeAdaptativa,
  sondaSinaisGpu,
  type GpuTier,
} from '../lib/gpu-quality';

export type SelectedObject =
  | { kind: 'warehouse'; id: string }
  | { kind: 'truck'; id: string }
  | { kind: 'forklift'; id: string }
  | { kind: 'region'; id: string }
  | null;

export type CameraCmd =
  | { cmd: 'zoomIn' | 'zoomOut' | 'rotateLeft' | 'rotateRight' | 'home'; nonce: number }
  | null;

const CAMERA_HOME: [number, number, number] = [44, 32, 44];

type ControlsLike = { target: THREE.Vector3; update: () => void };

/** Aplica os comandos dos controles do mapa (zoom/rotação/home) à câmera. */
function CameraRig({ cmd }: { cmd: CameraCmd }) {
  const camera = useThree((s) => s.camera);
  const controls = useThree((s) => s.controls) as unknown as ControlsLike | null;
  useEffect(() => {
    if (!cmd || !controls) return;
    const target = controls.target;
    const offset = camera.position.clone().sub(target);
    if (cmd.cmd === 'zoomIn') offset.multiplyScalar(0.75);
    else if (cmd.cmd === 'zoomOut') offset.multiplyScalar(1.33);
    else if (cmd.cmd === 'rotateLeft' || cmd.cmd === 'rotateRight') {
      const angle = cmd.cmd === 'rotateLeft' ? Math.PI / 6 : -Math.PI / 6;
      offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), angle);
    } else {
      camera.position.set(...CAMERA_HOME);
      target.set(0, 0, 0);
      camera.lookAt(target);
      controls.update();
      return;
    }
    // Mantém a câmera dentro dos limites do WareTrack (18–1400 m).
    const len = THREE.MathUtils.clamp(offset.length(), 18, 220);
    offset.setLength(len);
    camera.position.copy(target).add(offset);
    camera.lookAt(target);
    controls.update();
  }, [cmd, camera, controls]);
  return null;
}

/** Disco de brilho sob o objeto selecionado (padrão WareTrack). */
function SelectionGlow({ x, z }: { x: number; z: number }) {
  return (
    <mesh position={[x, 0.06, z]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[3.2, 32]} />
      <meshBasicMaterial color={CLAY.selectGlow} transparent opacity={0.35} depthWrite={false} />
    </mesh>
  );
}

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
  const wallColor = selected ? CLAY.blueLight : CLAY.wall;
  return (
    <group position={[w.x, 0, w.z]}>
      {/* Prédio — paredes brancas, altura = estoque. */}
      <mesh
        position={[0, height / 2, 0]}
        castShadow
        receiveShadow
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
        <meshStandardMaterial
          color={wallColor}
          roughness={0.78}
          metalness={0}
          emissive={selected ? CLAY.blue : '#000000'}
          emissiveIntensity={selected ? 0.25 : 0}
        />
      </mesh>
      {/* Telhado azul + cumeeira (estilo DC do WareTrack). */}
      <mesh position={[0, height + 0.17, 0]} castShadow>
        <boxGeometry args={[7.4, 0.35, 5.4]} />
        <meshStandardMaterial color={CLAY.blue} roughness={0.6} metalness={0} />
      </mesh>
      <mesh position={[0, height + 0.45, 0]} castShadow>
        <boxGeometry args={[7.6, 0.25, 0.8]} />
        <meshStandardMaterial color={CLAY.blueDark} roughness={0.6} metalness={0} />
      </mesh>
      {/* Docas: moldura azul + porta de enrolar, com baias amarelas no chão. */}
      {Array.from({ length: w.docks }, (_, d) => {
        const dx = -2.7 + d * 1.8;
        return (
          <group key={d} position={[dx, 0, 2.55]}>
            <mesh position={[0, 1.1, 0]} castShadow>
              <boxGeometry args={[1.6, 2.2, 0.15]} />
              <meshStandardMaterial color={CLAY.doorFrame} roughness={0.7} metalness={0} />
            </mesh>
            <mesh position={[0, 1.0, 0.1]}>
              <boxGeometry args={[1.3, 1.9, 0.08]} />
              <meshStandardMaterial color={CLAY.doorRoll} roughness={0.85} metalness={0} />
            </mesh>
            {/* Contorno amarelo da baia no pátio, em frente à doca. */}
            <mesh position={[0, 0.04, 2.6]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[2.2, 0.18]} />
              <meshBasicMaterial color={CLAY.yellowLine} />
            </mesh>
            <mesh position={[0, 0.04, 5.4]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[2.2, 0.18]} />
              <meshBasicMaterial color={CLAY.yellowLine} />
            </mesh>
            <mesh position={[-1.1, 0.04, 4]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.18, 2.8]} />
              <meshBasicMaterial color={CLAY.yellowLine} />
            </mesh>
            <mesh position={[1.1, 0.04, 4]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.18, 2.8]} />
              <meshBasicMaterial color={CLAY.yellowLine} />
            </mesh>
          </group>
        );
      })}
      {/* Pátio próprio do armazém. */}
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[12, 11]} />
        <meshStandardMaterial color={CLAY.lot} roughness={0.92} metalness={0} />
      </mesh>
    </group>
  );
}

function TruckMesh({
  x,
  z,
  heading,
  plate,
  onSelect,
  selected,
}: {
  x: number;
  z: number;
  heading: number;
  plate: string;
  onSelect: (s: SelectedObject) => void;
  selected: boolean;
}) {
  return (
    <group
      position={[x, 0, z]}
      rotation={[0, heading, 0]}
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
      {/* Baú branco (o caminhão olha para +Z, como no WareTrack). */}
      <mesh position={[0, 1.05, -0.6]} castShadow>
        <boxGeometry args={[1.6, 1.9, 2.8]} />
        <meshStandardMaterial
          color={CLAY.white}
          roughness={0.7}
          metalness={0}
          emissive={selected ? CLAY.blue : '#000000'}
          emissiveIntensity={selected ? 0.3 : 0}
        />
      </mesh>
      {/* Cabine azul VivaLog + para-brisa escuro. */}
      <mesh position={[0, 0.85, 1.45]} castShadow>
        <boxGeometry args={[1.55, 1.3, 1.1]} />
        <meshStandardMaterial color={CLAY.blue} roughness={0.6} metalness={0} />
      </mesh>
      <mesh position={[0, 1.05, 2.0]}>
        <boxGeometry args={[1.4, 0.55, 0.06]} />
        <meshStandardMaterial color={CLAY.glassDark} roughness={0.4} metalness={0} />
      </mesh>
      {/* Rodas: 3 eixos, pneu escuro + cubo claro. */}
      {[-0.82, 0.82].map((wx) =>
        [1.7, -0.9, -1.7].map((wz) => (
          <mesh key={`${wx}-${wz}`} position={[wx, 0.45, wz]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.45, 0.45, 0.3, 16]} />
            <meshStandardMaterial color={CLAY.tire} roughness={0.9} metalness={0} />
          </mesh>
        )),
      )}
    </group>
  );
}

function ForkliftMesh({
  x,
  z,
  heading,
  state,
  id,
  onSelect,
}: {
  x: number;
  z: number;
  heading: number;
  state: string;
  id: string;
  onSelect: (s: SelectedObject) => void;
}) {
  return (
    <group
      position={[x, 0, z]}
      rotation={[0, heading, 0]}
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
      {/* Corpo amarelo + chassi azul (WareTrack). */}
      <mesh position={[0, 0.55, -0.2]} castShadow>
        <boxGeometry args={[0.95, 0.7, 1.3]} />
        <meshStandardMaterial color={CLAY.forkYellow} roughness={0.65} metalness={0} />
      </mesh>
      <mesh position={[0, 0.25, -0.2]}>
        <boxGeometry args={[0.9, 0.35, 1.25]} />
        <meshStandardMaterial color={CLAY.forkBlue} roughness={0.7} metalness={0} />
      </mesh>
      {/* Guarda-corpo + mastro preto + garfos. */}
      <mesh position={[0, 1.15, -0.35]}>
        <boxGeometry args={[0.85, 0.85, 0.7]} />
        <meshStandardMaterial color={CLAY.black} roughness={0.8} metalness={0} />
      </mesh>
      <mesh position={[-0.32, 0.95, 0.75]}>
        <boxGeometry args={[0.1, 1.6, 0.1]} />
        <meshStandardMaterial color={CLAY.black} roughness={0.8} metalness={0} />
      </mesh>
      <mesh position={[0.32, 0.95, 0.75]}>
        <boxGeometry args={[0.1, 1.6, 0.1]} />
        <meshStandardMaterial color={CLAY.black} roughness={0.8} metalness={0} />
      </mesh>
      <mesh position={[-0.32, 0.12, 1.35]}>
        <boxGeometry args={[0.12, 0.08, 1.1]} />
        <meshStandardMaterial color={CLAY.black} roughness={0.8} metalness={0} />
      </mesh>
      <mesh position={[0.32, 0.12, 1.35]}>
        <boxGeometry args={[0.12, 0.08, 1.1]} />
        <meshStandardMaterial color={CLAY.black} roughness={0.8} metalness={0} />
      </mesh>
      {/* Rodas. */}
      {[-0.48, 0.48].map((wx) =>
        [0.35, -0.75].map((wz) => (
          <mesh key={`${wx}-${wz}`} position={[wx, 0.32, wz]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.32, 0.32, 0.22, 12]} />
            <meshStandardMaterial color={CLAY.tire} roughness={0.9} metalness={0} />
          </mesh>
        )),
      )}
      {/* Pino de estado: amarelo = carregando, cinza = ociosa/movendo. */}
      <mesh position={[0, 1.75, -0.2]}>
        <sphereGeometry args={[0.12, 12, 12]} />
        <meshBasicMaterial color={state === 'carregando' ? CLAY.forkYellow : CLAY.hub} />
      </mesh>
    </group>
  );
}

/** Pallets de papelão e um container, como adereços do pátio. */
function YardProps() {
  const pallets: Array<[number, number, number]> = [
    [-8, -6, 0.3], [-7.2, -6, -0.2], [12, 10, 0.1], [12.8, 10.4, 0.5],
    [-22, 2, 0.9], [4, -12, 0.2],
  ];
  return (
    <group>
      {pallets.map(([x, z, r], i) => (
        <group key={i} position={[x, 0, z]} rotation={[0, r, 0]}>
          <mesh position={[0, 0.08, 0]} castShadow>
            <boxGeometry args={[1.2, 0.15, 1]} />
            <meshStandardMaterial color={CLAY.wood} roughness={0.85} metalness={0} />
          </mesh>
          <mesh position={[0, 0.5, 0]} castShadow>
            <boxGeometry args={[1.1, 0.7, 0.9]} />
            <meshStandardMaterial color={CLAY.cardboard} roughness={0.85} metalness={0} />
          </mesh>
          <mesh position={[0, 1.0, 0]} castShadow>
            <boxGeometry args={[1.0, 0.4, 0.85]} />
            <meshStandardMaterial color={CLAY.cardboardLight} roughness={0.85} metalness={0} />
          </mesh>
        </group>
      ))}
      {/* Container teal. */}
      <mesh position={[16, 1.3, -10]} rotation={[0, 0.4, 0]} castShadow>
        <boxGeometry args={[4.4, 2.6, 2.4]} />
        <meshStandardMaterial color={CLAY.container} roughness={0.7} metalness={0} />
      </mesh>
      {/* Árvores menta nas bordas do pátio. */}
      {[
        [-28, -14], [-28, 14], [26, -14], [26, 16], [-14, 24], [20, 24],
      ].map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, 1.3, 0]} castShadow>
            <cylinderGeometry args={[0.12, 0.18, 2.6, 8]} />
            <meshStandardMaterial color={CLAY.trunk} roughness={0.9} metalness={0} />
          </mesh>
          <mesh position={[0, 3.4, 0]} castShadow>
            <sphereGeometry args={[1.5, 12, 10]} />
            <meshStandardMaterial color={CLAY.tree} roughness={0.85} metalness={0} />
          </mesh>
          <mesh position={[0.9, 2.9, 0.4]} castShadow>
            <sphereGeometry args={[0.9, 10, 8]} />
            <meshStandardMaterial color={CLAY.treeDark} roughness={0.85} metalness={0} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Pin de destino da entrega (azul = no prazo, vermelho = atrasada). */
function DestinationPin({ x, z, late }: { x: number; z: number; late: boolean }) {
  const color = late ? '#ef3b45' : CLAY.select;
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 1.5, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.55, 1.4, 12]} />
        <meshStandardMaterial color={color} roughness={0.6} metalness={0} />
      </mesh>
      <mesh position={[0, 2.4, 0]}>
        <sphereGeometry args={[0.5, 16, 16]} />
        <meshStandardMaterial color={color} roughness={0.6} metalness={0} />
      </mesh>
      <mesh position={[0, 2.4, 0]}>
        <sphereGeometry args={[0.22, 12, 12]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
    </group>
  );
}

/** Benchmark de frame time dentro do Canvas (A169). */
function MonitorFrame({ tier, aoTrocar }: { tier: GpuTier; aoTrocar: (tier: GpuTier) => void }) {
  const monitorRef = useRef<MonitorQualidadeAdaptativa | null>(null);
  if (monitorRef.current === null) {
    monitorRef.current = new MonitorQualidadeAdaptativa(tier, aoTrocar);
  }
  useFrame((_, delta) => {
    monitorRef.current?.registrarFrame(delta * 1000);
  });
  return null;
}

export default function Scene3D({
  sim,
  selected,
  onSelect,
  cameraCmd = null,
}: {
  sim: SimState;
  selected: SelectedObject;
  onSelect: (s: SelectedObject) => void;
  cameraCmd?: CameraCmd;
}) {
  // Tier de GPU medido (A169): define dpr, antialias e sombra; sem
  // WebGL, fallback visivel com os mesmos dados da operacao.
  const [tier, setTier] = useState<GpuTier>(() => classificaGpuTier(sondaSinaisGpu()));
  const [contextoPerdido, setContextoPerdido] = useState(false);
  const perfil = useMemo(() => perfilQualidadeAdaptativa(tier), [tier]);
  const reduzido = useMemo(() => movimentoReduzido(), []);
  // Direção do caminhão: origem → destino (em rota) ou o inverso (retornando).
  const truckHeading = (t: SimState['trucks'][number]): number => {
    const d = t.deliveryId ? sim.deliveries.find((x) => x.id === t.deliveryId) : undefined;
    if (!d) return 0;
    const origin = warehouseById(d.originId);
    if (t.status === 'em_rota') return Math.atan2(d.destX - origin.x, d.destZ - origin.z);
    if (t.status === 'retornando') return Math.atan2(origin.x - d.destX, origin.z - d.destZ);
    return 0;
  };
  const forkliftHeading = (f: SimState['forklifts'][number]): number => {
    if (f.state === 'movendo') return Math.atan2(f.targetX - f.x, f.targetZ - f.z);
    return 0;
  };
  const selectedPos = (() => {
    if (!selected) return null;
    if (selected.kind === 'warehouse') {
      const w = warehouseById(selected.id);
      return { x: w.x, z: w.z };
    }
    if (selected.kind === 'truck') {
      const t = sim.trucks.find((x) => x.id === selected.id);
      return t ? { x: t.x, z: t.z } : null;
    }
    if (selected.kind === 'forklift') {
      const f = sim.forklifts.find((x) => x.id === selected.id);
      return f ? { x: f.x, z: f.z } : null;
    }
    return null;
  })();

  if (tier === 'sem-webgl' || contextoPerdido) {
    return (
      <div className="cena-carregando" role="status" data-fallback-sem-webgl="true" data-gpu-tier={tier}>
        <p>
          A cena 3D precisa de WebGL, indisponível neste navegador. A operação continua
          nos KPIs e no botão Dados, com as mesmas entregas: {sim.deliveries.length}{' '}
          entregas, {sim.trucks.length} caminhões e {WAREHOUSES.length} armazéns.
        </p>
        <ul>
          {WAREHOUSES.map((w) => (
            <li key={w.id}>
              {w.name}: estoque de {sim.warehouses[w.id].stock} de {w.capacity}
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <Canvas
      camera={{ position: CAMERA_HOME, fov: 28 }}
      shadows={perfil.sombras ? 'percentage' : false}
      dpr={[1, perfil.pixelRatioMax]}
      gl={{ antialias: perfil.antialias, toneMapping: THREE.NeutralToneMapping }}
      onCreated={({ gl }) => {
        gl.toneMappingExposure = 1.2;
        gl.domElement.addEventListener('webglcontextlost', () => setContextoPerdido(true));
      }}
      data-gpu-tier={tier}
      aria-label="Cena 3D da operação logística: armazéns, caminhões, docas e empilhadeiras clicáveis"
      role="img"
    >
      {/* Luz do WareTrack: hemi 1.3 + sol branco 2.6 do sudoeste + fill 0.3. */}
      <hemisphereLight args={[CLAY.sky, '#e6ebf7', 1.3]} />
      <directionalLight
        position={[-25, 50, 30]}
        intensity={2.6}
        castShadow
        shadow-mapSize={[perfil.mapaSombra, perfil.mapaSombra]}
        shadow-camera-left={-55}
        shadow-camera-right={55}
        shadow-camera-top={55}
        shadow-camera-bottom={-55}
        shadow-camera-near={10}
        shadow-camera-far={200}
        shadow-bias={-0.0004}
        shadow-normalBias={0.04}
        shadow-radius={5}
        shadow-intensity={0.6}
      />
      <directionalLight position={[36, 32, -24]} intensity={0.3} color="#e6ecff" />
      <color attach="background" args={[CLAY.sky]} />
      <fog attach="fog" args={[CLAY.sky, 100, 260]} />
      {/* Chão base + pátio central + anel viário periwinkle. */}
      <mesh position={[0, -0.05, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[170, 170]} />
        <meshStandardMaterial color={CLAY.ground} roughness={0.95} metalness={0} />
      </mesh>
      <mesh position={[-4, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[64, 56]} />
        <meshStandardMaterial color={CLAY.lot} roughness={0.92} metalness={0} />
      </mesh>
      {/* Anel viário: 4 faixas periwinkle com tracejado branco no centro. */}
      {[
        { pos: [-4, 0, -32] as const, size: [76, 4] as const, horiz: true },
        { pos: [-4, 0, 32] as const, size: [76, 4] as const, horiz: true },
        { pos: [-40, 0, 0] as const, size: [4, 60] as const, horiz: false },
        { pos: [32, 0, 0] as const, size: [4, 60] as const, horiz: false },
      ].map((r, i) => (
        <group key={i}>
          <mesh position={[r.pos[0], 0.01, r.pos[2]]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={r.size} />
            <meshStandardMaterial color={CLAY.road} roughness={0.92} metalness={0} />
          </mesh>
          {Array.from({ length: 7 }, (_, k) => {
            const along = -30 + k * 10;
            const [dx, dz] = r.horiz ? [along - 4, r.pos[2]] : [r.pos[0], along];
            return (
              <mesh key={k} position={[dx, 0.03, dz]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={r.horiz ? [3.2, 0.16] : [0.16, 3.2]} />
                <meshBasicMaterial color={CLAY.roadLine} />
              </mesh>
            );
          })}
        </group>
      ))}
      {/* Faixas de grama menta nos cantos. */}
      {[
        [-34, -24, 10, 8], [26, -24, 10, 8], [-34, 24, 10, 8], [26, 24, 10, 8],
      ].map(([x, z, w, d], i) => (
        <mesh key={i} position={[x, 0.015, z]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[w, d]} />
          <meshStandardMaterial color={CLAY.grass} roughness={0.92} metalness={0} />
        </mesh>
      ))}
      <YardProps />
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
          heading={truckHeading(t)}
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
          heading={forkliftHeading(f)}
          state={f.state}
          id={f.id}
          onSelect={onSelect}
        />
      ))}
      {/* Pins de destino das entregas em rota. */}
      {sim.deliveries
        .filter((d) => d.status === 'em_rota' || d.status === 'atrasada')
        .slice(0, 24)
        .map((d) => (
          <DestinationPin key={d.id} x={d.destX} z={d.destZ} late={d.status === 'atrasada'} />
        ))}
      {selectedPos && <SelectionGlow x={selectedPos.x} z={selectedPos.z} />}
      <MonitorFrame tier={tier} aoTrocar={setTier} />
      <OrbitControls
        enableDamping={perfil.rotacaoAutomatica && !reduzido}
        dampingFactor={0.09}
        screenSpacePanning={false}
        zoomToCursor
        zoomSpeed={1.1}
        rotateSpeed={0.55}
        minPolarAngle={0.35}
        maxPolarAngle={1.25}
        minDistance={18}
        maxDistance={220}
        mouseButtons={{ LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE }}
        makeDefault
      />
      <CameraRig cmd={cameraCmd} />
    </Canvas>
  );
}
