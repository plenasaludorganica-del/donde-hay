import type { Herramienta } from "@/lib/datos";
import { urlFoto } from "@/lib/fotos";

/**
 * Publicidad de las apps pagas para los centros (turnero, agenda…), presentada como
 * recomendaciones. Dónde Hay es gratis: esto aparece solo donde miran los dueños de centros.
 * Si no hay ninguna cargada, no se ve.
 */
export function Herramientas({
  herramientas,
  titulo = "Recomendados para tu centro",
  bajada = "Servicios pensados para centros de estética y salones: turnos, insumos, equipos y más.",
}: {
  herramientas: Herramienta[];
  titulo?: string;
  bajada?: string;
}) {
  if (herramientas.length === 0) return null;
  return (
    <section className="herramientas" id="herramientas" aria-labelledby="herramientas-titulo">
      <h2 id="herramientas-titulo" className="herramientas__titulo">
        {titulo}
      </h2>
      {bajada && <p className="herramientas__bajada">{bajada}</p>}
      <ul className="herramientas__lista">
        {herramientas.map((h) => (
          <li key={h.id} className="herramienta">
            {h.imagen && (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="herramienta__imagen" src={urlFoto(h.imagen)} alt="" loading="lazy" decoding="async" />
            )}
            <div className="herramienta__cuerpo">
              <h3 className="herramienta__nombre">{h.nombre}</h3>
              <p className="herramienta__texto">{h.texto}</p>
              <a className="btn btn--linea herramienta__boton" href={h.url} target="_blank" rel="noopener">
                {h.boton || `Conocer ${h.nombre}`}
                <span className="sr-only"> (se abre en otra pestaña)</span>
              </a>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
