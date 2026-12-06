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
 * - [data-speed="n"]: parallax vertical (n positivo sube más rápido que la página).
 * - [data-rv]: aparece en perspectiva al llegar a la pantalla.
 * - [data-zoom]: la foto de adentro se aleja despacio mientras pasa.
 * - [data-revista]: en escritorio, la pista [data-revista-pista] corre de costado mientras se baja.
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
          {
            xPercent: -amt,
            ease: "none",
            scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: 0.6 },
          },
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
          if (i > 0)
            tl.fromTo(
              item,
              { autoAlpha: 0, yPercent: 40, filter: "blur(8px)" },
              { autoAlpha: 1, yPercent: 0, filter: "blur(0px)", duration: 0.5 },
              i * 1.5 - 0.3,
            );
          if (i < items.length - 1)
            tl.to(item, { autoAlpha: 0, yPercent: -40, filter: "blur(8px)", duration: 0.5 }, i * 1.5 + 1);
        });
      });

      scope.querySelectorAll<HTMLElement>("[data-scale-in]").forEach((el) => {
        gsap.fromTo(
          el,
          { clipPath: "inset(18% 12% 18% 12% round 28px)" },
          {
            clipPath: "inset(-14% -6% -14% -6% round 0px)",
            ease: "none",
            scrollTrigger: { trigger: el, start: "top 95%", end: "top 45%", scrub: true },
          },
        );
      });

      scope.querySelectorAll<HTMLElement>("[data-speed]").forEach((el) => {
        const v = Number(el.dataset.speed || 0.2);
        gsap.fromTo(
          el,
          { yPercent: v * 60 },
          {
            yPercent: -v * 60,
            ease: "none",
            scrollTrigger: { trigger: el.parentElement ?? el, start: "top bottom", end: "bottom top", scrub: 0.8 },
          },
        );
      });

      scope.querySelectorAll<HTMLElement>("[data-rv]").forEach((el) => {
        gsap.from(el, {
          autoAlpha: 0,
          y: 70,
          rotateX: 16,
          transformPerspective: 1100,
          transformOrigin: "50% 100%",
          duration: 1.2,
          delay: Number(el.dataset.rv || 0),
          ease: "expo.out",
          scrollTrigger: { trigger: el, start: "top 90%" },
        });
      });

      scope.querySelectorAll<HTMLElement>("[data-zoom]").forEach((el) => {
        const img = el.querySelector("img");
        if (!img) return;
        gsap.fromTo(
          img,
          { scale: 1.28 },
          {
            scale: 1,
            ease: "none",
            scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true },
          },
        );
      });

      return () => splits.forEach((s) => s.revert());
    });

    // la revista: pista horizontal fijada, solo en pantallas anchas
    mm.add("(prefers-reduced-motion: no-preference) and (min-width: 900px)", () => {
      scope.querySelectorAll<HTMLElement>("[data-revista]").forEach((section) => {
        const pista = section.querySelector<HTMLElement>("[data-revista-pista]");
        if (!pista) return;
        const largo = () => Math.max(0, pista.scrollWidth - window.innerWidth);
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: section,
            start: "top top",
            end: () => `+=${largo() + window.innerHeight * 0.4}`,
            pin: true,
            scrub: 0.9,
            invalidateOnRefresh: true,
            // está arriba de los pasos fijados pero se crea después: se recalcula primero
            refreshPriority: 1,
          },
        });
        tl.to(pista, { x: () => -largo(), ease: "none" });
        // cada nota: la foto respira y el texto llega un poco después
        gsap.utils.toArray<HTMLElement>("[data-nota]", pista).forEach((nota) => {
          const img = nota.querySelector("img");
          if (img) {
            gsap.fromTo(
              img,
              { scale: 1.25, xPercent: 6 },
              {
                scale: 1,
                xPercent: -6,
                ease: "none",
                scrollTrigger: {
                  trigger: nota,
                  containerAnimation: tl,
                  start: "left right",
                  end: "right left",
                  scrub: true,
                },
              },
            );
          }
          const txt = nota.querySelector("[data-nota-texto]");
          if (txt) {
            gsap.from(txt, {
              autoAlpha: 0,
              x: 80,
              ease: "power2.out",
              scrollTrigger: { trigger: nota, containerAnimation: tl, start: "left 85%", end: "left 35%", scrub: true },
            });
          }
        });
      });
    });

    return () => mm.revert();
  }, [root]);
}
