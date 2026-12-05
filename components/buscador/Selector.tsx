"use client";

import { useId, useMemo, useState } from "react";
import { enFrase, normalizar } from "@/lib/texto";
import type { Categoria, Rubro, RubroSlug } from "@/lib/tipos";
import type { Indice } from "./indice";

type Props = {
  catalogo: Rubro[];
  indice: Indice;
  elegidos: string[];
  onAlternar: (slug: string) => void;
};

/** Todo lo que se puede buscar, por rubro y categoría, con un filtro por palabra. */
export function Selector({ catalogo, indice, elegidos, onAlternar }: Props) {
  const id = useId();
  const [rubro, setRubro] = useState<RubroSlug>(catalogo[0]?.slug ?? "servicios");
  const [filtro, setFiltro] = useState("");
  const q = normalizar(filtro);

  const visibles = useMemo(() => {
    if (!q) return catalogo.find((r) => r.slug === rubro)?.categorias ?? [];
    const palabras = q.split(/\s+/).filter(Boolean);
    const coincide = (slug: string) => {
      const claves = indice.get(slug)?.claves ?? "";
      return palabras.every((p) => claves.includes(p));
    };
    const out: Categoria[] = [];
    for (const r of catalogo) {
      for (const c of r.categorias) {
        const opciones = coincide(c.slug) ? c.opciones : c.opciones.filter((o) => coincide(o.slug));
        if (opciones.length) out.push({ ...c, opciones });
      }
    }
    return out;
  }, [catalogo, indice, q, rubro]);

  const elegido = (slug: string) => elegidos.includes(slug);
  const rubroActual = catalogo.find((r) => r.slug === rubro);

  return (
    <div className="sel">
      <div className="sel__tabs" role="tablist" aria-label="Rubro">
        {catalogo.map((r) => (
          <button
            key={r.slug}
            type="button"
            role="tab"
            id={`${id}-tab-${r.slug}`}
            aria-selected={!q && rubro === r.slug}
            aria-controls={`${id}-panel`}
            className="sel__tab"
            onClick={() => {
              setRubro(r.slug);
              setFiltro("");
            }}
          >
            {r.nombre}
          </button>
        ))}
      </div>

      <label className="sel__filtro">
        <span className="sr-only">Buscar una opción</span>
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden>
          <circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" strokeWidth="2" />
          <path d="m16 16 4.5 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <input
          type="search"
          value={filtro}
          onChange={(e) => setFiltro(e.target.value)}
          placeholder="Buscá: lifting, keratina, perfume…"
          autoComplete="off"
          enterKeyHint="search"
        />
      </label>

      {!q && rubroActual && (
        <>
          <p className="sel__bajada">{rubroActual.bajada}</p>
          <nav className="sel__indice" aria-label={`Categorías de ${rubroActual.nombre.toLowerCase()}`}>
            {rubroActual.categorias.map((c) => (
              <a key={c.slug} href={`#cat-${c.slug}`} className="sel__ancla">
                {c.nombre}
              </a>
            ))}
          </nav>
        </>
      )}

      <div
        id={`${id}-panel`}
        role="tabpanel"
        aria-labelledby={q ? undefined : `${id}-tab-${rubro}`}
        aria-label={q ? `Resultados para ${filtro}` : undefined}
        className="sel__panel"
      >
        {visibles.length === 0 && (
          <p className="sel__vacio">
            No encontramos “{filtro}”. Probá con otra palabra o elegí una categoría de la lista.
          </p>
        )}
        {visibles.map((c) => (
          <section key={c.slug} id={`cat-${c.slug}`} className="sel__cat" aria-labelledby={`${id}-${c.slug}`}>
            <h3 id={`${id}-${c.slug}`} className="sel__cat-titulo">
              {c.nombre}
            </h3>
            <div className="sel__chips">
              <button
                type="button"
                className="chip chip--todo"
                aria-pressed={elegido(c.slug)}
                onClick={() => onAlternar(c.slug)}
              >
                Todo en {enFrase(c.nombre)}
              </button>
              {c.opciones.map((o) => (
                <button
                  key={o.slug}
                  type="button"
                  className="chip"
                  aria-pressed={elegido(o.slug) || elegido(c.slug)}
                  onClick={() => onAlternar(o.slug)}
                >
                  {o.nombre}
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
