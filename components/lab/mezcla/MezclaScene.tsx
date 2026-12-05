"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, PerformanceMonitor } from "@react-three/drei";
import { useRef } from "react";
import * as THREE from "three";
import { CameraRig } from "@/components/three/CameraRig";
import { PearlMap, PearlPin, Pearls } from "@/components/lab/nacar/NacarScene";
import { GlassObjects } from "@/components/lab/vidrio/VidrioScene";
import { scrollStore } from "@/components/lab/stores";
import type { SceneComponentProps } from "@/components/lab/SceneStage";

// lo que se ve "a través" del vidrio: un rosado lechoso, para que no se vuelva negro sobre el fondo oscuro
const BG = new THREE.Color("#5e3d4d");

/** A + B: el mapa de nácar en partículas como suelo, y objetos de vidrio que lo refractan. */
function Rig({ lights, target, tier }: Pick<SceneComponentProps, "lights" | "target" | "tier">) {
  const map = useRef<THREE.Group>(null);
  const { size } = useThree();
  const portrait = size.width < size.height;
  const base: [number, number] = portrait ? [0.2, -0.9] : [-1.9, -0.9];
  useFrame((_, dt) => {
    if (!map.current) return;
    const hs = Math.min(2, scrollStore.y / window.innerHeight);
    map.current.position.y = THREE.MathUtils.damp(map.current.position.y, base[1] + hs * (portrait ? 6 : 4), 5, dt);
    map.current.rotation.z = THREE.MathUtils.damp(map.current.rotation.z, -0.06 + hs * 0.3, 3, dt);
  });
  return (
    <>
      <group ref={map} position={[base[0], base[1], 0]} rotation={[-0.46, 0, -0.06]} scale={portrait ? 0.6 : 0.82}>
        <PearlMap tier={tier} lights={lights} target={target} />
        {lights.slice(0, 8).map((l, i) => (
          <PearlPin key={`${l[0]}-${l[1]}`} at={l} delay={i * 0.06} scale={0.08} color="#C9A46A" />
        ))}
        {target && <PearlPin key={`t-${target[0]}`} at={target} scale={0.18} />}
      </group>
      <GlassObjects tier={tier} away={!!target} bg={BG} cap="#C9A46A" tints={["#F3ECEF", "#F6E4E8", "#EBD9C2", "#F3ECEF"]}
        clear
        layout={portrait ? [[-2.2, 2.4, 2.6], null, [2.1, -1.6, 3.4], null] : [[-1.4, -2.3, 3.0], null, [0.7, 0.5, 3.2], null]}
      />
      <Pearls tier={tier} count={tier === "full" ? 5 : 3} />
      <CameraRig mapRef={map} target={target} distance={14} introFrom={[0, -16, 30]} scrollDolly={0.4} targetSide={1.7} />
    </>
  );
}

export default function MezclaScene({ tier, lights, target, onFallback, onReady }: SceneComponentProps) {
  return (
    <Canvas
      className="scene-canvas"
      dpr={tier === "full" ? [1, 1.6] : [1, 1.25]}
      camera={{ fov: 32, near: 0.1, far: 120, position: [0, -16, 30] }}
      gl={{ antialias: true, alpha: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.1 }}
      onCreated={() => onReady?.()}
    >
      <PerformanceMonitor onFallback={onFallback} flipflops={3} />
      <fog attach="fog" args={["#24161F", 22, 50]} />
      <ambientLight intensity={0.5} />
      <directionalLight position={[-4, 6, 8]} intensity={2} color="#FFE9D6" />
      <pointLight position={[6, -4, 6]} intensity={30} color="#E2B6BE" />
      <Environment resolution={tier === "full" ? 256 : 128}>
        <color attach="background" args={["#3a2331"]} />
        <Lightformer form="rect" intensity={6} color="#FFF4EC" position={[0, 6, 4]} scale={[14, 4, 1]} />
        <Lightformer form="rect" intensity={5} color="#FFF4EC" position={[0, -2, 8]} scale={[3, 12, 1]} />
        <Lightformer form="ring" intensity={4} color="#E2B6BE" position={[-6, 0, 2]} scale={5} />
        <Lightformer form="rect" intensity={3} color="#C9A46A" position={[6, -2, 2]} scale={[4, 9, 1]} />
      </Environment>
      <Rig lights={lights} target={target} tier={tier} />
    </Canvas>
  );
}
