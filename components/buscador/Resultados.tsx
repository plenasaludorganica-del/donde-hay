"use client";

import Link from "next/link";
import type { Ref } from "react";
import { distanciaEnTexto, enFrase, linkComoLlegar, linkInstagram, linkWhatsApp, listaEnProsa, mensajeWhatsApp } from "@/lib/texto";
import type { CentroResultado, Resultado } from "@/lib/tipos";
import { enProsa, paraMensaje, type Indice } from "./indice";
import { ListaEspera } from "./ListaEspera";
import { urlFoto } from "@/lib/fotos";

type Props = { resultado: Resultado; elegidos: string[]; indice: Indice; ref?: Ref<HTMLElement> };

const COMBO = "Nadie hace todo junto cerca tuyo, así que te armamos el combo.";
const NADA = "Todavía estamos sumando lugares en tu zona. Dejanos tu WhatsApp y te avisamos apenas haya uno.";

/** Resultados según el modo. Nunca mostramos cantidades: solo los lugares. */
export function Resultados({ resultado, elegidos, indice, ref }: Props) {
  const { modo, centros, faltan, sin_mostrar, localidad, provincia } = resultado;
  const lugar = localidad.nombre;
  const prosa = (slugs: string[]) =>
    listaEnProsa(slugs.map((s) => indice.get(s)).filter((e) => !!e).map((e) => enProsa(e!)));
  const queBusca = prosa(elegidos);

  return (
    <section ref={ref} className="res" aria-labelledby="res-titulo" tabIndex={-1}>
      {modo === "todo" && (
        <>
          <p className="res__kicker">Cerca de {lugar}</p>
          <h2 id="res-titulo" className="res__titulo">
            {centros.length > 1 ? "Estos lugares hacen todo lo que buscás" : "Este lugar hace todo lo que buscás"}
          </h2>
          <ol className="res__lista">
            {centros.map((c, i) => (
              <li key={c.id}>
                <Tarjeta centro={c} slugs={elegidos} indice={indice} principal={i === 0} etiqueta={i === 0 ? "El más cerca que hace todo" : undefined} />
              </li>
            ))}
          </ol>
        </>
      )}

      {modo === "combo" && (
        <>
          <p className="res__kicker">Cerca de {lugar}</p>
          <h2 id="res-titulo" className="res__titulo res__titulo--frase">
            {COMBO}
          </h2>
          <ol className="res__lista">
            {centros.map((c, i) => (
              <li key={c.id}>
                <Tarjeta
                  centro={c}
                  slugs={c.para ?? c.cubre}
                  indice={indice}
                  principal={i === 0}
                  etiqueta={`Para ${prosa(c.para ?? c.cubre)}`}
                  mostrarHace={false}
                />
              </li>
            ))}
          </ol>
          {sin_mostrar.length > 0 && (
            <p className="res__nota">
              Para {listaEnProsa(sin_mostrar.map((t) => enFrase(t.nombre)))} hacé una búsqueda aparte: así te mostramos el
              mejor lugar sin llenarte de opciones.
            </p>
          )}
          {faltan.length > 0 && (
            <div className="res__falta">
              <h3 className="res__falta-titulo">
                Todavía no encontramos dónde hay {listaEnProsa(faltan.map((t) => enFrase(t.nombre)))} en tu zona.
              </h3>
              <p>Dejanos tu WhatsApp y te avisamos apenas haya uno.</p>
              <ListaEspera
                terminos={faltan.map((t) => t.slug)}
                localidadId={localidad.id}
                que={listaEnProsa(faltan.map((t) => enFrase(t.nombre)))}
                lugar={lugar}
              />
              <Sumate lugar={lugar} />
            </div>
          )}
        </>
      )}

      {modo === "nada" && (
        <div className="res__nada">
          <p className="res__kicker">
            {lugar}, {provincia.nombre}
          </p>
          <h2 id="res-titulo" className="res__titulo res__titulo--frase">
            {NADA}
          </h2>
          <ListaEspera terminos={elegidos} localidadId={localidad.id} que={queBusca} lugar={lugar} />
          <Sumate lugar={lugar} />
        </div>
      )}
    </section>
  );
}

/** Donde todavía falta, invitamos a los centros de la zona a sumarse. */
function Sumate({ lugar }: { lugar: string }) {
  return (
    <p className="res__sumate">
      ¿Tenés un centro en {lugar}? <Link href="/sumate">Sumalo gratis</Link> y que te encuentren.
    </p>
  );
}

function Tarjeta({
  centro: c,
  slugs,
  indice,
  principal,
  etiqueta,
  mostrarHace = true,
}: {
  centro: CentroResultado;
  slugs: string[];
  indice: Indice;
  principal: boolean;
  etiqueta?: string;
  mostrarHace?: boolean;
}) {
  const { servicios, productos } = paraMensaje(slugs, indice);
  const mensaje = mensajeWhatsApp(servicios, productos);
  const hace = c.cubre.map((s) => indice.get(s)).filter((e) => !!e);
  const haceServ = hace.filter((e) => e!.rubro === "servicios").map((e) => enProsa(e!));
  const haceProd = hace.filter((e) => e!.rubro === "productos").map((e) => enProsa(e!));
  const donde = [c.direccion, c.localidad].filter(Boolean).join(", ");

  return (
    <article className={`tarjeta${principal ? " tarjeta--principal" : ""}`} aria-label={c.nombre}>
      <div className="tarjeta__foto">
        {c.foto ? (
          // las fotos las sube cada centro (Storage); se muestran tal cual
          // eslint-disable-next-line @next/next/no-img-element
          <img src={urlFoto(c.foto)} alt="" loading="lazy" />
        ) : (
          <span className="tarjeta__sin-foto" aria-hidden>
            <svg viewBox="0 0 24 32" width="34" height="44">
              <path
                d="M12 1C5.9 1 1 5.8 1 11.8 1 19.6 12 31 12 31s11-11.4 11-19.2C23 5.8 18.1 1 12 1Z"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
              />
              <circle cx="12" cy="12" r="3.6" fill="currentColor" />
            </svg>
          </span>
        )}
      </div>

      <div className="tarjeta__cuerpo">
        {etiqueta && <p className="tarjeta__etiqueta">{etiqueta}</p>}
        <h3 className="tarjeta__nombre">{c.nombre}</h3>
        {(c.destacado || c.verificado) && (
          <p className="tarjeta__sellos">
            {c.destacado && <span className="sello sello--destacado">Destacado</span>}
            {c.verificado && <span className="sello">Verificado</span>}
          </p>
        )}
        <p className="tarjeta__donde">
          {donde} · <strong>{distanciaEnTexto(c.distancia_km)}</strong>
        </p>
        {mostrarHace && haceServ.length > 0 && <p className="tarjeta__hace">Hace {listaEnProsa(haceServ)}.</p>}
        {mostrarHace && haceProd.length > 0 && <p className="tarjeta__hace">Tiene {listaEnProsa(haceProd)}.</p>}

        <div className="tarjeta__acciones">
          <a className="btn btn--wa" href={linkWhatsApp(c.whatsapp, mensaje)} target="_blank" rel="noopener noreferrer">
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden>
              <path
                fill="currentColor"
                d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.7.3-.2.3-.9.9-.9 2.2s.9 2.5 1 2.7c.1.2 1.8 2.8 4.4 3.9 1.6.7 2.3.8 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z"
              />
            </svg>
            Escribile por WhatsApp
          </a>
          <a className="btn btn--linea" href={linkComoLlegar(c.lat, c.lng)} target="_blank" rel="noopener noreferrer">
            Cómo llegar
          </a>
          {c.instagram && (
            <a className="btn btn--linea" href={linkInstagram(c.instagram)} target="_blank" rel="noopener noreferrer">
              Instagram
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
