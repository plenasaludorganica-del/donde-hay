"use client";

import { useId, useMemo, useState } from "react";
import { enFrase, normalizar } from "@/lib/texto";
import type { Categoria, Rubro, RubroSlug } from "@/lib/tipos";
import { irA } from "@/components/escena/estado";
import type { Indice } from "./indice";

type Props = {
  catalogo: Rubro[];
  indice: Indice;
  elegidos: string[];
  onAlternar: (slug: string) => void;
  rubro: RubroSlug;
  onRubro: (r: RubroSlug) => void;
  /** la categoría desplegada (una sola a la vez) */
  abierta: string | null;
  onAbrir: (slug: string | null) => void;
};

/**
 * Todo lo que se puede buscar: rubro arriba, y cada categoría como una pestaña que se despliega
 * con su lista al tocarla (una abierta a la vez). Con el filtro por palabra se muestran todas las que coinciden.
 */
export function Selector({ catalogo, indice, elegidos, onAlternar, rubro, onRubro, abierta, onAbrir }: Props) {
  const id = useId();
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
  const conElegidos = (c: Categoria) =>
    elegidos.some((s) => s === c.slug || indice.get(s)?.categoria === c.slug || c.opciones.some((o) => o.slug === s));

  const chips = (c: Categoria) => (
    <div className="sel__chips">
      <button type="button" className="chip chip--todo" aria-pressed={elegido(c.slug)} onClick={() => onAlternar(c.slug)}>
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
  );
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
              onRubro(r.slug);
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

      {!q && rubroActual && <p className="sel__bajada">{rubroActual.bajada}</p>}

      <div
        id={`${id}-panel`}
        role="tabpanel"
        aria-labelledby={q ? undefined : `${id}-tab-${rubro}`}
        aria-label={q ? `Resultados para ${filtro}` : undefined}
        className={q ? "sel__panel" : "sel__pestanas"}
      >
        {q && visibles.length === 0 && (
          <p className="sel__vacio">
            No encontramos “{filtro}”. Probá con otra palabra o elegí una categoría de la lista.
          </p>
        )}

        {q
          ? visibles.map((c) => (
              <section key={c.slug} id={`cat-${c.slug}`} className="sel__cat" aria-labelledby={`${id}-${c.slug}`}>
                <h3 id={`${id}-${c.slug}`} className="sel__cat-titulo">
                  {c.nombre}
                </h3>
                {chips(c)}
              </section>
            ))
          : visibles.map((c) => {
              const abierto = abierta === c.slug;
              const marcada = conElegidos(c);
              return (
                <section key={c.slug} id={`cat-${c.slug}`} className={`pestana${abierto ? " pestana--abierta" : ""}`}>
                  <h3 className="pestana__cabeza">
                    <button
                      type="button"
                      className="pestana__boton"
                      id={`${id}-${c.slug}`}
                      aria-expanded={abierto}
                      aria-controls={`${id}-lista-${c.slug}`}
                      onClick={(e) => {
                        const boton = e.currentTarget;
                        onAbrir(abierto ? null : c.slug);
                        // al cerrarse la de arriba la página se corre: que la que abrió quede a la vista
                        if (!abierto) {
                          requestAnimationFrame(() => {
                            if (boton.getBoundingClientRect().top < 72) irA(boton, -88);
                          });
                        }
                      }}
                    >
                      <span className="pestana__nombre">{c.nombre}</span>
                      {marcada && (
                        <span className="pestana__marca">
                          <span aria-hidden className="pestana__punto" />
                          elegido
                        </span>
                      )}
                      <svg className="pestana__flecha" viewBox="0 0 16 16" width="16" height="16" aria-hidden>
                        <path d="M3.5 6 8 10.5 12.5 6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </button>
                  </h3>
                  <div
                    id={`${id}-lista-${c.slug}`}
                    role="region"
                    aria-labelledby={`${id}-${c.slug}`}
                    className="pestana__lista"
                    hidden={!abierto}
                  >
                    {abierto && chips(c)}
                  </div>
                </section>
              );
            })}
      </div>
    </div>
  );
}
