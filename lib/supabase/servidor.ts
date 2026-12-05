import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./tipos-db";

/**
 * Cliente público de Supabase para el servidor: usa la clave publicable, así que solo puede
 * lo que permiten las políticas RLS (leer lo aprobado y llamar a las funciones públicas).
 */
export function supabasePublico() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    throw new Error("Faltan NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY en .env.local");
  }
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
