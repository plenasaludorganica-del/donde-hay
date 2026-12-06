"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { GEO } from "@/lib/geo/argentina-shape";
import { rng, sampleArgentina } from "@/lib/geo/project";
import { registrarGlobo, terminarViaje, useEscena } from "./estado";

const R = 2;
const DURACION = 3.1; // segundos, de punta a punta
const SALIDA = 2.6; // cuando empieza a fundirse

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeIn = (t: number) => t * t * t;
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

/** lat/lng (grados) a un punto sobre la esfera, con lng 0 mirando a la cámara. */
function enEsfera(lat: number, lng: number, r: number, out = new THREE.Vector3()) {
  const f = THREE.MathUtils.degToRad(lat);
  const l = THREE.MathUtils.degToRad(lng);
  return out.set(r * Math.cos(f) * Math.sin(l), r * Math.sin(f), r * Math.cos(f) * Math.cos(l));
}

/** Puntito redondo y suave para los Points (sin esto se dibujan cuadrados). */
function texturaPunto() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.55, "rgba(255,255,255,0.9)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function Mundo({ lat, lng, onArranque }: { lat: number; lng: number; onArranque: () => void }) {
  const inicio = useRef<number | null>(null);
  const grupo = useRef<THREE.Group>(null);
  const anillo = useRef<THREE.Mesh>(null);
  const matTrama = useRef<THREE.PointsMaterial>(null);
  const matPais = useRef<THREE.PointsMaterial>(null);
  const punto = useMemo(() => texturaPunto(), []);

  // la trama del mundo: puntos repartidos parejo (espiral de Fibonacci)
  const trama = useMemo(() => {
    const n = 4200;
    const pos = new Float32Array(n * 3);
    const v = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      const y = 1 - (i / (n - 1)) * 2;
      const r = Math.sqrt(1 - y * y);
      const th = i * Math.PI * (3 - Math.sqrt(5));
      v.set(Math.cos(th) * r, y, Math.sin(th) * r).multiplyScalar(R * 1.004);
      pos.set([v.x, v.y, v.z], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return g;
  }, []);

  // Argentina en puntos de oro rosa, un poco por encima de la superficie
  const pais = useMemo(() => {
    const n = 2600;
    const plano = sampleArgentina(n, 5, 0.3);
    const pos = new Float32Array(n * 3);
    const v = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      const lngP = plano[i * 2] / (GEO.k * GEO.scale) + GEO.lng0;
      const latP = plano[i * 2 + 1] / GEO.scale + GEO.lat0;
      enEsfera(latP, lngP, R * 1.012, v);
      pos.set([v.x, v.y, v.z], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return g;
  }, []);

  // meridianos y paralelos finitos, como un globo de escritorio
  const lineas = useMemo(() => {
    const pts: number[] = [];
    const v = new THREE.Vector3();
    const w = new THREE.Vector3();
    for (let m = 0; m < 12; m++) {
      const l = m * 30;
      for (let a = -88; a < 88; a += 4) {
        enEsfera(a, l, R * 1.002, v);
        enEsfera(a + 4, l, R * 1.002, w);
        pts.push(v.x, v.y, v.z, w.x, w.y, w.z);
      }
    }
    for (let p = -60; p <= 60; p += 30) {
      for (let l = 0; l < 360; l += 4) {
        enEsfera(p, l, R * 1.002, v);
        enEsfera(p, l + 4, R * 1.002, w);
        pts.push(v.x, v.y, v.z, w.x, w.y, w.z);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    return g;
  }, []);

  const destino = useMemo(() => enEsfera(lat, lng, R * 1.02), [lat, lng]);
  const azar = useMemo(() => rng(Math.round((lat + lng) * 100)), [lat, lng]);
  const giroInicial = useMemo(() => 2.2 + azar() * 0.8, [azar]);

  useFrame((state) => {
    if (inicio.current === null) {
      // el reloj del viaje arranca con el primer cuadro dibujado, no al montar:
      // en equipos lentos compilar el globo tarda y si no se comería la animación
      inicio.current = state.clock.elapsedTime;
      onArranque();
    }
    const t = state.clock.elapsedTime - inicio.current;
    const f = THREE.MathUtils.degToRad(lat);
    const l = THREE.MathUtils.degToRad(lng);
    // gira hasta dejar la zona buscada de frente
    const g = easeInOut(clamp01(t / 1.8));
    if (grupo.current) {
      grupo.current.rotation.set(
        THREE.MathUtils.lerp(f * 0.2, f, g),
        THREE.MathUtils.lerp(-l + giroInicial, -l, g),
        0,
        "XYZ",
      );
      grupo.current.scale.setScalar(0.82 + 0.18 * easeInOut(clamp01(t / 0.6)));
    }
    // y la cámara baja hasta la superficie
    const cam = state.camera;
    const lejos = THREE.MathUtils.lerp(10, 6.6, easeInOut(clamp01(t / 1.6)));
    cam.position.set(0, 0, THREE.MathUtils.lerp(lejos, R + 1.25, easeIn(clamp01((t - 1.45) / 1.25))));
    cam.lookAt(0, 0, 0);
    // los puntos se achican al acercarse, para que de cerca sigan siendo puntitos y no manchas
    const achique = THREE.MathUtils.clamp((cam.position.z - R) / (6.6 - R), 0.4, 1);
    if (matTrama.current) matTrama.current.size = 0.035 * achique;
    if (matPais.current) matPais.current.size = 0.05 * achique;
    // el anillo del destino late
    if (anillo.current) {
      const k = clamp01((t - 1.2) / 1.2);
      anillo.current.scale.setScalar(0.02 + k * 0.1 + Math.sin(t * 6) * 0.003);
      (anillo.current.material as THREE.MeshBasicMaterial).opacity = k * (1 - clamp01((t - 2.4) / 0.4));
    }
  });

  return (
    <group ref={grupo}>
      <mesh>
        <sphereGeometry args={[R, 96, 96]} />
        <meshPhysicalMaterial
          color="#f7f0ea"
          roughness={0.32}
          clearcoat={1}
          clearcoatRoughness={0.2}
          iridescence={0.7}
          iridescenceIOR={1.3}
          sheen={1}
          sheenColor="#e2b6be"
        />
      </mesh>
      <lineSegments geometry={lineas}>
        <lineBasicMaterial color="#c9a46a" transparent opacity={0.32} />
      </lineSegments>
      <points geometry={trama}>
        <pointsMaterial
          ref={matTrama}
          map={punto}
          size={0.035}
          color="#6b5562"
          transparent
          opacity={0.4}
          depthWrite={false}
          alphaTest={0.05}
        />
      </points>
      <points geometry={pais}>
        <pointsMaterial
          ref={matPais}
          map={punto}
          size={0.05}
          color="#9a4e62"
          transparent
          opacity={0.9}
          depthWrite={false}
          alphaTest={0.05}
        />
      </points>
      <group
        position={destino}
        quaternion={new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), destino.clone().normalize())}
      >
        <mesh>
          <sphereGeometry args={[0.014, 24, 24]} />
          <meshBasicMaterial color="#a0763a" />
        </mesh>
        <mesh ref={anillo}>
          <ringGeometry args={[0.8, 1, 64]} />
          <meshBasicMaterial color="#a0763a" transparent opacity={0} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
      </group>
    </group>
  );
}

/**
 * Al buscar: un globo de nácar gira hasta la Argentina y la cámara baja hasta la zona
 * elegida, mientras llegan los resultados. Solo se monta en equipos que pueden con el 3D.
 */
export default function Globo() {
  const { viaje } = useEscena();
  // de qué viaje ya empezó el fundido de salida, y cuál ya dibujó su primer cuadro
  const [saliendoDe, setSaliendoDe] = useState<number | null>(null);
  const [arrancoDe, setArrancoDe] = useState<number | null>(null);

  useEffect(() => {
    registrarGlobo(true);
    return () => registrarGlobo(false);
  }, []);

  useEffect(() => {
    if (!viaje || arrancoDe !== viaje.id) return;
    const a = setTimeout(() => setSaliendoDe(viaje.id), SALIDA * 1000);
    const b = setTimeout(() => terminarViaje(), DURACION * 1000);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, [viaje, arrancoDe]);

  if (!viaje) return null;
  return (
    <div className={`viaje${saliendoDe === viaje.id ? " is-saliendo" : ""}`} aria-hidden>
      <Canvas
        key={viaje.id}
        className="viaje__lienzo"
        dpr={[1, 1.5]}
        camera={{ fov: 34, near: 0.01, far: 60, position: [0, 0, 10] }}
        gl={{ antialias: true, alpha: true, toneMapping: THREE.ACESFilmicToneMapping }}
      >
        <ambientLight intensity={1.1} />
        <directionalLight position={[-4, 5, 6]} intensity={2.2} color="#fff1e6" />
        <pointLight position={[5, -3, 4]} intensity={18} color="#e2b6be" />
        <Environment resolution={128}>
          <color attach="background" args={["#efe5dd"]} />
          <Lightformer form="rect" intensity={5} color="#fff4ec" position={[0, 6, 4]} scale={[12, 4, 1]} />
          <Lightformer form="ring" intensity={3} color="#8cc5bc" position={[-6, 0, 2]} scale={5} />
          <Lightformer form="rect" intensity={3} color="#c9a46a" position={[6, -2, 2]} scale={[4, 8, 1]} />
        </Environment>
        <Mundo lat={viaje.lat} lng={viaje.lng} onArranque={() => setArrancoDe(viaje.id)} />
      </Canvas>
      <p className="viaje__texto">
        <span>Buscando en</span> <em>{viaje.lugar}</em>
      </p>
    </div>
  );
}
