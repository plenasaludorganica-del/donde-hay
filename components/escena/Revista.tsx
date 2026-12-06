/* eslint-disable @next/next/no-img-element -- las fotos ya van optimizadas a mano en public/fotos */
import { BotonBuscar } from "./Atajos";

export type Nota = {
  slug: string;
  numero: string;
  seccion: string;
  titulo: string;
  bajada: string;
  foto: string;
  /** qué parte de la foto queda a la vista al recortarla (object-position) */
  encuadre?: string;
  alt: string;
  boton: string;
};

/**
 * Las notas de la revista: fotos grandes de bordes esfumados, con su título. En escritorio corren de
 * costado mientras se baja (useLabMotion, [data-revista]); en el celular van una debajo de otra.
 */
export function Revista({ notas }: { notas: Nota[] }) {
  return (
    <section className="revista" data-revista aria-labelledby="revista-titulo">
      <div className="revista__pista" data-revista-pista>
        <header className="revista__portadilla">
          <p className="revista__kicker">Edición Argentina</p>
          <h2 id="revista-titulo" className="revista__titulo">
            Todo lo que te querés hacer, <em>cerca tuyo</em>
          </h2>
          <p className="revista__bajada">Elegí por dónde empezar. Te mostramos quién lo hace en tu zona.</p>
        </header>
        {notas.map((n) => (
          <article key={n.slug} className="nota" data-nota data-rv>
            <figure className="nota__foto" data-zoom>
              <img src={n.foto} alt={n.alt} loading="lazy" decoding="async" style={{ objectPosition: n.encuadre }} />
            </figure>
            <div className="nota__texto" data-nota-texto>
              <p className="nota__numero">
                Nº {n.numero} <span>· {n.seccion}</span>
              </p>
              <h3 className="nota__titulo">{n.titulo}</h3>
              <p className="nota__bajada">{n.bajada}</p>
              <BotonBuscar slug={n.slug} className="nota__boton">
                {n.boton}
              </BotonBuscar>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
