"use client";

import dynamic from "next/dynamic";
import { useRef } from "react";
import { SceneStage } from "../SceneStage";
import { SmoothScroll } from "../SmoothScroll";
import { ResultCard, SearchPanel } from "../SearchPanel";
import { CentrosCTA, LabSpec, Manifesto, Steps, TreatmentIndex } from "../Sections";
import { LogoMezcla } from "../Logos";
import { useLabSearch } from "../useLabSearch";
import { useLabMotion } from "../useLabMotion";

const MezclaScene = dynamic(() => import("./MezclaScene"), { ssr: false });

export default function MezclaPage() {
  const s = useLabSearch();
  const root = useRef<HTMLElement>(null);
  useLabMotion(root);

  return (
    <main ref={root} className="theme theme--mezcla">
      <SmoothScroll />
      <SceneStage variant="nacar" Scene={MezclaScene} lights={s.lights} target={s.target} aurora />

      <header className="topbar topbar--end">
        <a className="topbar__link" href="#sumar">
          Sumá tu centro
        </a>
      </header>

      <section className="hero hero--mezcla">
        <div className="hero__copy" data-hero-exit>
          {/* El hero es el logotipo: pin-perla + nombre */}
          <h1 className="hero__title">
            <LogoMezcla word={false} size={120} />
            <span className="hero__brand">¿Dónde hay?</span>
          </h1>
          <p className="hero__lede">
            Tratamientos, servicios y productos de belleza. Buscá lo que necesitás y te mostramos dónde hay, cerca tuyo.
          </p>
        </div>
        <div className="hero__panel">
          {s.state === "found" ? <ResultCard s={s} /> : <SearchPanel s={s} legend="¿Qué estás buscando?" />}
        </div>
      </section>

      <Manifesto />
      <TreatmentIndex />
      <Steps />
      <CentrosCTA />
      <LabSpec
        letter="A + B"
        name="Nácar y vidrio"
        note="La noche cálida de Nácar (partículas perladas, luces doradas, perlas) con la claridad de Vidrio: su tipografía, su panel de buscador tipo app de mapas y sus objetos de vidrio, que ahora refractan el mapa de nácar."
        swatches={[
          { name: "Ciruela noche", hex: "#24161F" },
          { name: "Nácar", hex: "#F3ECEF", ink: "#24161F" },
          { name: "Rosa polvo", hex: "#E2B6BE", ink: "#24161F" },
          { name: "Oro viejo", hex: "#C9A46A", ink: "#24161F" },
          { name: "Verde agua", hex: "#8CC5BC", ink: "#24161F" },
          { name: "Durazno", hex: "#F2C6B0", ink: "#24161F" },
        ]}
        display="Funnel Display"
        text="Funnel Sans"
        logo={<LogoMezcla size={56} />}
      />
    </main>
  );
}
