"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { lenisStore, pointerStore, scrollStore } from "./stores";

gsap.registerPlugin(ScrollTrigger);

/** Scroll suave (Lenis) sincronizado con ScrollTrigger, más puntero e inclinación del celular. */
export function SmoothScroll() {
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let lenis: Lenis | null = null;
    const tick = (time: number) => lenis?.raf(time * 1000);

    const update = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      scrollStore.y = window.scrollY;
      scrollStore.progress = window.scrollY / max;
      document.documentElement.style.setProperty("--sp", scrollStore.progress.toFixed(4));
      // cuánto se bajó respecto de la primera pantalla (0 a 1)
      document.documentElement.style.setProperty("--hs", Math.min(1, window.scrollY / window.innerHeight).toFixed(4));
      // ya se pasó la portada (el título grande): la barra de arriba muestra el nombre
      const pasada = window.scrollY > window.innerHeight * 0.6;
      if ((document.documentElement.dataset.portada === "pasada") !== pasada) {
        document.documentElement.dataset.portada = pasada ? "pasada" : "";
      }
    };

    if (!reduced) {
      lenis = new Lenis({ lerp: 0.09, smoothWheel: true, syncTouch: false });
      lenis.on("scroll", (l: Lenis) => {
        scrollStore.velocity = l.velocity;
        update();
        ScrollTrigger.update();
      });
      lenisStore.lenis = lenis;
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
    }
    window.addEventListener("scroll", update, { passive: true });
    update();

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      pointerStore.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointerStore.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    const onTilt = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return;
      pointerStore.hasTilt = true;
      pointerStore.x = Math.max(-1, Math.min(1, e.gamma / 30));
      pointerStore.y = Math.max(-1, Math.min(1, (45 - e.beta) / 30));
    };
    // iOS pide permiso para la inclinación: se pide con el primer toque, sin cartel propio.
    const askTilt = () => {
      const DOE = window.DeviceOrientationEvent as unknown as {
        requestPermission?: () => Promise<"granted" | "denied">;
      };
      if (typeof DOE?.requestPermission === "function") {
        DOE.requestPermission()
          .then((r) => r === "granted" && window.addEventListener("deviceorientation", onTilt))
          .catch(() => {});
      }
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("deviceorientation", onTilt, { passive: true });
    window.addEventListener("touchend", askTilt, { once: true });

    return () => {
      gsap.ticker.remove(tick);
      lenis?.destroy();
      lenisStore.lenis = null;
      window.removeEventListener("scroll", update);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("deviceorientation", onTilt);
      window.removeEventListener("touchend", askTilt);
    };
  }, []);
  return null;
}
