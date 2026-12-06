import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { supabasePublico } from "./supabase/servidor";
import type { Categoria, Localidad, Provincia, Rubro, RubroSlug } from "./tipos";

const ordenAlfabetico = new Intl.Collator("es", { sensitivity: "base", numeric: true });

/** Rubros > categorías > opciones activas, en el orden que define la admin. */
export async function obtenerCatalogo(): Promise<Rubro[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalogo");

  const db = supabasePublico();
  const [rubros, categorias] = await Promise.all([
    db.from("rubros").select("slug, nombre, bajada").order("orden"),
    db
      .from("categorias")
      .select("id, slug, nombre, rubro, orden, tratamientos(slug, nombre, palabras, orden, activo, tambien_en)")
      .order("orden"),
  ]);
  if (rubros.error) throw rubros.error;
  if (categorias.error) throw categorias.error;

  type Fila = (typeof categorias.data)[number]["tratamientos"][number];
  const opcion = (t: Fila, prestada = false) => ({
    slug: t.slug,
    nombre: t.nombre,
    palabras: t.palabras,
    ...(prestada ? { prestada: true } : {}),
  });
  // opciones de otra categoría que también se muestran en esta (van primero, en su orden)
  const prestadas = new Map<number, Fila[]>();
  for (const c of categorias.data) {
    for (const t of c.tratamientos) {
      if (!t.activo) continue;
      for (const id of t.tambien_en ?? []) prestadas.set(id, [...(prestadas.get(id) ?? []), t]);
    }
  }

  const porOrden = (a: Fila, b: Fila) => a.orden - b.orden;
  const cats: Categoria[] = categorias.data.map((c) => ({
    slug: c.slug,
    nombre: c.nombre,
    rubro: c.rubro as RubroSlug,
    opciones: [
      ...[...(prestadas.get(c.id) ?? [])].sort(porOrden).map((t) => opcion(t, true)),
      ...c.tratamientos.filter((t) => t.activo).sort(porOrden).map((t) => opcion(t)),
    ],
  }));

  return rubros.data.map((r) => ({
    slug: r.slug as RubroSlug,
    nombre: r.nombre,
    bajada: r.bajada,
    categorias: cats.filter((c) => c.rubro === r.slug && c.opciones.length > 0),
  }));
}

export async function obtenerProvincias(): Promise<Provincia[]> {
  "use cache";
  cacheLife("days");
  cacheTag("geografia");

  const { data, error } = await supabasePublico().from("provincias").select("id, slug, nombre, lat, lng").order("orden");
  if (error) throw error;
  return [...data].sort((a, b) => ordenAlfabetico.compare(a.nombre, b.nombre));
}

export async function obtenerLocalidades(provinciaId: number): Promise<Localidad[]> {
  "use cache";
  cacheLife("days");
  cacheTag("geografia");

  const { data, error } = await supabasePublico()
    .from("localidades")
    .select("id, slug, nombre, lat, lng")
    .eq("provincia_id", provinciaId)
    .limit(1000);
  if (error) throw error;
  return [...data].sort((a, b) => ordenAlfabetico.compare(a.nombre, b.nombre));
}

export type Novedad = {
  id: number;
  titulo: string;
  texto: string;
  fuente: string;
  fuente_url: string | null;
  buscar: string | null;
  fecha: string;
};

/** Las últimas novedades publicadas para la portada (las carga la admin; se refrescan al guardar). */
export async function obtenerNovedades(): Promise<Novedad[]> {
  "use cache";
  cacheLife("days");
  cacheTag("novedades");

  const { data, error } = await supabasePublico()
    .from("novedades")
    .select("id, titulo, texto, fuente, fuente_url, buscar, fecha")
    .eq("publicada", true)
    .order("fecha", { ascending: false })
    .order("id", { ascending: false })
    .limit(4);
  if (error) throw error;
  return data;
}

/** Las apps pagas para los centros (turnero, agenda…), para mostrarlas como publicidad. */
export type Herramienta = {
  id: number;
  nombre: string;
  texto: string;
  url: string;
  boton: string | null;
  imagen: string | null;
};

export async function obtenerHerramientas(): Promise<Herramienta[]> {
  "use cache";
  cacheLife("days");
  cacheTag("herramientas");

  const { data, error } = await supabasePublico()
    .from("herramientas")
    .select("id, nombre, texto, url, boton, imagen")
    .eq("publicada", true)
    .order("orden")
    .order("id");
  if (error) throw error;
  return data;
}
