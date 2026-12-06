"use client";

import { useSyncExternalStore } from "react";
import { lenisStore } from "@/components/lab/stores";

type Punto = [number, number];

/** Lo que el buscador le cuenta a la escena 3D. Coordenadas ya proyectadas al plano del mapa. */
export type EstadoEscena = {
  /** puntos de luz que se encienden mientras la persona elige */
  luces: Punto[];
  /** dónde está la persona (pin de nácar) */
  ubicacion: Punto | null;
  /** después de buscar: la cámara viaja hasta acá */
  destino: Punto | null;
  /** los lugares encontrados (pines dorados) */
  centros: Punto[];
  /** el viaje en globo hasta la zona buscada, mientras se busca */
  viaje: { lat: number; lng: number; lugar: string; id: number } | null;
};

let estado: EstadoEscena = { luces: [], ubicacion: null, destino: null, centros: [], viaje: null };
const oyentes = new Set<() => void>();

export function actualizarEscena(cambio: Partial<EstadoEscena>) {
  estado = { ...estado, ...cambio };
  oyentes.forEach((o) => o());
}

const suscribir = (o: () => void) => {
  oyentes.add(o);
  return () => oyentes.delete(o);
};
const VACIO = estado;

export function useEscena() {
  return useSyncExternalStore(
    suscribir,
    () => estado,
    () => VACIO,
  );
}

/** Pedirle al buscador que sume algo (desde los atajos del inicio o el índice). */
export const EVENTO_ELEGIR = "dh:elegir";
export function pedirEleccion(slug: string) {
  window.dispatchEvent(new CustomEvent<string>(EVENTO_ELEGIR, { detail: slug }));
}

/** Scroll hasta un elemento, suave si se puede y respetando "reducir movimiento". */
export function irA(el: HTMLElement | null, offset = -16) {
  if (!el) return;
  const quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (lenisStore.lenis && !quieto) {
    lenisStore.lenis.scrollTo(el, { offset, duration: 1.3 });
  } else {
    el.scrollIntoView({ behavior: quieto ? "auto" : "smooth", block: "start" });
  }
}

/* ---------- el viaje en globo ---------- */

let alTerminarViaje: (() => void) | null = null;
let hayGlobo = false;

/** El globo avisa que está montado (solo cuando el equipo puede con el 3D). */
export function registrarGlobo(activo: boolean) {
  hayGlobo = activo;
}

/**
 * Arranca el viaje hasta lat/lng y devuelve una promesa que se cumple cuando termina.
 * Sin 3D o con "reducir movimiento" se cumple enseguida.
 */
export function viajar(lat: number, lng: number, lugar: string): Promise<void> {
  const quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!hayGlobo || quieto) return Promise.resolve();
  alTerminarViaje?.();
  return new Promise((resolver) => {
    const id = Date.now();
    // por si algo falla en el 3D: nunca dejar la búsqueda colgada
    const corte = setTimeout(() => terminarViaje(), 6000);
    alTerminarViaje = () => {
      clearTimeout(corte);
      resolver();
    };
    actualizarEscena({ viaje: { lat, lng, lugar, id } });
  });
}

export function terminarViaje() {
  const fin = alTerminarViaje;
  alTerminarViaje = null;
  actualizarEscena({ viaje: null });
  fin?.();
}
