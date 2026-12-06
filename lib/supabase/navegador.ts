"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "./tipos-db";

let cliente: ReturnType<typeof createBrowserClient<Database>> | null = null;

/**
 * Cliente de Supabase en el navegador (clave publicable). Se usa solo para subir las fotos
 * directo a Storage: las políticas dejan subir únicamente a pendientes/<uuid>/<0-3>.(webp|jpg).
 * Si la admin está logueada, usa su sesión (la cookie la comparte con el servidor).
 */
export function supabaseNavegador() {
  if (!cliente) {
    cliente = createBrowserClient<Database>(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    );
  }
  return cliente;
}
