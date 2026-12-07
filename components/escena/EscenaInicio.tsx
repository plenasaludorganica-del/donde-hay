"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, PerformanceMonitor } from "@react-three/drei";
import { useRef, useState } from "react";
import * as THREE from "three";
import { CameraRig } from "@/components/three/CameraRig";
import { LightPool } from "@/components/lab/mezcla/MezclaScene";
import { PearlMap, PearlPin, Pearls } from "@/components/lab/nacar/NacarScene";
import { GlassObjects } from "@/components/lab/vidrio/VidrioScene";
import { scrollStore } from "@/components/lab/stores";
import type { Tier } from "@/components/lab/useCapability";
import { Contorno, Destellos, PinesCiudades, Vecinos } from "./Brillos";
import { useEscena } from "./estado";

// lo que se ve "a través" del vidrio: el crema del fondo, apenas rosado
const BG = new THREE.Color("#f1e4dc");
const CREMA = "#f5efe8";

export type EscenaProps = {
  tier: Exclude<Tier, "static">;
  onFallback: () => void;
  onReady?: () => void;
};

/**
 * El mapa de nácar en partículas como suelo, objetos de vidrio que lo refractan y la cámara
 * que acompaña al buscador: se encienden luces al elegir y viaja hasta tu zona al buscar.
 */
function Rig({ tier, calmo }: Pick<EscenaProps, "tier"> & { calmo: boolean }) {
  const { luces, ubicacion, destino, centros } = useEscena();
  const map = useRef<THREE.Group>(null);
  const { size } = useThree();
  const portrait = size.width < size.height;
  // en escritorio el mapa va a la derecha, lejos del título; en el celular, al medio
  const base: [number, number] = portrait ? [0.15, -0.35] : [2.9, -0.9];

  useFrame((state, dt) => {
    if (!map.current) return;
    // el mapa no se va: acompaña toda la página, gira despacio y se mece con el scroll
    const p = scrollStore.progress;
    const hs = Math.min(1, scrollStore.y / window.innerHeight);
    const t = state.clock.elapsedTime;
    const y = base[1] + Math.sin(p * Math.PI * 2) * 0.35 + hs * (portrait ? 0.4 : 0.2);
    const x = base[0] + (portrait ? 0 : Math.sin(p * Math.PI) * -0.5);
    map.current.position.x = THREE.MathUtils.damp(map.current.position.x, x, 3, dt);
    map.current.position.y = THREE.MathUtils.damp(map.current.position.y, y, 3, dt);
    map.current.rotation.z = THREE.MathUtils.damp(
      map.current.rotation.z,
      -0.06 + p * 0.9 + Math.sin(t * 0.15) * 0.03,
      2.5,
      dt,
    );
    map.current.rotation.x = THREE.MathUtils.damp(map.current.rotation.x, -0.46 - hs * 0.18, 2.5, dt);
  });

  const brillos = ubicacion ? [...luces, ubicacion] : luces;

  return (
    <>
      <group ref={map} position={[base[0], base[1], 0]} rotation={[-0.46, 0, -0.06]} scale={portrait ? 0.66 : 0.82}>
        <LightPool light dimTo={0.55} />
        <Vecinos tier={tier} />
        <PearlMap
          tier={tier}
          lights={brillos}
          target={destino}
          colorful
          light
          viva
          destellos
          armado={calmo}
          tamano={portrait ? 54 : 46}
          dimTo={0.6}
        />
        <Contorno />
        <PinesCiudades tier={tier} calmo={calmo} apagado={!!destino} />
        <Destellos tier={tier} calmo={calmo} />
        {ubicacion && (
          <PearlPin key={`u-${ubicacion[0]}-${ubicacion[1]}`} at={ubicacion} scale={destino ? 0.14 : 0.11} />
        )}
        {centros.slice(0, 3).map((c, i) => (
          <PearlPin key={`c-${c[0]}-${c[1]}`} at={c} delay={0.5 + i * 0.15} scale={0.07} color="#C9A46A" />
        ))}
      </group>
      {/* en el celular los vidrios quedaban cortados en los bordes: ahí lucen los destellos */}
      {!portrait && (
        <GlassObjects
          tier={tier}
          away={!!destino}
          bg={BG}
          cap="#C9A46A"
          tints={["#6FD4C2", "#F3B6C6", "#F7A383", "#E6F4F6"]}
          clear
          layout={[[1.2, -3.1, 2.8], null, [5.4, 1.4, 2.6], null]}
        />
      )}
      <Pearls tier={tier} count={tier === "full" ? 5 : 3} />
      <CameraRig
        mapRef={map}
        target={destino}
        distance={14}
        introFrom={calmo ? [0, -6.2, portrait ? 17.9 : 14] : [0, -16, 30]}
        scrollDolly={0.4}
        targetSide={portrait ? 0 : -2.6}
      />
    </>
  );
}

export default function EscenaInicio({ tier, onFallback, onReady }: EscenaProps) {
  // con "reducir movimiento" el mapa aparece ya armado y todo se mueve más despacio
  const [calmo] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  return (
    <Canvas
      className="escena__lienzo"
      dpr={tier === "full" ? [1, 1.6] : [1, 1.25]}
      camera={{ fov: 32, near: 0.1, far: 120, position: [0, -16, 30] }}
      gl={{
        antialias: true,
        alpha: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.1,
      }}
      onCreated={() => onReady?.()}
    >
      <PerformanceMonitor onFallback={onFallback} flipflops={5} />
      <fog attach="fog" args={[CREMA, 24, 54]} />
      <ambientLight intensity={0.9} />
      <directionalLight position={[-4, 6, 8]} intensity={2} color="#FFE9D6" />
      <pointLight position={[6, -4, 6]} intensity={30} color="#E2B6BE" />
      <pointLight position={[-6, 4, 5]} intensity={26} color="#8CC5BC" />
      <Environment resolution={tier === "full" ? 256 : 128}>
        <color attach="background" args={["#efe5dd"]} />
        <Lightformer form="rect" intensity={6} color="#FFF4EC" position={[0, 6, 4]} scale={[14, 4, 1]} />
        <Lightformer form="rect" intensity={5} color="#FFF4EC" position={[0, -2, 8]} scale={[3, 12, 1]} />
        <Lightformer form="ring" intensity={4} color="#8CC5BC" position={[-6, 0, 2]} scale={5} />
        <Lightformer form="rect" intensity={3} color="#F2C6B0" position={[0, -6, 3]} scale={[10, 3, 1]} />
        <Lightformer form="rect" intensity={3} color="#C9A46A" position={[6, -2, 2]} scale={[4, 9, 1]} />
      </Environment>
      <Rig tier={tier} calmo={calmo} />
    </Canvas>
  );
}
