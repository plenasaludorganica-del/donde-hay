"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { buscar } from "@/app/acciones";
import { actualizarEscena, EVENTO_ELEGIR, irA, viajar } from "@/components/escena/estado";
import { project } from "@/lib/geo/project";
import type { Provincia, Resultado, Rubro, RubroSlug } from "@/lib/tipos";
import { enFrase } from "@/lib/texto";
import { indexar, resumen } from "./indice";
import { Resultados } from "./Resultados";
import { Selector } from "./Selector";
import { Ubicacion, type Ubic } from "./Ubicacion";

const MAX = 30;

/** Mezcla estable: el mismo pedido enciende siempre las mismas luces. */
function semilla(texto: string) {
  let h = 2166136261;
  for (let i = 0; i < texto.length; i++) h = Math.imul(h ^ texto.charCodeAt(i), 16777619);
  return () => (h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0) / 4294967296;
}

type Props = { catalogo: Rubro[]; provincias: Provincia[] };

export function Buscador({ catalogo, provincias }: Props) {
  const indice = useMemo(() => indexar(catalogo), [catalogo]);
  const [elegidos, setElegidos] = useState<string[]>([]);
  const [rubro, setRubro] = useState<RubroSlug>(catalogo[0]?.slug ?? "servicios");
  const [abierta, setAbierta] = useState<string | null>(null);
  const [ubic, setUbic] = useState<Ubic | null>(null);
  const [resultado, setResultado] = useState<{ data: Resultado; elegidos: string[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [buscando, start] = useTransition();
  const resRef = useRef<HTMLElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  function sumar(prev: string[], slug: string) {
    const e = indice.get(slug);
    if (!e) return prev;
    // si elige una opción de una categoría ya elegida entera, pasa a esa sola opción
    let next = prev.filter((s) => s !== e.categoria);
    // si elige la categoría entera, saca las opciones sueltas de esa categoría
    if (e.esCategoria) next = next.filter((s) => indice.get(s)?.categoria !== slug);
    if (next.length >= MAX) return prev;
    return [...next, slug];
  }

  function alternar(slug: string) {
    setError(null);
    setElegidos((prev) => (prev.includes(slug) ? prev.filter((s) => s !== slug) : sumar(prev, slug)));
  }

  // los atajos del inicio y el índice piden sumar algo: lo sumamos y mostramos dónde quedó
  useEffect(() => {
    const alPedir = (ev: Event) => {
      const slug = (ev as CustomEvent<string>).detail;
      const e = indice.get(slug);
      if (!e) return;
      setError(null);
      setElegidos((prev) => (prev.includes(slug) ? prev : sumar(prev, slug)));
      setRubro(e.rubro);
      setAbierta(e.categoria);
      requestAnimationFrame(() => requestAnimationFrame(() => irA(document.getElementById(`cat-${e.categoria}`), -24)));
    };
    window.addEventListener(EVENTO_ELEGIR, alPedir);
    return () => window.removeEventListener(EVENTO_ELEGIR, alPedir);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [indice]);

  // la escena 3D acompaña: luces al elegir, un pin donde estás
  useEffect(() => {
    const conCoords = provincias.filter((p) => p.lat != null && p.lng != null);
    const azar = semilla([...elegidos].sort().join(","));
    const orden = conCoords.map((p) => ({ p, k: azar() })).sort((a, b) => a.k - b.k);
    const n = elegidos.length ? Math.min(orden.length, 10, 4 + elegidos.length * 3) : 0;
    actualizarEscena({ luces: orden.slice(0, n).map(({ p }) => project(p.lat!, p.lng!)) });
  }, [elegidos, provincias]);

  useEffect(() => {
    const lat = ubic?.lat ?? ubic?.localidad.lat;
    const lng = ubic?.lng ?? ubic?.localidad.lng;
    actualizarEscena({ ubicacion: lat != null && lng != null ? project(lat, lng) : null, destino: null, centros: [] });
  }, [ubic]);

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
    const latV = ubic.lat ?? ubic.localidad.lat;
    const lngV = ubic.lng ?? ubic.localidad.lng;
    start(async () => {
      // mientras se busca, el globo viaja hasta la zona (si el equipo puede con el 3D)
      const [r] = await Promise.all([
        buscar({ terminos, localidadId: ubic.localidad.id, lat: ubic.lat, lng: ubic.lng }),
        latV != null && lngV != null ? viajar(latV, lngV, ubic.localidad.nombre) : Promise.resolve(),
      ]);
      if (!r.ok) {
        setError(r.error);
        return;
      }
      setResultado({ data: r.data, elegidos: terminos });
      // la cámara viaja hasta tu zona y se encienden los lugares encontrados
      const lat = ubic.lat ?? ubic.localidad.lat;
      const lng = ubic.lng ?? ubic.localidad.lng;
      actualizarEscena({
        destino: lat != null && lng != null ? project(lat, lng) : null,
        centros: r.data.centros.map((c) => project(c.lat, c.lng)),
      });
      requestAnimationFrame(() => {
        irA(resRef.current);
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
          <Selector
            catalogo={catalogo}
            indice={indice}
            elegidos={elegidos}
            onAlternar={alternar}
            rubro={rubro}
            onRubro={(r) => {
              setRubro(r);
              setAbierta(null);
            }}
            abierta={abierta}
            onAbrir={setAbierta}
          />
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
                              <path
                                d="M2 2l8 8M10 2l-8 8"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                strokeLinecap="round"
                              />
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
              else irA(panelRef.current);
            }}
            disabled={buscando}
          >
            {buscando ? "Buscando…" : listo ? "Buscar" : "Seguir"}
          </button>
        </div>
      )}

      {resultado && (
        <Resultados ref={resRef} resultado={resultado.data} elegidos={resultado.elegidos} indice={indice} />
      )}
    </div>
  );
}
