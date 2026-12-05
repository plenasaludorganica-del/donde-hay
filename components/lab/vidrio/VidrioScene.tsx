"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Float, Lightformer, MeshTransmissionMaterial, PerformanceMonitor, RoundedBox } from "@react-three/drei";
import { useMemo, useRef, type ReactNode } from "react";
import * as THREE from "three";
import { argentinaShapes } from "@/components/three/argentinaShapes";
import { CameraRig } from "@/components/three/CameraRig";
import { createPinGeometry, easeOutBack } from "@/components/three/pin";
import { BOUNDS, insideArgentina } from "@/lib/geo/project";
import { pointerStore, scrollStore } from "@/components/lab/stores";
import type { SceneComponentProps } from "@/components/lab/SceneStage";

const BG = new THREE.Color("#E9EFEF");
const pinGeo = createPinGeometry();

function Glass({
  tier,
  tint = "#ffffff",
  thickness = 0.6,
  bg = BG,
  clear = false,
}: {
  tier: SceneComponentProps["tier"];
  tint?: string;
  thickness?: number;
  bg?: THREE.Color;
  clear?: boolean;
}) {
  if (clear) {
    // vidrio claro sobre fondo oscuro: deja ver lo de atrás y brilla con reflejos irisados
    return (
      <meshPhysicalMaterial
        color={tint}
        emissive={tint}
        emissiveIntensity={0.55}
        transparent
        opacity={0.34}
        roughness={0.04}
        metalness={0}
        clearcoat={1}
        clearcoatRoughness={0.02}
        iridescence={1}
        iridescenceIOR={1.4}
        iridescenceThicknessMinimum={200}
        iridescenceThicknessMaximum={600}
        envMapIntensity={2.4}
        depthWrite={false}
        side={THREE.DoubleSide}
      />
    );
  }
  if (tier === "full") {
    return (
      <MeshTransmissionMaterial
        samples={6}
        resolution={512}
        transmission={1}
        roughness={0.04}
        thickness={thickness}
        ior={1.45}
        chromaticAberration={0.09}
        anisotropy={0.25}
        distortion={0.15}
        distortionScale={0.4}
        temporalDistortion={0.05}
        color={tint}
        background={bg}
      />
    );
  }
  return (
    <meshPhysicalMaterial
      transmission={1}
      roughness={0.15}
      thickness={thickness}
      ior={1.42}
      color={tint}
      clearcoat={1}
      attenuationColor={tint}
      attenuationDistance={2}
    />
  );
}

function MapSlab() {
  const geo = useMemo(() => {
    const g = new THREE.ExtrudeGeometry(argentinaShapes(), {
      depth: 0.16,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.035,
      bevelSegments: 4,
      curveSegments: 1,
    });
    g.computeVertexNormals();
    return g;
  }, []);
  const dots = useMemo(() => {
    const pts: number[] = [];
    const step = 0.085;
    for (let x = BOUNDS.minX; x < BOUNDS.maxX; x += step) {
      for (let y = BOUNDS.minY; y < BOUNDS.maxY; y += step) {
        if (insideArgentina(x, y)) pts.push(x, y, 0.215);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    return g;
  }, []);
  return (
    <group>
      <mesh geometry={geo} castShadow receiveShadow>
        <meshPhysicalMaterial color="#F6FAF9" roughness={0.42} sheen={0.6} sheenColor="#8CC5BC" clearcoat={0.4} clearcoatRoughness={0.4} />
      </mesh>
      <points geometry={dots}>
        <pointsMaterial color="#12302F" size={0.022} sizeAttenuation transparent opacity={0.35} depthWrite={false} />
      </points>
    </group>
  );
}

function Pin({ at, delay = 0, scale = 0.1, color = "#12302F", glass, tier }: { at: [number, number]; delay?: number; scale?: number; color?: string; glass?: boolean; tier: SceneComponentProps["tier"] }) {
  const ref = useRef<THREE.Group>(null);
  const born = useRef<number | null>(null);
  useFrame((state) => {
    if (!ref.current) return;
    if (born.current === null) born.current = state.clock.elapsedTime + delay;
    const t = Math.max(0, Math.min(1, (state.clock.elapsedTime - born.current) / 0.65));
    ref.current.scale.setScalar(Math.max(0.0001, easeOutBack(t) * scale));
    ref.current.position.z = 0.22 + (1 - t) * 0.9;
  });
  return (
    <group ref={ref} position={[at[0], at[1], 0.22]} rotation={[Math.PI / 2, 0, 0]}>
      <mesh geometry={pinGeo}>
        {glass ? <Glass tier={tier} tint="#F2C6B0" thickness={1.2} /> : <meshPhysicalMaterial color={color} roughness={0.25} clearcoat={1} />}
      </mesh>
      <mesh position={[0, 2, 0]}>
        <sphereGeometry args={[0.38, 24, 24]} />
        <meshBasicMaterial color={glass ? "#12302F" : "#E9EFEF"} />
      </mesh>
    </group>
  );
}

type Obj = { node: ReactNode; pos: [number, number, number]; rot: [number, number, number]; speed: number; depth: number };

export function GlassObjects({
  tier,
  away,
  bg = BG,
  cap = "#12302F",
  tints = ["#ffffff", "#DFF1EE", "#F7E3D8", "#ffffff"],
  layout,
  clear = false,
}: {
  tier: SceneComponentProps["tier"];
  away: boolean;
  bg?: THREE.Color;
  cap?: string;
  tints?: [string, string, string, string];
  /** posiciones propias por objeto (anillo, gota, frasco, esfera); null lo oculta */
  layout?: Array<[number, number, number] | null>;
  clear?: boolean;
}) {
  const group = useRef<THREE.Group>(null);
  const { size } = useThree();
  const portrait = size.width < size.height;
  const objs: Obj[] = [
    {
      // anillo
      node: (
        <mesh>
          <torusGeometry args={[0.9, 0.28, 48, 120]} />
          <Glass tier={tier} tint={tints[0]} thickness={0.8} bg={bg} clear={clear} />
        </mesh>
      ),
      pos: [portrait ? -2.4 : -5.6, portrait ? 2.6 : 1.4, 2.2],
      rot: [0.6, 0.4, 0],
      speed: 1.2,
      depth: 1.4,
    },
    {
      // gota de sérum
      node: (
        <mesh>
          <capsuleGeometry args={[0.42, 1.0, 16, 48]} />
          <Glass tier={tier} tint={tints[1]} thickness={1.4} bg={bg} clear={clear} />
        </mesh>
      ),
      pos: [portrait ? 2.4 : 0.6, portrait ? 3.2 : 2.6, 2.8],
      rot: [0.2, 0, -0.6],
      speed: 1.6,
      depth: 1.9,
    },
    {
      // frasco
      node: (
        <group>
          <RoundedBox args={[1.1, 1.5, 0.7]} radius={0.22} smoothness={6}>
            <Glass tier={tier} tint={tints[2]} thickness={1.6} bg={bg} clear={clear} />
          </RoundedBox>
          <mesh position={[0, 0.98, 0]}>
            <cylinderGeometry args={[0.26, 0.26, 0.42, 40]} />
            <meshPhysicalMaterial color={cap} roughness={0.3} metalness={0.6} clearcoat={1} />
          </mesh>
        </group>
      ),
      pos: [portrait ? 2.2 : -0.6, portrait ? -1.4 : -2.4, 3.4],
      rot: [0.15, -0.5, 0.25],
      speed: 1.0,
      depth: 2.4,
    },
    {
      node: (
        <mesh>
          <sphereGeometry args={[0.55, 64, 64]} />
          <Glass tier={tier} tint={tints[3]} thickness={1.1} bg={bg} clear={clear} />
        </mesh>
      ),
      pos: [portrait ? -2.0 : -4.6, portrait ? -2.0 : -2.6, 4.2],
      rot: [0, 0, 0],
      speed: 1.4,
      depth: 2.9,
    },
  ];
  const placed = layout
    ? objs.flatMap((o, i) => (layout[i] ? [{ ...o, pos: layout[i] as [number, number, number] }] : []))
    : objs;
  const items = tier === "full" ? placed : placed.slice(0, 3);
  const refs = useRef<Array<THREE.Group | null>>([]);
  const start = useRef<number | null>(null);

  useFrame((state, dt) => {
    if (start.current === null) start.current = state.clock.elapsedTime;
    const t = Math.min(1, (state.clock.elapsedTime - start.current) / 2.4);
    // al viajar hasta la zona buscada, los objetos despejan el plano
    if (group.current) {
      const sc = THREE.MathUtils.damp(group.current.scale.x, away ? 0.0001 : 1, 4, dt);
      group.current.scale.setScalar(sc);
    }
    const sy = scrollStore.y / window.innerHeight;
    items.forEach((o, i) => {
      const g = refs.current[i];
      if (!g) return;
      // entrada: caen desde arriba con rebote; scroll: suben a distinta velocidad (capas)
      const intro = easeOutBack(Math.min(1, Math.max(0, t * 1.4 - i * 0.12)));
      const y = o.pos[1] + (1 - intro) * 9 + sy * o.depth * 2.2;
      g.position.set(o.pos[0] + pointerStore.x * 0.25 * o.depth, y + pointerStore.y * 0.15 * o.depth, o.pos[2]);
      g.rotation.x = THREE.MathUtils.damp(g.rotation.x, o.rot[0] + sy * 1.4 * (i % 2 ? 1 : -1), 4, dt);
      g.rotation.y = o.rot[1] + state.clock.elapsedTime * 0.15 * (i % 2 ? -1 : 1);
      g.rotation.z = o.rot[2];
    });
  });

  return (
    <group ref={group}>
      {items.map((o, i) => (
        <group key={i} ref={(el) => void (refs.current[i] = el)}>
          <Float speed={o.speed} rotationIntensity={0.3} floatIntensity={0.6}>
            {o.node}
          </Float>
        </group>
      ))}
    </group>
  );
}

function Rig({ lights, target, tier }: Pick<SceneComponentProps, "lights" | "target" | "tier">) {
  const map = useRef<THREE.Group>(null);
  const { size } = useThree();
  const portrait = size.width < size.height;
  const baseY = portrait ? -0.9 : -1.5;
  const baseX = portrait ? 0.2 : -2.7;
  useFrame((_, dt) => {
    if (!map.current) return;
    const hs = Math.min(2, scrollStore.y / window.innerHeight);
    map.current.position.y = THREE.MathUtils.damp(map.current.position.y, baseY + hs * (portrait ? 5 : 3.5), 5, dt);
    map.current.rotation.z = THREE.MathUtils.damp(map.current.rotation.z, -0.16 + hs * 0.3, 3, dt);
  });
  return (
    <>
      <group ref={map} position={[baseX, baseY, 0]} rotation={[-0.78, 0, -0.16]} scale={portrait ? 0.62 : 0.9}>
        <MapSlab />
        {lights.slice(0, 10).map((l, i) => (
          <Pin key={`${l[0]}-${l[1]}`} at={l} delay={i * 0.05} tier={tier} />
        ))}
        {target && <Pin key={`t-${target[0]}`} at={target} scale={0.2} glass tier={tier} />}
      </group>
      <GlassObjects tier={tier} away={!!target} />
      <CameraRig mapRef={map} target={target} distance={14} introFrom={[0, -10, 34]} scrollDolly={0.4} />
    </>
  );
}

export default function VidrioScene({ tier, lights, target, onFallback, onReady }: SceneComponentProps) {
  return (
    <Canvas
      className="scene-canvas"
      dpr={tier === "full" ? [1, 1.6] : [1, 1.25]}
      camera={{ fov: 32, near: 0.1, far: 120, position: [0, -10, 34] }}
      gl={{ antialias: true, alpha: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
      onCreated={() => onReady?.()}
    >
      <PerformanceMonitor onFallback={onFallback} flipflops={3} />
      <ambientLight intensity={0.9} />
      <directionalLight position={[-5, 8, 10]} intensity={2.2} color="#ffffff" />
      <directionalLight position={[6, -3, 4]} intensity={0.8} color="#F2C6B0" />
      <Environment resolution={tier === "full" ? 256 : 128}>
        <color attach="background" args={["#9fb0ae"]} />
        <Lightformer form="rect" intensity={6} color="#ffffff" position={[0, 6, 4]} scale={[14, 4, 1]} />
        <Lightformer form="rect" intensity={6} color="#ffffff" position={[0, -2, 8]} scale={[3, 12, 1]} />
        <Lightformer form="rect" intensity={1} color="#0b1e1d" position={[-4, 0, 6]} scale={[2, 12, 1]} />
        <Lightformer form="rect" intensity={1} color="#0b1e1d" position={[4, 0, 6]} scale={[2, 12, 1]} />
        <Lightformer form="rect" intensity={2.5} color="#8CC5BC" position={[-7, 0, 3]} scale={[4, 10, 1]} />
        <Lightformer form="rect" intensity={2.5} color="#F2C6B0" position={[7, -1, 3]} scale={[4, 10, 1]} />
        <Lightformer form="circle" intensity={2} color="#12302F" position={[0, -6, 2]} scale={4} />
      </Environment>
      <Rig lights={lights} target={target} tier={tier} />
    </Canvas>
  );
}
