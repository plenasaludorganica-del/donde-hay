import "server-only";
import type { supabaseSesion } from "./supabase/sesion";

type Db = Awaited<ReturnType<typeof supabaseSesion>>;

/** slug → nombre de opciones y categorías (incluye las apagadas), para mostrar lo buscado. */
export async function nombresDeTerminos(db: Db) {
  const [t, c] = await Promise.all([db.from("tratamientos").select("slug, nombre"), db.from("categorias").select("slug, nombre")]);
  return new Map([...(c.data ?? []), ...(t.data ?? [])].map((x) => [x.slug, x.nombre]));
}

export async function obtenerListaEspera(db: Db, soloSinAvisar: boolean) {
  let q = db
    .from("lista_espera")
    .select("id, nombre, whatsapp, terminos, avisado, creado_en, localidades(nombre), provincias(nombre)")
    .order("creado_en", { ascending: false })
    .limit(2000);
  if (soloSinAvisar) q = q.eq("avisado", false);
  const { data, error } = await q;
  if (error) throw error;
  return data;
}
