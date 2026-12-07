"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Float, Lightformer, PerformanceMonitor } from "@react-three/drei";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { sampleArgentina, reliefAt, rng } from "@/lib/geo/project";
import { CameraRig, useMapLayout } from "@/components/three/CameraRig";
import { createPinGeometry, easeOutBack } from "@/components/three/pin";
import { pointerStore, scrollStore } from "@/components/lab/stores";
import type { Tier } from "@/components/lab/useCapability";

type SceneProps = {
  tier: Exclude<Tier, "static">;
  lights: Array<[number, number]>;
  target: [number, number] | null;
  onFallback: () => void;
  onReady?: () => void;
};

const MAX_LIGHTS = 12;

const vertex = /* glsl */ `
  uniform float uTime;
  uniform float uProgress;
  uniform float uSize;
  uniform float uPixelRatio;
  uniform vec3 uLights[${MAX_LIGHTS}];
  uniform vec3 uFocus;
  uniform float uTwinkle;
  attribute vec3 aStart;
  attribute float aRand;
  varying float vGlow;
  varying float vTw;
  varying float vRand;
  varying float vFocus;
  varying vec2 vPos;

  float easeOutCubic(float t) { return 1.0 - pow(1.0 - t, 3.0); }

  void main() {
    float local = clamp(uProgress * 1.5 - aRand * 0.5, 0.0, 1.0);
    vec3 p = mix(aStart, position, easeOutCubic(local));
    p.z += sin(uTime * 0.7 + aRand * 6.2831) * 0.035 * local;

    float glow = 0.0;
    for (int i = 0; i < ${MAX_LIGHTS}; i++) {
      vec3 L = uLights[i];
      float d = distance(p.xy, L.xy);
      glow += L.z * exp(-d * d / 0.03);
    }
    float f = distance(p.xy, uFocus.xy);
    vFocus = uFocus.z * exp(-f * f / 0.06);
    glow = min(glow + vFocus, 1.6);
    p.z += glow * 0.12;
    // destellos: algunas partículas se encienden de golpe, y una franja de luz cruza el mapa
    float chispa = step(0.9, fract(aRand * 91.7)) * pow(max(0.0, sin(uTime * (0.7 + aRand * 1.6) + aRand * 57.0)), 18.0);
    float franja = exp(-pow(p.x * 0.55 + p.y * 0.35 - (mod(uTime * 1.1, 16.0) - 8.0), 2.0) * 1.4);
    float tw = uTwinkle * clamp(chispa + franja * 0.55, 0.0, 1.0);
    vTw = tw;
    vGlow = glow;
    vRand = aRand;
    vPos = position.xy;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * uPixelRatio * (0.55 + aRand * 0.9) * (1.0 + glow * 1.4 + tw * 1.6) / -mv.z;
  }
`;

const fragment = /* glsl */ `
  uniform float uTime;
  uniform float uDim;
  uniform float uColorful;
  uniform float uLight;
  uniform float uViva;
  varying float vGlow;
  varying float vTw;
  varying float vRand;
  varying float vFocus;
  varying vec2 vPos;

  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float r = length(c);
    if (r > 0.5) discard;
    float soft = smoothstep(0.5, 0.0, r);
    // nácar: tonos que cambian con el tiempo y el grano de cada partícula
    float h = fract(vRand * 3.0 + uTime * 0.03);
    vec3 nacre = mix(vec3(0.95, 0.92, 0.94), vec3(0.89, 0.71, 0.75), smoothstep(0.2, 0.8, h));
    nacre = mix(nacre, vec3(0.79, 0.64, 0.42), smoothstep(0.75, 1.0, h) * 0.6);
    // versión con color: verde agua al norte, durazno al sur, nácar en el medio
    vec3 aqua = vec3(0.55, 0.85, 0.80);
    vec3 peach = vec3(1.0, 0.78, 0.66);
    float lat = smoothstep(-4.5, 4.5, vPos.y + sin(vPos.x * 1.7 + uTime * 0.25) * 0.9);
    vec3 tint = mix(peach, aqua, lat);
    float band = smoothstep(0.15, 0.55, fract(vRand * 5.0 + uTime * 0.02));
    nacre = mix(nacre, mix(nacre, tint, 0.85), uColorful * band);
    vec3 gold = vec3(1.0, 0.84, 0.55);
    vec3 col = mix(nacre, gold, clamp(vGlow, 0.0, 1.0));
    col += vec3(1.0, 0.95, 0.9) * vFocus * 0.6;
    float alpha = soft * (0.55 + vGlow * 0.45) * uDim;
    // sobre fondo claro: tinta de ciruela, rosa viejo y verde agua profundo, sin mezcla aditiva
    vec3 plum = vec3(0.36, 0.2, 0.28);
    vec3 roseInk = vec3(0.66, 0.36, 0.44);
    vec3 lightCol = mix(plum, roseInk, smoothstep(0.2, 0.8, h));
    vec3 lightTint = mix(vec3(0.72, 0.42, 0.32), vec3(0.2, 0.5, 0.46), lat);
    lightCol = mix(lightCol, lightTint, uColorful * band * 0.8);
    // versión viva: verde agua al norte, rosa en el centro, durazno y oro al sur, bien saturados
    vec3 vAqua = vec3(0.13, 0.6, 0.56);
    vec3 vRosa = vec3(0.82, 0.33, 0.48);
    vec3 vDurazno = vec3(0.9, 0.45, 0.3);
    vec3 vOro = vec3(0.76, 0.54, 0.16);
    float norte = smoothstep(-2.5, 3.5, vPos.y + sin(vPos.x * 2.1 + uTime * 0.3) * 0.8);
    vec3 viva = mix(mix(vDurazno, vRosa, smoothstep(0.0, 0.6, norte)), vAqua, smoothstep(0.55, 1.0, norte));
    viva = mix(viva, vOro, step(0.82, fract(vRand * 13.0)) * 0.9);
    viva = mix(viva, vRosa, step(0.9, fract(vRand * 7.0)) * 0.7);
    lightCol = mix(lightCol, viva, uViva);
    lightCol = mix(lightCol, vec3(0.7, 0.5, 0.22), clamp(vGlow, 0.0, 1.0));
    // el destello: oro encendido con el centro casi blanco
    vec3 brillo = mix(vec3(0.93, 0.62, 0.16), vec3(1.0, 0.95, 0.82), smoothstep(0.25, 0.0, r));
    lightCol = mix(lightCol, brillo, vTw);
    col = mix(col * (0.75 + soft * 0.5), lightCol, uLight);
    alpha = mix(alpha, soft * (0.62 + max(vGlow, vTw) * 0.38) * uDim, uLight);
    gl_FragColor = vec4(col, alpha);
  }
`;

export function PearlMap({
  tier,
  lights,
  target,
  colorful = false,
  light = false,
  dimTo = 0.22,
  viva = false,
  destellos = false,
  tamano = 42,
  armado = false,
}: Pick<SceneProps, "tier" | "lights" | "target"> & {
  colorful?: boolean;
  light?: boolean;
  dimTo?: number;
  /** colores saturados (solo con `light`) */
  viva?: boolean;
  /** partículas que se encienden y una franja de luz que cruza el mapa */
  destellos?: boolean;
  /** tamaño de las partículas */
  tamano?: number;
  /** aparece ya armado, sin la nube que se junta (para "reducir movimiento") */
  armado?: boolean;
}) {
  const count = tier === "full" ? 26000 : 12000;
  const { gl } = useThree();
  const geo = useMemo(() => {
    const flat = sampleArgentina(count, 11);
    const rand = rng(3);
    const pos = new Float32Array(count * 3);
    const start = new Float32Array(count * 3);
    const r = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const x = flat[i * 2];
      const y = flat[i * 2 + 1];
      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = reliefAt(x, y) * 0.9;
      // nube esférica de partida
      const u = rand() * 2 - 1;
      const th = rand() * Math.PI * 2;
      const rad = 7 + rand() * 9;
      const s = Math.sqrt(1 - u * u);
      start[i * 3] = rad * s * Math.cos(th);
      start[i * 3 + 1] = rad * u;
      start[i * 3 + 2] = rad * s * Math.sin(th) - 4;
      r[i] = rand();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aStart", new THREE.BufferAttribute(start, 3));
    g.setAttribute("aRand", new THREE.BufferAttribute(r, 1));
    return g;
  }, [count]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uProgress: { value: armado ? 1 : 0 },
      uSize: { value: tamano },
      uPixelRatio: { value: Math.min(gl.getPixelRatio(), 2) },
      uLights: { value: Array.from({ length: MAX_LIGHTS }, () => new THREE.Vector3(0, 0, 0)) },
      uFocus: { value: new THREE.Vector3(0, 0, 0) },
      uDim: { value: 1 },
      uColorful: { value: colorful ? 1 : 0 },
      uLight: { value: light ? 1 : 0 },
      uViva: { value: viva ? 1 : 0 },
      uTwinkle: { value: destellos ? 1 : 0 },
    }),
    [gl, colorful, light, viva, destellos, tamano, armado],
  );

  const mat = useRef<THREE.ShaderMaterial>(null);
  useFrame((state, dt) => {
    // R3F copia los uniforms al material: se actualizan a través de la referencia
    const u = mat.current?.uniforms;
    if (!u) return;
    u.uTime.value = state.clock.elapsedTime;
    // al salir del hero el mapa se apaga y queda como fondo
    const hs = scrollStore.y / window.innerHeight;
    u.uDim.value = 1 - (1 - dimTo) * THREE.MathUtils.smoothstep(hs, 0.35, 1.1);
    u.uProgress.value = Math.min(1, u.uProgress.value + Math.min(dt, 0.1) / 2.6);
    for (let i = 0; i < MAX_LIGHTS; i++) {
      const L = (u.uLights.value as THREE.Vector3[])[i];
      const src = lights[i];
      if (src) {
        L.x = src[0];
        L.y = src[1];
      }
      L.z = THREE.MathUtils.damp(L.z, src ? 1 : 0, 3, dt);
    }
    const F = u.uFocus.value as THREE.Vector3;
    if (target) {
      F.x = target[0];
      F.y = target[1];
    }
    F.z = THREE.MathUtils.damp(F.z, target ? 1 : 0, 2.5, dt);
  });

  return (
    <points geometry={geo} frustumCulled={false}>
      <shaderMaterial
        ref={mat}
        vertexShader={vertex}
        fragmentShader={fragment}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={light ? THREE.NormalBlending : THREE.AdditiveBlending}
      />
    </points>
  );
}

const pinGeo = createPinGeometry();

export function PearlPin({
  at,
  delay = 0,
  scale = 0.12,
  color = "#F3ECEF",
}: {
  at: [number, number];
  delay?: number;
  scale?: number;
  color?: string;
}) {
  const ref = useRef<THREE.Group>(null);
  const born = useRef<number | null>(null);
  useFrame((state) => {
    if (!ref.current) return;
    if (born.current === null) born.current = state.clock.elapsedTime + delay;
    const t = Math.max(0, Math.min(1, (state.clock.elapsedTime - born.current) / 0.7));
    const s = easeOutBack(t) * scale;
    ref.current.scale.setScalar(Math.max(0.0001, s));
    ref.current.position.z = reliefAt(at[0], at[1]) * 0.9 + (1 - t) * 1.2 + 0.02;
  });
  return (
    <group ref={ref} position={[at[0], at[1], 0]} rotation={[Math.PI / 2, 0, 0]}>
      <mesh geometry={pinGeo}>
        <meshPhysicalMaterial
          color={color}
          roughness={0.18}
          metalness={0.1}
          clearcoat={1}
          iridescence={1}
          iridescenceIOR={1.35}
          iridescenceThicknessMinimum={120}
          iridescenceThicknessMaximum={420}
          sheen={1}
          sheenColor="#E2B6BE"
        />
      </mesh>
    </group>
  );
}

export function Pearls({ tier, count }: { tier: SceneProps["tier"]; count?: number }) {
  const group = useRef<THREE.Group>(null);
  const { portrait } = useMapLayout();
  const pearls = useMemo(() => {
    const r = rng(21);
    const n = count ?? (tier === "full" ? 9 : 5);
    // las perlas se reparten lejos del bloque de texto (izquierda en escritorio)
    return Array.from({ length: n }, (_, i) => ({
      pos: [
        portrait ? (r() < 0.5 ? -1 : 1) * (2.2 + r() * 2.5) : -1 + r() * 10,
        (r() - 0.5) * 16,
        -3 - r() * 9 + (i % 4 === 0 ? 5 : 0),
      ] as [number, number, number],
      size: 0.14 + r() * 0.42,
      speed: 0.6 + r() * 1.2,
    }));
  }, [tier, portrait, count]);
  useFrame((_, dt) => {
    if (!group.current) return;
    // las perlas suben con el scroll a distinta velocidad: capas de profundidad
    group.current.position.y = THREE.MathUtils.damp(group.current.position.y, scrollStore.y * 0.006, 4, dt);
    group.current.rotation.y = THREE.MathUtils.damp(group.current.rotation.y, pointerStore.x * 0.15, 2, dt);
  });
  return (
    <group ref={group}>
      {pearls.map((p, i) => (
        <Float key={i} speed={p.speed} rotationIntensity={0.4} floatIntensity={1.4}>
          <mesh position={p.pos}>
            <sphereGeometry args={[p.size, 48, 48]} />
            <meshPhysicalMaterial
              color="#F3ECEF"
              roughness={0.12}
              metalness={0}
              clearcoat={1}
              clearcoatRoughness={0.08}
              iridescence={1}
              iridescenceIOR={1.3}
              iridescenceThicknessMinimum={100}
              iridescenceThicknessMaximum={480}
              sheen={1}
              sheenColor="#E2B6BE"
              sheenRoughness={0.4}
            />
          </mesh>
        </Float>
      ))}
    </group>
  );
}

function Rig({ lights, target, tier }: Pick<SceneProps, "lights" | "target" | "tier">) {
  const map = useRef<THREE.Group>(null);
  const layout = useMapLayout();
  useFrame((_, dt) => {
    if (!map.current) return;
    const hs = Math.min(2, scrollStore.y / window.innerHeight);
    map.current.position.y = THREE.MathUtils.damp(
      map.current.position.y,
      layout.y + hs * (layout.portrait ? 6 : 4),
      5,
      dt,
    );
  });
  return (
    <>
      <group
        ref={map}
        position={[layout.x, layout.y, 0]}
        rotation={[-0.32, layout.portrait ? 0 : -0.22, layout.portrait ? 0 : -0.1]}
        scale={layout.portrait ? 0.62 : 0.86}
      >
        <PearlMap tier={tier} lights={lights} target={target} />
        {lights.slice(0, 8).map((l, i) => (
          <PearlPin key={`${l[0]}-${l[1]}`} at={l} delay={i * 0.06} scale={0.07} color="#C9A46A" />
        ))}
        {target && <PearlPin key={`t-${target[0]}`} at={target} scale={0.16} />}
      </group>
      <Pearls tier={tier} />
      <CameraRig mapRef={map} target={target} distance={15} introFrom={[2, -22, 26]} />
    </>
  );
}

export default function NacarScene({ tier, lights, target, onFallback, onReady }: SceneProps) {
  return (
    <Canvas
      className="scene-canvas"
      dpr={tier === "full" ? [1, 1.75] : [1, 1.25]}
      camera={{ fov: 34, near: 0.1, far: 120, position: [2, -22, 26] }}
      gl={{ antialias: tier === "full", alpha: true, powerPreference: "high-performance" }}
      onCreated={() => onReady?.()}
    >
      <PerformanceMonitor onFallback={onFallback} flipflops={3} />
      <fog attach="fog" args={["#24161F", 22, 48]} />
      <ambientLight intensity={0.5} />
      <directionalLight position={[-4, 6, 8]} intensity={2.2} color="#FFE9D6" />
      <pointLight position={[6, -4, 6]} intensity={30} color="#E2B6BE" />
      <Environment resolution={tier === "full" ? 256 : 128}>
        <color attach="background" args={["#3a2331"]} />
        <Lightformer form="rect" intensity={5} color="#FFF4EC" position={[0, 5, -6]} scale={[12, 4, 1]} />
        <Lightformer form="ring" intensity={4} color="#E2B6BE" position={[-6, 0, 2]} scale={5} />
        <Lightformer form="rect" intensity={3} color="#C9A46A" position={[6, -2, 2]} scale={[4, 9, 1]} />
        <Lightformer form="circle" intensity={2.5} color="#F3ECEF" position={[0, -6, 6]} scale={7} />
      </Environment>
      <Rig lights={lights} target={target} tier={tier} />
    </Canvas>
  );
}
