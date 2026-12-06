import "server-only";
import type { supabaseSesion } from "./supabase/sesion";

type Db = Awaited<ReturnType<typeof supabaseSesion>>;

/** slug → nombre de opciones y categorías (incluye las apagadas), para mostrar lo buscado. */
export async function nombresDeTerminos(db: Db) {
  const [t, c] = await Promise.all([db.from("tratamientos").select("slug, nombre"), db.from("categorias").select("slug, nombre")]);
  return new Map([...(c.data ?? []), ...(t.data ?? [])].map((x) => [x.slug, x.nombre]));
}
