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
      .select("slug, nombre, rubro, orden, tratamientos(slug, nombre, palabras, orden, activo)")
      .order("orden"),
  ]);
  if (rubros.error) throw rubros.error;
  if (categorias.error) throw categorias.error;

  const cats: Categoria[] = categorias.data.map((c) => ({
    slug: c.slug,
    nombre: c.nombre,
    rubro: c.rubro as RubroSlug,
    opciones: [...c.tratamientos]
      .filter((t) => t.activo)
      .sort((a, b) => a.orden - b.orden)
      .map((t) => ({ slug: t.slug, nombre: t.nombre, palabras: t.palabras })),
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
