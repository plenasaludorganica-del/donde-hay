"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import { buscar } from "@/app/acciones";
import type { Provincia, Resultado, Rubro } from "@/lib/tipos";
import { enFrase } from "@/lib/texto";
import { indexar, resumen } from "./indice";
import { Resultados } from "./Resultados";
import { Selector } from "./Selector";
import { Ubicacion, type Ubic } from "./Ubicacion";

const MAX = 30;

type Props = { catalogo: Rubro[]; provincias: Provincia[] };

export function Buscador({ catalogo, provincias }: Props) {
  const indice = useMemo(() => indexar(catalogo), [catalogo]);
  const [elegidos, setElegidos] = useState<string[]>([]);
  const [ubic, setUbic] = useState<Ubic | null>(null);
  const [resultado, setResultado] = useState<{ data: Resultado; elegidos: string[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [buscando, start] = useTransition();
  const resRef = useRef<HTMLElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  function alternar(slug: string) {
    setError(null);
    setElegidos((prev) => {
      if (prev.includes(slug)) return prev.filter((s) => s !== slug);
      const e = indice.get(slug);
      if (!e) return prev;
      // si elige una opción de una categoría ya elegida entera, pasa a esa sola opción
      let next = prev.filter((s) => s !== e.categoria);
      // si elige la categoría entera, saca las opciones sueltas de esa categoría
      if (e.esCategoria) next = next.filter((s) => indice.get(s)?.categoria !== slug);
      if (next.length >= MAX) return prev;
      return [...next, slug];
    });
  }

  function lanzarBusqueda() {
    setError(null);
    if (!elegidos.length) {
      setError("Elegí al menos una opción de la lista.");
      return;
    }
    if (!ubic) {
      setError("Contanos dónde estás: usá tu ubicación o elegí provincia y localidad.");
      panelRef.current?.querySelector<HTMLElement>(".ubi__gps")?.focus();
      return;
    }
    const terminos = [...elegidos];
    start(async () => {
      const r = await buscar({ terminos, localidadId: ubic.localidad.id, lat: ubic.lat, lng: ubic.lng });
      if (!r.ok) {
        setError(r.error);
        return;
      }
      setResultado({ data: r.data, elegidos: terminos });
      requestAnimationFrame(() => {
        const quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        resRef.current?.scrollIntoView({ behavior: quieto ? "auto" : "smooth", block: "start" });
        resRef.current?.focus({ preventScroll: true });
      });
    });
  }

  const texto = resumen(elegidos, indice);
  const listo = elegidos.length > 0 && !!ubic;

  return (
    <div className="buscador">
      <div className="buscador__grilla">
        <div className="buscador__opciones">
          <h2 className="buscador__paso">
            <span className="buscador__num" aria-hidden>
              1
            </span>
            ¿Qué te querés hacer o qué estás buscando?
          </h2>
          <p className="buscador__ayuda">Tocá todo lo que necesites. Te buscamos un lugar que haga todo junto.</p>
          <Selector catalogo={catalogo} indice={indice} elegidos={elegidos} onAlternar={alternar} />
        </div>

        <aside className="buscador__panel" aria-label="Tu búsqueda" ref={panelRef}>
          <div className="panel">
            <h2 className="buscador__paso">
              <span className="buscador__num" aria-hidden>
                2
              </span>
              ¿Dónde estás?
            </h2>
            <Ubicacion provincias={provincias} valor={ubic} onCambio={setUbic} />

            <div className="panel__eleccion" aria-live="polite">
              {texto ? (
                <>
                  <p className="panel__resumen">{texto}</p>
                  <ul className="panel__elegidos" aria-label="Lo que elegiste">
                    {elegidos.map((s) => {
                      const e = indice.get(s);
                      if (!e) return null;
                      return (
                        <li key={s}>
                          <button type="button" className="quitar" onClick={() => alternar(s)}>
                            {e.esCategoria ? `Todo en ${enFrase(e.nombre)}` : e.nombre}
                            <span className="sr-only">, quitar</span>
                            <svg viewBox="0 0 12 12" width="10" height="10" aria-hidden>
                              <path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                            </svg>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                  <button type="button" className="panel__limpiar" onClick={() => setElegidos([])}>
                    Empezar de nuevo
                  </button>
                </>
              ) : (
                <p className="panel__vacio">Todavía no elegiste nada. Empezá por la lista.</p>
              )}
            </div>

            {error && (
              <p className="aviso" role="alert">
                {error}
              </p>
            )}

            <button
              type="button"
              className="btn btn--buscar"
              onClick={lanzarBusqueda}
              disabled={buscando}
              aria-busy={buscando}
            >
              {buscando ? "Buscando…" : "Buscar dónde hay"}
            </button>
          </div>
        </aside>
      </div>

      {/* en el celular, la búsqueda queda siempre a mano */}
      {elegidos.length > 0 && (
        <div className="barra-movil">
          <p className="barra-movil__texto">{texto}</p>
          <button
            type="button"
            className="btn btn--buscar"
            onClick={() => {
              if (listo) lanzarBusqueda();
              else panelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
            disabled={buscando}
          >
            {buscando ? "Buscando…" : listo ? "Buscar" : "Seguir"}
          </button>
        </div>
      )}

      {resultado && <Resultados ref={resRef} resultado={resultado.data} elegidos={resultado.elegidos} indice={indice} />}
    </div>
  );
}
