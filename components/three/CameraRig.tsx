"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useRef, type RefObject } from "react";
import * as THREE from "three";
import { pointerStore, scrollStore } from "@/components/lab/stores";

type Props = {
  mapRef: RefObject<THREE.Object3D | null>;
  target: readonly [number, number] | null;
  /** distancia base de la cámara (escritorio) */
  distance?: number;
  /** cuánto baja y se acerca la cámara con el scroll de la primera pantalla */
  scrollDolly?: number;
  introFrom?: [number, number, number];
  introDuration?: number;
  /** de qué lado de la pantalla queda la zona buscada en escritorio (negativo: derecha) */
  targetSide?: number;
};

const tmp = new THREE.Vector3();
const look = new THREE.Vector3();
const desired = new THREE.Vector3();

/**
 * Cámara cinematográfica: entrada al cargar, parallax con el mouse o la inclinación del
 * celular, travelling con el scroll y viaje hasta la zona buscada.
 */
export function CameraRig({
  mapRef,
  target,
  distance = 15,
  scrollDolly = 1,
  introFrom = [0, -18, 30],
  introDuration = 3.2,
  targetSide = -1.5,
}: Props) {
  const size = useThree((s) => s.size);
  const start = useRef<number | null>(null);
  const currentLook = useRef(new THREE.Vector3(0, 0, 0));
  const portrait = size.width < size.height;

  useFrame((state, dt) => {
    const camera = state.camera;
    if (start.current === null) {
      start.current = state.clock.elapsedTime;
      camera.position.set(...introFrom);
    }
    const t = Math.min(1, (state.clock.elapsedTime - start.current) / introDuration);
    const intro = 1 - Math.pow(1 - t, 3);

    const vh = typeof window === "undefined" ? 800 : window.innerHeight;
    const heroScroll = Math.min(1.5, scrollStore.y / vh);
    const d = portrait ? distance * 1.28 : distance;

    if (target && mapRef.current) {
      tmp.set(target[0], target[1], 0);
      mapRef.current.localToWorld(tmp);
      // en escritorio el destino queda a la derecha, lejos del texto
      const side = portrait ? 0 : targetSide;
      look.set(tmp.x + side, tmp.y + (portrait ? -0.6 : 0), tmp.z);
      desired.set(tmp.x + side + pointerStore.x * 0.25, tmp.y - 3.6, tmp.z + 6.2);
    } else {
      look.set(0, 0.2 - heroScroll * 0.8 * scrollDolly, 0);
      desired.set(
        pointerStore.x * 0.9,
        -6.2 + pointerStore.y * 0.6 - heroScroll * 2.4 * scrollDolly,
        d - heroScroll * 3.2 * scrollDolly,
      );
    }
    // mezcla de la entrada
    desired.lerp(tmp.set(...introFrom), 1 - intro);

    const k = target ? 2.2 : 3.4;
    camera.position.x = THREE.MathUtils.damp(camera.position.x, desired.x, k, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, desired.y, k, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, desired.z, k, dt);
    currentLook.current.x = THREE.MathUtils.damp(currentLook.current.x, look.x, k, dt);
    currentLook.current.y = THREE.MathUtils.damp(currentLook.current.y, look.y, k, dt);
    currentLook.current.z = THREE.MathUtils.damp(currentLook.current.z, look.z, k, dt);
    camera.lookAt(currentLook.current);
  });

  return null;
}

/** Ubicación del mapa según la pantalla: a la derecha en escritorio, arriba en celular. */
export function useMapLayout() {
  const { size } = useThree();
  const portrait = size.width < size.height;
  const aspect = size.width / size.height;
  return {
    portrait,
    x: portrait ? 0.3 : Math.min(3.4, 1.2 + aspect * 1.1),
    y: portrait ? -1.4 : 0,
  };
}
