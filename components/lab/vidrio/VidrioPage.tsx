"use client";

import dynamic from "next/dynamic";
import { useRef } from "react";
import { SceneStage } from "../SceneStage";
import { SmoothScroll } from "../SmoothScroll";
import { ResultCard, SearchPanel } from "../SearchPanel";
import { CentrosCTA, LabSpec, Manifesto, Steps, TreatmentIndex } from "../Sections";
import { LogoVidrio } from "../Logos";
import { useLabSearch } from "../useLabSearch";
import { useLabMotion } from "../useLabMotion";
import { listaEnProsa } from "@/lib/lab/data";

const VidrioScene = dynamic(() => import("./VidrioScene"), { ssr: false });

export default function VidrioPage() {
  const s = useLabSearch();
  const root = useRef<HTMLElement>(null);
  useLabMotion(root);
  const que = s.nombres.length ? listaEnProsa(s.nombres) : "lo que buscás";
  const largo = que.length > 34;

  return (
    <main ref={root} className="theme theme--vidrio">
      <SmoothScroll />
      <SceneStage variant="vidrio" Scene={VidrioScene} lights={s.lights} target={s.target} />

      <header className="topbar">
        <LogoVidrio />
        <a className="topbar__link" href="#sumar">
          Sumá tu centro
        </a>
      </header>

      <section className="hero hero--vidrio">
        <div className="hero__copy" data-hero-exit>
          {/* La pregunta se escribe sola con lo que elegís */}
          <h1 className={`hero__title ${largo ? "hero__title--long" : ""}`} aria-live="polite">
            ¿Dónde hay{" "}
            <span className={`query-slot ${s.nombres.length ? "" : "query-slot--empty"}`}>
              {que}
              <span className="query-caret" aria-hidden />
            </span>{" "}
            cerca{" "}
            {s.lugar ? (
              <>
                de <span className="query-slot">{s.lugar}</span>
              </>
            ) : (
              "tuyo"
            )}
            ?
          </h1>
        </div>
        <div className="hero__panel">
          {s.state === "found" ? <ResultCard s={s} /> : <SearchPanel s={s} />}
        </div>
        <p className="hero__lede">El centro más cerca que hace todo junto, con un WhatsApp para pedir turno.</p>
      </section>

      <Manifesto />
      <TreatmentIndex />
      <Steps />
      <CentrosCTA />
      <LabSpec
        letter="B"
        name="Vidrio"
        note="Un buscador luminoso, de laboratorio de skincare: la pregunta se escribe sola mientras elegís, y objetos de vidrio esmerilado flotan sobre un mapa de porcelana con pines."
        swatches={[
          { name: "Hielo", hex: "#E9EFEF", ink: "#12302F" },
          { name: "Pino profundo", hex: "#12302F" },
          { name: "Verde agua", hex: "#8CC5BC", ink: "#12302F" },
          { name: "Durazno", hex: "#F2C6B0", ink: "#12302F" },
          { name: "Grafito", hex: "#4A5656" },
        ]}
        display="Funnel Display"
        text="Funnel Sans"
        logo={<LogoVidrio size={56} />}
      />
    </main>
  );
}
