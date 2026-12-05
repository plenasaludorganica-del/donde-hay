"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Float, Lightformer, PerformanceMonitor } from "@react-three/drei";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { argentinaCanvases } from "@/components/three/argentinaShapes";
import { CameraRig } from "@/components/three/CameraRig";
import { createPinGeometry, easeInOutCubic, easeOutBack } from "@/components/three/pin";
import { BOUNDS, rng } from "@/lib/geo/project";
import { pointerStore, scrollStore } from "@/components/lab/stores";
import type { SceneComponentProps } from "@/components/lab/SceneStage";

const pinGeo = createPinGeometry();
const RELIEF = 0.8;

function WaxRelief({ tier }: { tier: SceneComponentProps["tier"] }) {
  const mat = useRef<THREE.MeshPhysicalMaterial>(null);
  const start = useRef<number | null>(null);
  const { geo, maps, center } = useMemo(() => {
    const res = tier === "full" ? 1024 : 512;
    const c = argentinaCanvases(res / 2, res, BOUNDS, 0.35);
    const segX = tier === "full" ? 260 : 130;
    const segY = tier === "full" ? 520 : 260;
    const g = new THREE.PlaneGeometry(c.size.w, c.size.h, segX, segY);
    const heightTex = new THREE.CanvasTexture(c.height);
    const maskTex = new THREE.CanvasTexture(c.mask);
    heightTex.colorSpace = THREE.NoColorSpace;
    maskTex.colorSpace = THREE.NoColorSpace;
    return {
      geo: g,
      maps: { height: heightTex, mask: maskTex },
      center: [(BOUNDS.minX + BOUNDS.maxX) / 2, (BOUNDS.minY + BOUNDS.maxY) / 2] as const,
    };
  }, [tier]);

  useEffect(() => () => {
    geo.dispose();
    maps.height.dispose();
    maps.mask.dispose();
  }, [geo, maps]);

  useFrame((state) => {
    if (!mat.current) return;
    if (start.current === null) start.current = state.clock.elapsedTime;
    // la cera "se vierte": el relieve crece al abrir
    const t = Math.min(1, (state.clock.elapsedTime - start.current) / 3.2);
    mat.current.displacementScale = RELIEF * easeInOutCubic(t);
    mat.current.bumpScale = 14 * easeInOutCubic(t);
  });

  return (
    <mesh geometry={geo} position={[center[0], center[1], 0]}>
      <meshPhysicalMaterial
        ref={mat}
        color="#D49A45"
        roughness={0.5}
        metalness={0}
        clearcoat={0.8}
        clearcoatRoughness={0.28}
        sheen={0.7}
        sheenColor="#F4DCD0"
        sheenRoughness={0.5}
        displacementMap={maps.height}
        displacementScale={0}
        bumpMap={maps.height}
        bumpScale={0}
        alphaMap={maps.mask}
        alphaTest={0.5}
      />
    </mesh>
  );
}

function Pin({ at, delay = 0, scale = 0.1, big }: { at: [number, number]; delay?: number; scale?: number; big?: boolean }) {
  const ref = useRef<THREE.Group>(null);
  const born = useRef<number | null>(null);
  useFrame((state) => {
    if (!ref.current) return;
    if (born.current === null) born.current = state.clock.elapsedTime + delay;
    const t = Math.max(0, Math.min(1, (state.clock.elapsedTime - born.current) / 0.7));
    ref.current.scale.setScalar(Math.max(0.0001, easeOutBack(t) * scale));
    ref.current.position.z = 0.25 + (1 - t) * 1.4;
  });
  return (
    <group ref={ref} position={[at[0], at[1], 0.25]} rotation={[Math.PI / 2, 0, 0]}>
      <mesh geometry={pinGeo}>
        <meshPhysicalMaterial color={big ? "#F4DCD0" : "#B88B62"} metalness={big ? 0.2 : 1} roughness={big ? 0.25 : 0.32} anisotropy={0.8} clearcoat={big ? 1 : 0.3} />
      </mesh>
      <mesh position={[0, 2, 0]}>
        <sphereGeometry args={[0.36, 24, 24]} />
        <meshBasicMaterial color={big ? "#2B1B17" : "#E9B44C"} toneMapped={false} />
      </mesh>
    </group>
  );
}

/** Gotas de cera (pines invertidos) y anillos de metal cepillado que flotan en capas. */
function Floaters({ tier }: { tier: SceneComponentProps["tier"] }) {
  const { size } = useThree();
  const portrait = size.width < size.height;
  const group = useRef<THREE.Group>(null);
  const items = useMemo(() => {
    const r = rng(5);
    const n = tier === "full" ? 10 : 6;
    return Array.from({ length: n }, (_, i) => ({
      kind: i % 3 === 0 ? "ring" : "drop",
      pos: [
        (r() < 0.5 ? -1 : 1) * ((portrait ? 1.8 : 3.4) + r() * (portrait ? 2 : 4.5)),
        (r() - 0.5) * 12,
        -2 + r() * 6,
      ] as [number, number, number],
      s: 0.14 + r() * 0.2,
      rot: r() * Math.PI,
      depth: 0.8 + r() * 2.2,
    }));
  }, [tier, portrait]);
  const refs = useRef<Array<THREE.Group | null>>([]);
  useFrame((state) => {
    const sy = scrollStore.y / window.innerHeight;
    items.forEach((it, i) => {
      const g = refs.current[i];
      if (!g) return;
      g.position.set(
        it.pos[0] + pointerStore.x * 0.2 * it.depth,
        it.pos[1] + sy * it.depth * 2.4 + pointerStore.y * 0.12 * it.depth,
        it.pos[2],
      );
      g.rotation.z = it.rot + sy * 0.8 * (i % 2 ? 1 : -1);
      g.rotation.y = state.clock.elapsedTime * 0.2 * (i % 2 ? 1 : -1);
    });
  });
  return (
    <group ref={group}>
      {items.map((it, i) => (
        <group key={i} ref={(el) => void (refs.current[i] = el)}>
          <Float speed={1.2} floatIntensity={0.8} rotationIntensity={0.3}>
            {it.kind === "ring" ? (
              <mesh scale={it.s * 2.2}>
                <torusGeometry args={[1, 0.12, 32, 96]} />
                <meshPhysicalMaterial color="#B88B62" metalness={1} roughness={0.3} anisotropy={1} anisotropyRotation={Math.PI / 2} />
              </mesh>
            ) : (
              <mesh geometry={pinGeo} scale={it.s} rotation={[Math.PI, 0, 0]}>
                <meshPhysicalMaterial color="#E9B44C" roughness={0.3} clearcoat={1} clearcoatRoughness={0.15} transmission={tier === "full" ? 0.35 : 0} thickness={0.8} sheen={0.6} sheenColor="#F4DCD0" />
              </mesh>
            )}
          </Float>
        </group>
      ))}
    </group>
  );
}

function SweepLight() {
  const light = useRef<THREE.DirectionalLight>(null);
  const start = useRef<number | null>(null);
  useFrame((state) => {
    if (!light.current) return;
    if (start.current === null) start.current = state.clock.elapsedTime;
    const t = Math.min(1, (state.clock.elapsedTime - start.current) / 3.6);
    // barrido de luz rasante de oeste a este al abrir
    const e = easeInOutCubic(t);
    light.current.position.set(-10 + e * 5 + pointerStore.x * 1.5, 3 + pointerStore.y, 1.6);
  });
  return <directionalLight ref={light} intensity={3.2} color="#FFD9A8" position={[-9, 4, 3]} />;
}

function Rig({ lights, target, tier }: Pick<SceneComponentProps, "lights" | "target" | "tier">) {
  const map = useRef<THREE.Group>(null);
  const { size } = useThree();
  const portrait = size.width < size.height;
  useFrame((_, dt) => {
    if (!map.current) return;
    const hs = Math.min(2, scrollStore.y / window.innerHeight);
    map.current.rotation.z = THREE.MathUtils.damp(map.current.rotation.z, (portrait ? 0 : -0.35) + hs * 0.4, 3, dt);
    map.current.position.y = THREE.MathUtils.damp(map.current.position.y, (portrait ? -0.6 : -0.4) + hs * (portrait ? 6 : 4), 5, dt);
  });
  return (
    <>
      <group ref={map} position={[0, -0.4, 0]} rotation={[-0.62, 0, portrait ? 0 : -0.35]} scale={portrait ? 0.62 : 0.88}>
        <WaxRelief tier={tier} />
        {lights.slice(0, 10).map((l, i) => (
          <Pin key={`${l[0]}-${l[1]}`} at={l} delay={i * 0.05} />
        ))}
        {target && <Pin key={`t-${target[0]}`} at={target} scale={0.22} big />}
      </group>
      <Floaters tier={tier} />
      <CameraRig mapRef={map} target={target} distance={13.5} introFrom={[-6, -14, 9]} introDuration={3.6} scrollDolly={0.6} />
    </>
  );
}

export default function CeraScene({ tier, lights, target, onFallback, onReady }: SceneComponentProps) {
  return (
    <Canvas
      className="scene-canvas"
      dpr={tier === "full" ? [1, 1.75] : [1, 1.25]}
      camera={{ fov: 34, near: 0.1, far: 120, position: [-6, -14, 9] }}
      gl={{ antialias: true, alpha: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.1 }}
      onCreated={() => onReady?.()}
    >
      <PerformanceMonitor onFallback={onFallback} flipflops={3} />
      <fog attach="fog" args={["#2B1B17", 16, 38]} />
      <ambientLight intensity={0.08} color="#F4DCD0" />
      <SweepLight />
      <directionalLight position={[6, -6, 2]} intensity={1.1} color="#9FB39A" />
      <Environment resolution={tier === "full" ? 256 : 128}>
        <color attach="background" args={["#1a0f0c"]} />
        <Lightformer form="rect" intensity={1.6} color="#FFE2B8" position={[-5, 5, 3]} scale={[6, 2, 1]} />
        <Lightformer form="rect" intensity={1.6} color="#9FB39A" position={[6, -2, 2]} scale={[2, 8, 1]} />
        <Lightformer form="ring" intensity={2} color="#E9B44C" position={[0, 0, 7]} scale={3} />
      </Environment>
      <Rig lights={lights} target={target} tier={tier} />
    </Canvas>
  );
}
