import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { supabasePublico } from "./supabase/servidor";
import type { FichaCentro, PaginaSeo } from "./tipos";

// Todo lo que leen las páginas para buscadores queda cacheado: se arma una vez y se sirve
// estático. Cuando la admin apruebe o edite un centro, se invalida la etiqueta "centros".

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const esSlug = (s: string) => s.length <= 80 && SLUG.test(s);

export type Combinacion = { termino: string; localidad: string; actualizado: string };

/** Las combinaciones tratamiento + localidad con al menos un centro aprobado en esa localidad. */
export async function obtenerCombinaciones(): Promise<Combinacion[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("centros");

  const { data, error } = await supabasePublico().rpc("paginas_seo");
  if (error) throw error;
  return data ?? [];
}

export async function obtenerCentrosPublicados(): Promise<Array<{ slug: string; actualizado: string }>> {
  "use cache";
  cacheLife("hours");
  cacheTag("centros");

  const { data, error } = await supabasePublico().rpc("centros_seo");
  if (error) throw error;
  return data ?? [];
}

export async function obtenerPagina(termino: string, localidad: string): Promise<PaginaSeo | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("centros", `pagina-${termino}-${localidad}`);

  if (!esSlug(termino) || !esSlug(localidad)) return null;
  const { data, error } = await supabasePublico().rpc("pagina_seo", { p_termino: termino, p_localidad: localidad });
  if (error) throw error;
  return (data as PaginaSeo | null) ?? null;
}

export async function obtenerFicha(slug: string): Promise<FichaCentro | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("centros", `centro-${slug}`);

  if (!esSlug(slug)) return null;
  const { data, error } = await supabasePublico().rpc("ficha_centro", { p_slug: slug });
  if (error) throw error;
  return (data as FichaCentro | null) ?? null;
}
