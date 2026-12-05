"use client";

import { useEffect, type RefObject } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

gsap.registerPlugin(ScrollTrigger, SplitText);

/**
 * Movimiento de scroll compartido por las tres direcciones:
 * - [data-reveal="lines"]: titulares que se revelan con máscara, línea por línea.
 * - [data-drift="n"]: deriva horizontal ligada al scroll (n = desplazamiento en %).
 * - [data-hero-exit]: el contenido del hero sale como un plano de cine.
 * - [data-steps]: secuencia fijada en pantalla mientras se scrollea.
 */
export function useLabMotion(root: RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!root.current) return;
    const mm = gsap.matchMedia();
    const scope = root.current;

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const splits: SplitText[] = [];
      // espera a que carguen las fuentes para medir bien las líneas
      document.fonts.ready.then(() => {
        scope.querySelectorAll<HTMLElement>('[data-reveal="lines"]').forEach((el) => {
          const split = SplitText.create(el, { type: "lines", mask: "lines", linesClass: "rv-line" });
          splits.push(split);
          gsap.from(split.lines, {
            yPercent: 115,
            rotate: 2,
            duration: 1.1,
            ease: "expo.out",
            stagger: 0.09,
            scrollTrigger: { trigger: el, start: "top 85%" },
          });
        });
        ScrollTrigger.refresh();
      });

      scope.querySelectorAll<HTMLElement>("[data-drift]").forEach((el) => {
        const amt = Number(el.dataset.drift || 10);
        gsap.fromTo(
          el,
          { xPercent: amt },
          { xPercent: -amt, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: 0.6 } },
        );
      });

      scope.querySelectorAll<HTMLElement>("[data-hero-exit]").forEach((el) => {
        gsap.to(el, {
          yPercent: -18,
          scale: 0.94,
          opacity: 0,
          ease: "none",
          scrollTrigger: { trigger: el, start: "top top", end: "bottom top", scrub: true },
        });
      });

      scope.querySelectorAll<HTMLElement>("[data-steps]").forEach((section) => {
        const items = gsap.utils.toArray<HTMLElement>("[data-step]", section);
        const tl = gsap.timeline({
          scrollTrigger: { trigger: section, start: "top top", end: `+=${items.length * 70}%`, pin: true, scrub: 0.8 },
        });
        // cada paso: entra, queda quieto y nítido un rato, y sale con un fundido corto
        items.forEach((item, i) => {
          if (i > 0) tl.fromTo(item, { autoAlpha: 0, yPercent: 40, filter: "blur(8px)" }, { autoAlpha: 1, yPercent: 0, filter: "blur(0px)", duration: 0.5 }, i * 1.5 - 0.3);
          if (i < items.length - 1) tl.to(item, { autoAlpha: 0, yPercent: -40, filter: "blur(8px)", duration: 0.5 }, i * 1.5 + 1);
        });
      });

      scope.querySelectorAll<HTMLElement>("[data-scale-in]").forEach((el) => {
        gsap.fromTo(
          el,
          { clipPath: "inset(18% 12% 18% 12% round 28px)" },
          { clipPath: "inset(-14% -6% -14% -6% round 0px)", ease: "none", scrollTrigger: { trigger: el, start: "top 95%", end: "top 45%", scrub: true } },
        );
      });

      return () => splits.forEach((s) => s.revert());
    });

    return () => mm.revert();
  }, [root]);
}
