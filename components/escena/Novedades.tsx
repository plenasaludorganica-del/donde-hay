import type { Novedad } from "@/lib/datos";
import { BotonBuscar } from "./Atajos";

const FECHA = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

function fecha(iso: string) {
  return FECHA.format(new Date(`${iso}T00:00:00Z`));
}

/**
 * Novedades de la portada: la más nueva grande, las anteriores en una lista corta.
 * Las carga la admin desde el panel; si no hay ninguna publicada, la sección no aparece.
 */
export function Novedades({ novedades, categorias }: { novedades: Novedad[]; categorias: Map<string, string> }) {
  if (novedades.length === 0) return null;
  const [principal, ...resto] = novedades;

  return (
    <section className="novedades" aria-labelledby="novedades-titulo">
      <h2 id="novedades-titulo" className="novedades__kicker">
        Novedades
      </h2>

      <article className="novedad">
        <p className="novedad__fecha">
          <time dateTime={principal.fecha}>{fecha(principal.fecha)}</time>
        </p>
        <h3 className="novedad__titulo">{principal.titulo}</h3>
        <p className="novedad__texto">{principal.texto}</p>
        <Pie n={principal} categorias={categorias} />
      </article>

      {resto.length > 0 && (
        <ul className="novedades__anteriores">
          {resto.map((n) => (
            <li key={n.id}>
              <article className="novedad novedad--chica">
                <p className="novedad__fecha">
                  <time dateTime={n.fecha}>{fecha(n.fecha)}</time>
                </p>
                <h3 className="novedad__titulo">{n.titulo}</h3>
                <p className="novedad__texto">{n.texto}</p>
                <Pie n={n} categorias={categorias} />
              </article>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Pie({ n, categorias }: { n: Novedad; categorias: Map<string, string> }) {
  const categoria = n.buscar ? categorias.get(n.buscar) : undefined;
  if (!n.fuente && !categoria) return null;
  return (
    <div className="novedad__pie">
      {n.fuente && (
        <p className="novedad__fuente">
          Fuente:{" "}
          {n.fuente_url ? (
            <a href={n.fuente_url} target="_blank" rel="noopener noreferrer">
              {n.fuente}
            </a>
          ) : (
            n.fuente
          )}
        </p>
      )}
      {categoria && n.buscar && (
        <BotonBuscar slug={n.buscar} className="nota__boton novedad__boton">
          Buscar {categoria.toLowerCase()}
        </BotonBuscar>
      )}
    </div>
  );
}
