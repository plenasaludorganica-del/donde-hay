import Link from "next/link";
import type { ReactNode } from "react";
import { TRATAMIENTOS } from "@/lib/lab/data";

export const DESCRIPCIONES: Record<string, string> = {
  "depilacion-laser": "Sesiones por zona, para resultados que duran.",
  "depilacion-cera": "Rápida, prolija y de un día para el otro.",
  unas: "Semipermanente, esculpidas, kapping o un esmaltado simple.",
  pestanas: "Extensiones, lifting y tinte.",
  cejas: "Perfilado, laminado y diseño.",
  "limpieza-facial": "Profunda, con extracción e hidratación.",
  peeling: "Renueva la piel y empareja el tono.",
  dermaplaning: "Una exfoliación suave que deja la piel lisa.",
  masajes: "Descontracturantes y relajantes.",
  "masajes-reductores": "Para modelar y activar la circulación.",
  "drenaje-linfatico": "Desinflama y alivia la retención de líquidos.",
  radiofrecuencia: "Tensa y reafirma, sin cirugía.",
  maquillaje: "Social, para eventos o para novias.",
  peluqueria: "Corte, color, alisados y peinados.",
  bronceado: "Color parejo sin tomar sol.",
};

export function Manifesto({ children }: { children?: ReactNode }) {
  return (
    <section className="sec manifesto">
      <h2 className="manifesto__title" data-reveal="lines">
        Láser a la mañana, uñas al mediodía y pestañas antes de cenar. O todo junto, en el mismo lugar y a pocas cuadras.
      </h2>
      <p className="manifesto__body">
        Elegís todo lo que te querés hacer y te mostramos el centro más cerca que hace todo. Si nadie lo hace todo junto, te
        armamos el combo con los más cercanos.
      </p>
      {children}
    </section>
  );
}

export function TreatmentIndex() {
  return (
    <section className="sec index" aria-labelledby="index-title">
      <h2 id="index-title" className="index__title" data-reveal="lines">
        Lo que podés buscar
      </h2>
      <ul className="index__list">
        {TRATAMIENTOS.map((t, i) => (
          <li key={t.slug} className="index__item" data-drift={i % 2 ? 4 : -4}>
            <a href={`#${t.slug}`} className="index__link">
              <span className="index__name">{t.nombre}</span>
              <span className="index__desc">{DESCRIPCIONES[t.slug]}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Steps() {
  const steps = [
    { t: "Elegí todo lo que te querés hacer.", d: "Podés sumar varios tratamientos a la misma búsqueda." },
    { t: "Decinos dónde estás.", d: "Con tu ubicación o eligiendo provincia y localidad." },
    { t: "Escribile por WhatsApp.", d: "El mensaje ya sale armado con lo que elegiste. Solo pedís turno." },
  ];
  return (
    <section className="sec steps" data-steps aria-label="Cómo funciona">
      <div className="steps__stack">
        {steps.map((s, i) => (
          <div key={s.t} className="steps__item" data-step>
            <span className="steps__num" aria-hidden>
              {i + 1}
            </span>
            <h3 className="steps__title">{s.t}</h3>
            <p className="steps__desc">{s.d}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export function CentrosCTA() {
  return (
    <section className="sec cta" data-scale-in>
      <div className="cta__inner">
        <h2 className="cta__title" data-reveal="lines">
          ¿Tenés un centro de estética? Sumalo gratis.
        </h2>
        <p className="cta__body">Te mostramos a quienes buscan lo que hacés, cerca tuyo. Lo revisamos y lo publicamos.</p>
        <a className="dh-btn dh-btn--primary" href="#sumar">
          Sumá tu centro
        </a>
      </div>
    </section>
  );
}

type Swatch = { name: string; hex: string; ink?: string };

export function LabSpec({
  letter,
  name,
  swatches,
  display,
  text,
  logo,
  note,
}: {
  letter: string;
  name: string;
  swatches: Swatch[];
  display: string;
  text: string;
  logo: ReactNode;
  note: string;
}) {
  const others = [
    { href: "/lab/nacar", label: "A, Nácar" },
    { href: "/lab/vidrio", label: "B, Vidrio" },
    { href: "/lab/cera", label: "C, Cera" },
    { href: "/lab/mezcla", label: "A + B, Nácar y vidrio" },
  ];
  return (
    <footer className="sec spec">
      <div className="spec__head">
        <p className="spec__tag">Dirección {letter}</p>
        <h2 className="spec__name">{name}</h2>
        <p className="spec__note">{note}</p>
      </div>
      <div className="spec__grid">
        <div className="spec__block">
          <h3 className="spec__label">Paleta</h3>
          <ul className="spec__swatches">
            {swatches.map((s) => (
              <li key={s.hex} style={{ background: s.hex, color: s.ink ?? "#fff" }}>
                <span>{s.name}</span>
                <span>{s.hex}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="spec__block">
          <h3 className="spec__label">Tipografía</h3>
          <p className="spec__display">Aa</p>
          <p className="spec__fonts">
            {display} para títulos.
            <br />
            {text} para textos.
          </p>
        </div>
        <div className="spec__block spec__logo">
          <h3 className="spec__label">Logotipo</h3>
          {logo}
        </div>
      </div>
      <nav className="spec__nav" aria-label="Otras direcciones">
        {others.map((o) => (
          <Link key={o.href} href={o.href} prefetch={false}>
            {o.label}
          </Link>
        ))}
        <Link href="/lab">Volver al laboratorio</Link>
      </nav>
    </footer>
  );
}
