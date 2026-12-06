import { enFrase, listaEnProsa, normalizar } from "@/lib/texto";
import type { Rubro, RubroSlug } from "@/lib/tipos";

export type Entrada = {
  slug: string;
  nombre: string;
  rubro: RubroSlug;
  esCategoria: boolean;
  /** categoría a la que pertenece (o ella misma) */
  categoria: string;
  /** texto normalizado para el filtro */
  claves: string;
};

export type Indice = Map<string, Entrada>;

export function indexar(catalogo: Rubro[]): Indice {
  const indice: Indice = new Map();
  for (const r of catalogo) {
    for (const c of r.categorias) {
      indice.set(c.slug, {
        slug: c.slug,
        nombre: c.nombre,
        rubro: r.slug,
        esCategoria: true,
        categoria: c.slug,
        claves: normalizar(c.nombre),
      });
      for (const o of c.opciones) {
        // una opción que se muestra en dos categorías se indexa con la suya propia
        if (o.prestada) continue;
        indice.set(o.slug, {
          slug: o.slug,
          nombre: o.nombre,
          rubro: r.slug,
          esCategoria: false,
          categoria: c.slug,
          claves: normalizar(`${o.nombre} ${o.palabras} ${c.nombre}`),
        });
      }
    }
  }
  for (const r of catalogo) {
    for (const c of r.categorias) {
      for (const o of c.opciones) {
        const e = o.prestada ? indice.get(o.slug) : undefined;
        if (e) e.claves += ` ${normalizar(c.nombre)}`;
      }
    }
  }
  return indice;
}

/** Cómo se lee cada elección dentro de una frase. */
export function enProsa(e: Entrada) {
  return e.esCategoria ? `todo en ${enFrase(e.nombre)}` : enFrase(e.nombre);
}

export function resumen(slugs: string[], indice: Indice) {
  const items = slugs.map((s) => indice.get(s)).filter((e): e is Entrada => !!e);
  return items.length ? `Elegiste ${listaEnProsa(items.map(enProsa))}.` : "";
}

/** Separa en servicios y productos, con el nombre listo para el mensaje de WhatsApp. */
export function paraMensaje(slugs: string[], indice: Indice) {
  const servicios: string[] = [];
  const productos: string[] = [];
  for (const s of slugs) {
    const e = indice.get(s);
    if (!e) continue;
    (e.rubro === "productos" ? productos : servicios).push(enFrase(e.nombre));
  }
  return { servicios, productos };
}
