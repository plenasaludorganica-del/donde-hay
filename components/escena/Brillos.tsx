"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { PearlPin } from "@/components/lab/nacar/NacarScene";
import type { Tier } from "@/components/lab/useCapability";
import { ARGENTINA_RINGS } from "@/lib/geo/argentina-shape";
import { BOUNDS, project, reliefAt, rng, sampleArgentina } from "@/lib/geo/project";
import { VECINOS } from "@/lib/geo/vecinos-shape";

// Todo esto vive dentro del grupo del mapa: x/y son las coordenadas planas del mapa y z es la altura.

type Vivo = Exclude<Tier, "static">;

const alto = (x: number, y: number) => reliefAt(x, y) * 0.9;

/* ------------------------------------------------------------------ países vecinos */

function enAnillo(x: number, y: number, ring: ReadonlyArray<readonly [number, number]>) {
  let dentro = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) dentro = !dentro;
  }
  return dentro;
}

// el cuadro donde se recortaron los vecinos (scripts/build-vecinos-geo.mjs)
const CAJA = (() => {
  const [x0, y0] = project(-57, -80);
  const [x1, y1] = project(-14, -40);
  return { x0, y0, x1, y1 };
})();

const vertVecinos = /* glsl */ `
  uniform float uSize;
  uniform float uPixelRatio;
  uniform float uTime;
  attribute float aAlpha;
  attribute float aRand;
  varying float vAlpha;
  varying float vRand;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    vAlpha = aAlpha * (0.75 + 0.25 * sin(uTime * 0.8 + aRand * 40.0));
    vRand = aRand;
    gl_PointSize = uSize * uPixelRatio * (0.6 + aRand * 0.8) / -mv.z;
  }
`;
const fragVecinos = /* glsl */ `
  uniform float uDim;
  varying float vAlpha;
  varying float vRand;
  void main() {
    float r = length(gl_PointCoord - 0.5);
    if (r > 0.5) discard;
    float soft = smoothstep(0.5, 0.05, r);
    // ciruela apagada con algo de verde agua y rosa: se leen, pero no compiten con la Argentina
    vec3 col = mix(vec3(0.45, 0.33, 0.42), vec3(0.24, 0.5, 0.48), step(0.7, vRand));
    col = mix(col, vec3(0.7, 0.4, 0.5), step(0.92, vRand));
    gl_FragColor = vec4(col, soft * vAlpha * uDim);
  }
`;

// Chile va de costado, a lo largo de la franja
const ETIQUETAS: Array<{
  nombre: string;
  lat: number;
  lng: number;
  giro?: number;
}> = [
  { nombre: "Chile", lat: -31, lng: -71.6, giro: Math.PI / 2 },
  { nombre: "Bolivia", lat: -18.2, lng: -64.8 },
  { nombre: "Paraguay", lat: -23.4, lng: -58.2 },
  { nombre: "Brasil", lat: -23.5, lng: -50.5 },
  { nombre: "Uruguay", lat: -32.8, lng: -55.9 },
];

export function Vecinos({ tier, etiquetas = true }: { tier: Vivo; etiquetas?: boolean }) {
  const { gl } = useThree();
  const cuantos = tier === "full" ? 9000 : 4200;

  const puntos = useMemo(() => {
    const rand = rng(17);
    const pos: number[] = [];
    const alfa: number[] = [];
    const azar: number[] = [];
    let intentos = 0;
    while (alfa.length < cuantos && intentos < cuantos * 30) {
      intentos++;
      const x = CAJA.x0 + rand() * (CAJA.x1 - CAJA.x0);
      const y = CAJA.y0 + rand() * (CAJA.y1 - CAJA.y0);
      if (!VECINOS.some((p) => p.rings.some((r) => enAnillo(x, y, r)))) continue;
      // se apagan hacia los bordes del cuadro y lejos de la Argentina
      const borde = Math.min(x - CAJA.x0, CAJA.x1 - x, y - CAJA.y0, CAJA.y1 - y);
      const lejos = Math.max(0, x - BOUNDS.maxX, BOUNDS.minX - x, y - BOUNDS.maxY);
      const a = THREE.MathUtils.smoothstep(borde, 0, 1.6) * (1 - THREE.MathUtils.smoothstep(lejos, 0.5, 4.5));
      if (a < 0.04) continue;
      pos.push(x, y, -0.02);
      alfa.push(0.5 * a);
      azar.push(rand());
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("aAlpha", new THREE.Float32BufferAttribute(alfa, 1));
    g.setAttribute("aRand", new THREE.Float32BufferAttribute(azar, 1));
    return g;
  }, [cuantos]);

  // fronteras: líneas finitas, sin los cortes rectos del cuadro
  const fronteras = useMemo(() => {
    const seg: number[] = [];
    const enCaja = (x: number, y: number) =>
      Math.abs(x - CAJA.x0) < 0.02 ||
      Math.abs(x - CAJA.x1) < 0.02 ||
      Math.abs(y - CAJA.y0) < 0.02 ||
      Math.abs(y - CAJA.y1) < 0.02;
    for (const p of VECINOS) {
      for (const r of p.rings) {
        for (let i = 0; i < r.length; i++) {
          const a = r[i];
          const b = r[(i + 1) % r.length];
          if (enCaja(a[0], a[1]) && enCaja(b[0], b[1])) continue;
          seg.push(a[0], a[1], -0.01, b[0], b[1], -0.01);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(seg, 3));
    return g;
  }, []);

  const uniforms = useMemo(
    () => ({
      uSize: { value: 38 },
      uPixelRatio: { value: Math.min(gl.getPixelRatio(), 2) },
      uTime: { value: 0 },
      uDim: { value: 1 },
    }),
    [gl],
  );
  const mat = useRef<THREE.ShaderMaterial>(null);
  useFrame((state) => {
    const u = mat.current?.uniforms;
    if (u) u.uTime.value = state.clock.elapsedTime;
  });

  return (
    <group>
      <points geometry={puntos} frustumCulled={false}>
        <shaderMaterial
          ref={mat}
          vertexShader={vertVecinos}
          fragmentShader={fragVecinos}
          uniforms={uniforms}
          transparent
          depthWrite={false}
        />
      </points>
      <lineSegments geometry={fronteras}>
        <lineBasicMaterial color="#8a6f80" transparent opacity={0.28} depthWrite={false} />
      </lineSegments>
      {etiquetas && ETIQUETAS.map((e) => <Etiqueta key={e.nombre} {...e} />)}
    </group>
  );
}

/** El nombre del país "impreso" sobre el mapa, en mayúsculas espaciadas. */
function Etiqueta({ nombre, lat, lng, giro = 0 }: { nombre: string; lat: number; lng: number; giro?: number }) {
  const { tex, ancho } = useMemo(() => {
    const texto = nombre.toUpperCase();
    const alto = 64;
    const espacio = 14;
    const c = document.createElement("canvas");
    const g = c.getContext("2d")!;
    const fuente = getComputedStyle(document.body).fontFamily || "system-ui, sans-serif";
    g.font = `600 ${alto * 0.62}px ${fuente}`;
    const w = [...texto].reduce((n, ch) => n + g.measureText(ch).width + espacio, 0) - espacio;
    c.width = Math.ceil(w + 8);
    c.height = alto;
    g.font = `600 ${alto * 0.62}px ${fuente}`;
    g.fillStyle = "rgba(43, 27, 37, 0.7)";
    g.textBaseline = "middle";
    let x = 4;
    for (const ch of texto) {
      g.fillText(ch, x, alto / 2);
      x += g.measureText(ch).width + espacio;
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return { tex: t, ancho: c.width / c.height };
  }, [nombre]);
  const [x, y] = project(lat, lng);
  const h = 0.3;
  return (
    <mesh position={[x, y, 0.03]} rotation={[0, 0, giro]} scale={[h * ancho, h, 1]} renderOrder={1}>
      <planeGeometry />
      <meshBasicMaterial map={tex} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

/* ------------------------------------------------------------------ contorno de la Argentina */

export function Contorno() {
  const geo = useMemo(() => {
    const seg: number[] = [];
    for (const r of ARGENTINA_RINGS) {
      for (let i = 0; i < r.length; i++) {
        const a = r[i];
        const b = r[(i + 1) % r.length];
        seg.push(a[0], a[1], alto(a[0], a[1]) + 0.02, b[0], b[1], alto(b[0], b[1]) + 0.02);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(seg, 3));
    return g;
  }, []);
  return (
    <lineSegments geometry={geo}>
      <lineBasicMaterial color="#b0802c" transparent opacity={0.75} depthWrite={false} />
    </lineSegments>
  );
}

/* ------------------------------------------------------------------ pines con luz */

// Pines de decoración en las ciudades grandes: marcan "dónde hay" con un halo y ondas de luz.
const CIUDADES: Array<[number, number]> = [
  [-34.6, -58.38], // Buenos Aires
  [-31.42, -64.18], // Córdoba
  [-32.95, -60.65], // Rosario
  [-32.89, -68.83], // Mendoza
  [-26.82, -65.22], // Tucumán
  [-38.0, -57.56], // Mar del Plata
  [-38.95, -68.06], // Neuquén
  [-24.79, -65.41], // Salta
  [-41.13, -71.31], // Bariloche
  [-27.37, -55.9], // Posadas
  [-45.86, -67.48], // Comodoro Rivadavia
  [-54.8, -68.3], // Ushuaia
];
const TONOS = ["#c9973f", "#d9607f", "#2fa898", "#e98a5d"];
const PIN = ["#e3ad4f", "#e9849f", "#5cc9b6", "#f09a72"];

function texturaHalo() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.25, "rgba(255,255,255,0.65)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const anilloGeo = new THREE.RingGeometry(0.86, 1, 64);
const discoGeo = new THREE.CircleGeometry(1, 48);

function Ciudad({ at, i, calmo, apagado }: { at: [number, number]; i: number; calmo: boolean; apagado: boolean }) {
  const halo = useMemo(() => texturaHalo(), []);
  const ondas = useRef<Array<THREE.Mesh | null>>([]);
  const luz = useRef<THREE.Mesh>(null);
  const nivel = useRef(0);
  const z = alto(at[0], at[1]) + 0.025;
  const tono = TONOS[i % TONOS.length];
  const inicio = 1.4 + i * 0.16;
  const vel = calmo ? 0.25 : 0.55;

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime - inicio;
    nivel.current = THREE.MathUtils.damp(nivel.current, t > 0 && !apagado ? 1 : 0, 3, dt);
    const n = nivel.current;
    ondas.current.forEach((m, k) => {
      if (!m) return;
      // cada onda sale del pin, crece y se apaga; dos por pin, desfasadas
      const f = (((t * vel + k * 0.5 + i * 0.13) % 1) + 1) % 1;
      m.scale.setScalar(0.06 + f * 0.6);
      (m.material as THREE.MeshBasicMaterial).opacity = (1 - f) * (1 - f) * 0.85 * n;
    });
    if (luz.current) {
      const latido = 0.8 + 0.2 * Math.sin(state.clock.elapsedTime * (calmo ? 0.8 : 2) + i);
      luz.current.scale.setScalar(0.32 * latido);
      (luz.current.material as THREE.MeshBasicMaterial).opacity = 0.9 * n;
    }
  });

  return (
    <group position={[at[0], at[1], z]}>
      <mesh ref={luz} geometry={discoGeo} renderOrder={2}>
        <meshBasicMaterial map={halo} color={tono} transparent opacity={0} depthWrite={false} />
      </mesh>
      {[0, 1].map((k) => (
        <mesh
          key={k}
          ref={(m) => {
            ondas.current[k] = m;
          }}
          geometry={anilloGeo}
          renderOrder={2}
        >
          <meshBasicMaterial color={tono} transparent opacity={0} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  );
}

export function PinesCiudades({ tier, calmo, apagado }: { tier: Vivo; calmo: boolean; apagado: boolean }) {
  const lista = useMemo(
    () => CIUDADES.slice(0, tier === "full" ? 12 : 9).map(([lat, lng]) => project(lat, lng) as [number, number]),
    [tier],
  );
  return (
    <group>
      {lista.map((at, i) => (
        <group key={i}>
          <Ciudad at={at} i={i} calmo={calmo} apagado={apagado} />
          {!apagado && <PearlPin at={at} delay={1.4 + i * 0.16} scale={0.13} color={PIN[i % PIN.length]} />}
        </group>
      ))}
    </group>
  );
}

/* ------------------------------------------------------------------ destellos */

const vertDestellos = /* glsl */ `
  uniform float uTime;
  uniform float uSize;
  uniform float uPixelRatio;
  uniform float uVel;
  attribute float aRand;
  attribute vec3 aColor;
  varying float vTw;
  varying vec3 vColor;
  varying float vRand;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    // se prende y se apaga: casi siempre apagado, con un destello corto
    float s = 0.5 + 0.5 * sin(uTime * uVel * (0.6 + aRand * 1.4) + aRand * 91.0);
    vTw = pow(s, 7.0);
    vColor = aColor;
    vRand = aRand;
    gl_PointSize = uSize * uPixelRatio * (0.55 + aRand * 0.9) * (0.35 + 0.65 * vTw) / -mv.z;
  }
`;
const fragDestellos = /* glsl */ `
  uniform float uDim;
  varying float vTw;
  varying vec3 vColor;
  varying float vRand;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float an = vRand * 0.9;
    c = mat2(cos(an), -sin(an), sin(an), cos(an)) * c;
    float r = length(c);
    // estrella de cuatro puntas: centro, dos rayos cruzados y un halo
    float centro = exp(-r * r * 140.0);
    float rayos = exp(-abs(c.x) * 46.0) * exp(-abs(c.y) * 6.5) + exp(-abs(c.y) * 46.0) * exp(-abs(c.x) * 6.5);
    float halo = exp(-r * r * 22.0) * 0.3;
    float a = clamp(centro + rayos * 0.95 + halo, 0.0, 1.0) * vTw * uDim;
    vec3 col = mix(vColor, vec3(1.0, 0.97, 0.9), centro * 0.7);
    gl_FragColor = vec4(col, a);
  }
`;

const COLORES_DESTELLO = ["#d39a2c", "#e0628a", "#25ab98", "#ee8452", "#c98a2a"].map((c) => new THREE.Color(c));

export function Destellos({ tier, calmo }: { tier: Vivo; calmo: boolean }) {
  const { gl } = useThree();
  const cuantos = tier === "full" ? 170 : 100;
  const geo = useMemo(() => {
    const rand = rng(29);
    // la mitad sobre el territorio, la otra mitad flotando alrededor
    const sobre = sampleArgentina(Math.ceil(cuantos / 2), 41, 0.4);
    const pos = new Float32Array(cuantos * 3);
    const col = new Float32Array(cuantos * 3);
    const az = new Float32Array(cuantos);
    for (let i = 0; i < cuantos; i++) {
      let x: number;
      let y: number;
      let z: number;
      if (i < cuantos / 2) {
        x = sobre[i * 2];
        y = sobre[i * 2 + 1];
        z = alto(x, y) + 0.08 + rand() * 0.25;
      } else {
        x = BOUNDS.minX - 1.4 + rand() * (BOUNDS.maxX - BOUNDS.minX + 2.8);
        y = BOUNDS.minY - 0.5 + rand() * (BOUNDS.maxY - BOUNDS.minY + 1.5);
        z = 0.3 + rand() * 2.2;
      }
      pos.set([x, y, z], i * 3);
      const c = COLORES_DESTELLO[i % COLORES_DESTELLO.length];
      col.set([c.r, c.g, c.b], i * 3);
      az[i] = rand();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
    g.setAttribute("aRand", new THREE.BufferAttribute(az, 1));
    return g;
  }, [cuantos]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uSize: { value: 680 },
      uPixelRatio: { value: Math.min(gl.getPixelRatio(), 2) },
      uVel: { value: calmo ? 0.5 : 1.3 },
      uDim: { value: 1 },
    }),
    [gl, calmo],
  );
  const mat = useRef<THREE.ShaderMaterial>(null);
  useFrame((state) => {
    const u = mat.current?.uniforms;
    if (u) u.uTime.value = state.clock.elapsedTime;
  });

  return (
    <points geometry={geo} frustumCulled={false} renderOrder={3}>
      <shaderMaterial
        ref={mat}
        vertexShader={vertDestellos}
        fragmentShader={fragDestellos}
        uniforms={uniforms}
        transparent
        depthWrite={false}
      />
    </points>
  );
}
