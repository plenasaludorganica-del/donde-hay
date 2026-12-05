"use client";

import { PROVINCIAS, TRATAMIENTOS, CENTRO_DEMO, listaEnProsa, mensajeWhatsApp } from "@/lib/lab/data";
import type { LabSearch } from "./useLabSearch";

type Props = { s: LabSearch; className?: string; compactChips?: boolean; legend?: string };

export function SearchPanel({ s, className = "", compactChips = false, legend = "¿Qué te querés hacer?" }: Props) {
  return (
    <form
      className={`dh-search ${className}`}
      onSubmit={(e) => {
        e.preventDefault();
        s.search();
      }}
      aria-label="Buscar un centro de estética"
    >
      <fieldset className="dh-search__group">
        <legend className="dh-search__legend">{legend}</legend>
        <div className={`dh-chips ${compactChips ? "dh-chips--scroll" : ""}`}>
          {TRATAMIENTOS.map((t) => {
            const on = s.selected.includes(t.slug);
            return (
              <button
                key={t.slug}
                type="button"
                className="dh-chip"
                aria-pressed={on}
                onClick={() => s.toggle(t.slug)}
              >
                <span className="dh-chip__dot" aria-hidden />
                {t.nombre}
              </button>
            );
          })}
        </div>
        <p className="dh-search__prose" aria-live="polite">
          {s.prosa}
        </p>
      </fieldset>

      <fieldset className="dh-search__group dh-search__where">
        <legend className="dh-search__legend">¿Dónde estás?</legend>
        <div className="dh-where">
          <button type="button" className="dh-btn dh-btn--ghost" onClick={s.useMyLocation}>
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden>
              <path
                d="M12 2.5a6.5 6.5 0 0 0-6.5 6.5c0 4.9 6.5 12.5 6.5 12.5S18.5 13.9 18.5 9A6.5 6.5 0 0 0 12 2.5Zm0 9a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5Z"
                fill="currentColor"
              />
            </svg>
            {s.state === "locating" ? "Buscando tu ubicación…" : "Usar mi ubicación"}
          </button>
          <label className="dh-select">
            <span className="sr-only">Provincia</span>
            <select value={s.provincia} onChange={(e) => s.setProvincia(e.target.value)}>
              <option value="">Elegí tu provincia</option>
              {PROVINCIAS.map((p) => (
                <option key={p.slug} value={p.slug}>
                  {p.nombre}
                </option>
              ))}
            </select>
          </label>
        </div>
        {s.geoError && <p className="dh-search__error">{s.geoError}</p>}
      </fieldset>

      <button type="submit" className="dh-btn dh-btn--primary" disabled={!s.selected.length}>
        Buscar
      </button>
    </form>
  );
}

export function ResultCard({ s, className = "" }: { s: LabSearch; className?: string }) {
  if (s.state !== "found") return null;
  const msg = encodeURIComponent(mensajeWhatsApp(s.nombres));
  return (
    <article className={`dh-result ${className}`} aria-live="polite">
      <p className="dh-result__kicker">El más cerca que hace todo</p>
      <h3 className="dh-result__name">{CENTRO_DEMO.nombre}</h3>
      <p className="dh-result__meta">
        {CENTRO_DEMO.direccion}, {s.lugar || "Buenos Aires"}. A 1,2 km.
      </p>
      <p className="dh-result__does">Hace {listaEnProsa(s.nombres)}.</p>
      <div className="dh-result__actions">
        <a className="dh-btn dh-btn--primary" href={`https://wa.me/${CENTRO_DEMO.whatsapp}?text=${msg}`} target="_blank" rel="noopener noreferrer">
          Escribir por WhatsApp
        </a>
        <a
          className="dh-btn dh-btn--ghost"
          href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(CENTRO_DEMO.direccion)}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          Cómo llegar
        </a>
        <a className="dh-link" href={`https://instagram.com/${CENTRO_DEMO.instagram}`} target="_blank" rel="noopener noreferrer">
          @{CENTRO_DEMO.instagram}
        </a>
      </div>
      <button type="button" className="dh-result__close" onClick={s.reset}>
        Cambiar búsqueda
      </button>
    </article>
  );
}
