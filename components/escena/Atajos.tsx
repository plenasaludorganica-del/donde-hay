"use client";

import { pedirEleccion } from "./estado";

type Item = { slug: string; nombre: string; detalle?: string };

/** Accesos directos del inicio: suman la categoría al buscador y te llevan ahí. */
export function Atajos({ items }: { items: Item[] }) {
  return (
    <ul className="atajos" aria-label="Búsquedas rápidas">
      {items.map((i) => (
        <li key={i.slug}>
          <button type="button" className="atajo" onClick={() => pedirEleccion(i.slug)}>
            {i.nombre}
          </button>
        </li>
      ))}
    </ul>
  );
}

/** Índice editorial de todo lo que se puede buscar: cada fila suma su categoría al buscador. */
export function Indice({ items }: { items: Item[] }) {
  return (
    <ul className="indice__lista">
      {items.map((i, n) => (
        <li key={i.slug} className="indice__item">
          <button type="button" className="indice__boton" onClick={() => pedirEleccion(i.slug)}>
            <span className="indice__nombre" data-drift={n % 2 ? 4 : -4}>
              {i.nombre}
            </span>
            {i.detalle && <span className="indice__detalle">{i.detalle}</span>}
            <span className="sr-only">: sumar a tu búsqueda</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
