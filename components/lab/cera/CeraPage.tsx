"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SceneStage } from "../SceneStage";
import { SmoothScroll } from "../SmoothScroll";
import { ResultCard, SearchPanel } from "../SearchPanel";
import { CentrosCTA, LabSpec, Manifesto, Steps, TreatmentIndex } from "../Sections";
import { LogoCera } from "../Logos";
import { useLabSearch } from "../useLabSearch";
import { useLabMotion } from "../useLabMotion";

const CeraScene = dynamic(() => import("./CeraScene"), { ssr: false });

gsap.registerPlugin(ScrollTrigger);

export default function CeraPage() {
  const s = useLabSearch();
  const root = useRef<HTMLElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  useLabMotion(root);

  // el titular se estira al abrir y se comprime con el scroll (eje de ancho de Anybody)
  useEffect(() => {
    const el = title.current;
    if (!el) return;
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.fromTo(el, { "--stretch": "50%", opacity: 0 }, { "--stretch": "150%", opacity: 1, duration: 2.4, ease: "expo.out", delay: 0.2 });
      gsap.to(el, {
        "--stretch": "60%",
        yPercent: -30,
        ease: "none",
        scrollTrigger: { trigger: el, start: "top 20%", end: "+=110%", scrub: true },
      });
      gsap.utils.toArray<HTMLElement>(".theme--cera .index__name").forEach((n) => {
        gsap.fromTo(n, { fontStretch: "60%" }, { fontStretch: "140%", ease: "none", scrollTrigger: { trigger: n, start: "top 95%", end: "top 45%", scrub: true } });
      });
    });
    return () => mm.revert();
  }, []);

  return (
    <main ref={root} className="theme theme--cera">
      <SmoothScroll />
      <SceneStage variant="cera" Scene={CeraScene} lights={s.lights} target={s.target} />

      <header className="topbar">
        <LogoCera />
        <a className="topbar__link" href="#sumar">
          Sumá tu centro
        </a>
      </header>

      <section className="hero hero--cera">
        <div className="hero__copy">
          <h1 ref={title} className="hero__title" aria-label="Dónde hay">
            <span className="hero__line">dónde</span> <span className="hero__line">hay</span>
          </h1>
          <p className="hero__sub">Láser, uñas, pestañas y todo lo que te quieras hacer. Junto y cerca tuyo.</p>
        </div>
        <div className="hero__panel">
          {s.state === "found" ? <ResultCard s={s} /> : <SearchPanel s={s} />}
        </div>
      </section>

      <Manifesto />
      <TreatmentIndex />
      <Steps />
      <CentrosCTA />
      <LabSpec
        letter="C"
        name="Cera"
        note="Un póster de cine: Argentina en relieve de cera iluminada con luz rasante, gotas y anillos de metal cepillado flotando, y una tipografía gigante que se estira y se comprime con el scroll."
        swatches={[
          { name: "Cacao", hex: "#2B1B17" },
          { name: "Miel", hex: "#E9B44C", ink: "#2B1B17" },
          { name: "Piel", hex: "#F4DCD0", ink: "#2B1B17" },
          { name: "Salvia", hex: "#9FB39A", ink: "#2B1B17" },
          { name: "Bronce", hex: "#8C6A4F" },
        ]}
        display="Anybody"
        text="Schibsted Grotesk"
        logo={<LogoCera size={56} />}
      />
    </main>
  );
}
