"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SmoothScroll } from "@/components/lab/SmoothScroll";
import { useLabMotion } from "@/components/lab/useLabMotion";

/**
 * Envuelve la home: scroll suave (Lenis) y los movimientos de cine con GSAP
 * (titulares con máscara, secciones que entran como planos, pasos fijados).
 * Con "reducir movimiento" no se activa nada de esto.
 */
export function Cine({ children, className = "" }: { children: ReactNode; className?: string }) {
  const raiz = useRef<HTMLDivElement>(null);
  useLabMotion(raiz);

  // cuando cambia el alto de la página (aparecen resultados, se abre un aviso) hay que
  // recalcular dónde empiezan las secciones fijadas, si no se superponen
  useEffect(() => {
    const main = raiz.current?.querySelector("main");
    if (!main) return;
    let alto = main.offsetHeight;
    let t: ReturnType<typeof setTimeout> | undefined;
    const ro = new ResizeObserver(() => {
      if (Math.abs(main.offsetHeight - alto) < 2) return;
      alto = main.offsetHeight;
      clearTimeout(t);
      t = setTimeout(() => ScrollTrigger.refresh(), 150);
    });
    ro.observe(main);
    return () => {
      ro.disconnect();
      clearTimeout(t);
    };
  }, []);
  return (
    <div ref={raiz} className={`inicio ${className}`}>
      <SmoothScroll />
      {children}
    </div>
  );
}
