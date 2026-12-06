import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Database } from "./tipos-db";

/** Cliente con la sesión de la admin (cookies). Lo que puede hacer lo deciden las políticas RLS. */
export async function supabaseSesion() {
  const almacen = await cookies();
  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => almacen.getAll(),
        setAll: (lista) => {
          try {
            lista.forEach(({ name, value, options }) => almacen.set(name, value, options));
          } catch {
            // desde un componente de servidor no se pueden escribir cookies: las renueva proxy.ts
          }
        },
      },
    },
  );
}

export type Admin = { id: string; email: string };

/** La admin logueada, o null. Verifica el token y que esté en la tabla admins. */
export async function obtenerAdmin(): Promise<Admin | null> {
  const db = await supabaseSesion();
  const { data } = await db.auth.getClaims();
  const id = data?.claims?.sub;
  if (!id) return null;
  const { data: fila } = await db.from("admins").select("user_id").eq("user_id", id).maybeSingle();
  if (!fila) return null;
  return { id, email: typeof data.claims.email === "string" ? data.claims.email : "" };
}

/** Para páginas y acciones del panel: si no es la admin, al login. */
export async function exigirAdmin() {
  const admin = await obtenerAdmin();
  if (!admin) redirect("/admin/ingresar");
  return { admin, db: await supabaseSesion() };
}

/* ------------------------------------------------------------ cuentas de los locales */

export type Cuenta = { id: string; email: string };

/** La persona logueada (dueña de un local o la admin), o null. */
export async function obtenerCuenta(): Promise<Cuenta | null> {
  const db = await supabaseSesion();
  const { data } = await db.auth.getClaims();
  const id = data?.claims?.sub;
  if (!id) return null;
  return { id, email: typeof data.claims.email === "string" ? data.claims.email : "" };
}

/** Para Mi local: si no entró, al login de los locales. */
export async function exigirCuenta() {
  const cuenta = await obtenerCuenta();
  if (!cuenta) redirect("/mi-local/ingresar");
  return { cuenta, db: await supabaseSesion() };
}
