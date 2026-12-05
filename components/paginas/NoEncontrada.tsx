import Link from "next/link";

/** Contenido del 404 (sin marco: lo pone quien lo usa). */
export function NoEncontrada() {
  return (
    <>
      <section className="cabecera">
        <p className="cabecera__antetitulo">Error 404</p>
        <h1 className="cabecera__titulo">Acá no hay nada.</h1>
        <p className="cabecera__bajada">
          Puede que esa búsqueda todavía no tenga lugares cargados en esa zona. Probá con el buscador: elegí lo que
          necesitás y te mostramos dónde hay, cerca tuyo.
        </p>
      </section>
      <section className="llamado">
        <h2 className="llamado__titulo">Buscá lo que necesitás</h2>
        <p>Tratamientos, servicios y productos de belleza.</p>
        <Link prefetch={false} className="btn btn--oro" href="/#buscador">
          Ir al buscador
        </Link>
      </section>
    </>
  );
}
