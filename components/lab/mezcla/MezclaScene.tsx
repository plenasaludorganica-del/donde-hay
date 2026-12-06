"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, PerformanceMonitor } from "@react-three/drei";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { CameraRig } from "@/components/three/CameraRig";
import { PearlMap, PearlPin, Pearls } from "@/components/lab/nacar/NacarScene";
import { GlassObjects } from "@/components/lab/vidrio/VidrioScene";
import { scrollStore } from "@/components/lab/stores";
import type { SceneComponentProps } from "@/components/lab/SceneStage";

// lo que se ve "a través" del vidrio: un rosado lechoso, para que no se vuelva negro sobre el fondo oscuro
const BG = new THREE.Color("#5e3d4d");

const poolVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const poolFragment = /* glsl */ `
  uniform float uTime;
  uniform float uDim;
  uniform float uLight;
  varying vec2 vUv;
  void main() {
    vec2 p = (vUv - 0.5) * vec2(1.0, 1.4);
    float d = length(p);
    // dos charcos de luz debajo del mapa: verde agua arriba, durazno abajo
    vec3 aqua = vec3(0.36, 0.78, 0.70);
    vec3 peach = vec3(1.0, 0.62, 0.48);
    vec3 rose = vec3(0.92, 0.55, 0.66);
    float sway = sin(uTime * 0.3 + p.x * 3.0) * 0.06;
    float north = smoothstep(0.38, 0.0, length(p - vec2(-0.04, 0.16 + sway)));
    float south = smoothstep(0.34, 0.0, length(p - vec2(0.06, -0.2 - sway)));
    float rim = smoothstep(0.5, 0.25, d) * 0.35;
    vec3 col = aqua * north + peach * south + rose * rim;
    float a = clamp(north + south + rim, 0.0, 1.0) * 0.55 * uDim;
    col = mix(col * 0.55 * uDim, mix(vec3(1.0), col, 0.75), uLight);
    gl_FragColor = vec4(col, a);
  }
`;

/** Luz suave debajo del mapa: hace que las partículas se vean flotando sobre algo. */
export function LightPool({ light = false, dimTo = 0.3 }: { light?: boolean; dimTo?: number } = {}) {
  const mat = useRef<THREE.ShaderMaterial>(null);
  const uniforms = useMemo(
    () => ({ uTime: { value: 0 }, uDim: { value: 1 }, uLight: { value: light ? 1 : 0 } }),
    [light],
  );
  useFrame((state) => {
    const u = mat.current?.uniforms;
    if (!u) return;
    u.uTime.value = state.clock.elapsedTime;
    const hs = scrollStore.y / window.innerHeight;
    u.uDim.value = (1 - (1 - dimTo) * THREE.MathUtils.smoothstep(hs, 0.3, 1.2)) * (light ? 0.6 : 1);
  });
  return (
    <mesh position={[0.1, -0.2, -0.9]}>
      <planeGeometry args={[11, 15]} />
      <shaderMaterial
        ref={mat}
        vertexShader={poolVertex}
        fragmentShader={poolFragment}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={light ? THREE.NormalBlending : THREE.AdditiveBlending}
      />
    </mesh>
  );
}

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
        <LightPool />
        <PearlMap tier={tier} lights={lights} target={target} colorful />
        {lights.slice(0, 8).map((l, i) => (
          <PearlPin key={`${l[0]}-${l[1]}`} at={l} delay={i * 0.06} scale={0.08} color="#C9A46A" />
        ))}
        {target && <PearlPin key={`t-${target[0]}`} at={target} scale={0.18} />}
      </group>
      <GlassObjects
        tier={tier}
        away={!!target}
        bg={BG}
        cap="#C9A46A"
        tints={["#6FD4C2", "#F3B6C6", "#F7A383", "#E6F4F6"]}
        clear
        layout={
          portrait ? [[-2.2, 2.4, 2.6], null, [2.1, -1.6, 3.4], null] : [[0.5, -3.3, 2.8], null, [0.7, 0.5, 3.2], null]
        }
      />
      <Pearls tier={tier} count={tier === "full" ? 5 : 3} />
      <CameraRig
        mapRef={map}
        target={target}
        distance={14}
        introFrom={[0, -16, 30]}
        scrollDolly={0.4}
        targetSide={1.7}
      />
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
      <pointLight position={[-6, 4, 5]} intensity={26} color="#8CC5BC" />
      <Environment resolution={tier === "full" ? 256 : 128}>
        <color attach="background" args={["#3a2331"]} />
        <Lightformer form="rect" intensity={6} color="#FFF4EC" position={[0, 6, 4]} scale={[14, 4, 1]} />
        <Lightformer form="rect" intensity={5} color="#FFF4EC" position={[0, -2, 8]} scale={[3, 12, 1]} />
        <Lightformer form="ring" intensity={4} color="#8CC5BC" position={[-6, 0, 2]} scale={5} />
        <Lightformer form="rect" intensity={3} color="#F2C6B0" position={[0, -6, 3]} scale={[10, 3, 1]} />
        <Lightformer form="rect" intensity={3} color="#C9A46A" position={[6, -2, 2]} scale={[4, 9, 1]} />
      </Environment>
      <Rig lights={lights} target={target} tier={tier} />
    </Canvas>
  );
}
