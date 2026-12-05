import Link from "next/link";
import type { CentroPagina } from "@/lib/tipos";
import { distanciaEnTexto, enFrase, linkComoLlegar, linkInstagram, linkWhatsApp, listaEnProsa } from "@/lib/texto";
import { IconoWhatsApp } from "./Marco";

/** Tarjeta de un lugar en las páginas de Google. El número es el mismo que en el mapa. */
export function TarjetaLugar({
  c,
  n,
  lugar,
  mensaje,
  verbo,
}: {
  c: CentroPagina;
  n: number;
  lugar: string;
  mensaje: string;
  verbo: "Hace" | "Tiene";
}) {
  const donde = c.en_la_localidad
    ? [c.direccion, c.localidad].filter(Boolean).join(", ")
    : `${[c.direccion, c.localidad].filter(Boolean).join(", ")} · ${distanciaEnTexto(c.distancia_km)} de ${lugar}`;

  return (
    <article className="lugar" aria-labelledby={`lugar-${c.slug}`}>
      <span className="lugar__num" aria-hidden>
        {n}
      </span>
      <div className="lugar__cuerpo">
        <h3 className="lugar__nombre" id={`lugar-${c.slug}`}>
          <Link href={`/centro/${c.slug}`}>{c.nombre}</Link>
        </h3>
        {(c.destacado || c.verificado) && (
          <p className="lugar__sellos">
            {c.destacado && <span className="sello sello--destacado">Destacado</span>}
            {c.verificado && <span className="sello">Verificado</span>}
          </p>
        )}
        <p className="lugar__donde">{donde}</p>
        {c.hace.length > 0 && (
          <p className="lugar__hace">
            {verbo} {listaEnProsa(c.hace.map(enFrase))}.
          </p>
        )}
        <div className="lugar__acciones">
          <a className="btn btn--wa" href={linkWhatsApp(c.whatsapp, mensaje)} target="_blank" rel="noopener noreferrer">
            <IconoWhatsApp />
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
