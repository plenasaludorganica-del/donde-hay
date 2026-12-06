"use client";

import dynamic from "next/dynamic";
import { useRef } from "react";
import { SceneStage } from "../SceneStage";
import { SmoothScroll } from "../SmoothScroll";
import { ResultCard, SearchPanel } from "../SearchPanel";
import { CentrosCTA, LabSpec, Manifesto, Steps, TreatmentIndex } from "../Sections";
import { LogoNacar } from "../Logos";
import { useLabSearch } from "../useLabSearch";
import { useLabMotion } from "../useLabMotion";

const NacarScene = dynamic(() => import("./NacarScene"), { ssr: false });

export default function NacarPage() {
  const s = useLabSearch();
  const root = useRef<HTMLElement>(null);
  useLabMotion(root);

  return (
    <main ref={root} className="theme theme--nacar">
      <SmoothScroll />
      <SceneStage variant="nacar" Scene={NacarScene} lights={s.lights} target={s.target} />

      <header className="topbar">
        <LogoNacar />
        <a className="topbar__link" href="#sumar">
          Sumá tu centro
        </a>
      </header>

      <section className="hero hero--nacar">
        <div className="hero__copy" data-hero-exit>
          <h1 className="hero__title">
            <span className="hero__line">Elegí todo lo que te querés hacer.</span>
            <span className="hero__line hero__line--indent">Te decimos dónde hay.</span>
          </h1>
          <p className="hero__lede">El centro de estética más cerca tuyo que hace todo junto, con un WhatsApp para pedir turno.</p>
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
        letter="A"
        name="Nácar"
        note="Una revista de belleza de noche: Argentina hecha de partículas de nácar que se ordenan al abrir, perlas que flotan y luces doradas donde hay lo que buscás."
        swatches={[
          { name: "Ciruela noche", hex: "#24161F" },
          { name: "Nácar", hex: "#F3ECEF", ink: "#24161F" },
          { name: "Rosa polvo", hex: "#E2B6BE", ink: "#24161F" },
          { name: "Oro viejo", hex: "#C9A46A", ink: "#24161F" },
          { name: "Malva humo", hex: "#9A8792", ink: "#24161F" },
        ]}
        display="Funnel Display"
        text="Hanken Grotesk"
        logo={<LogoNacar size={56} />}
      />
    </main>
  );
}
