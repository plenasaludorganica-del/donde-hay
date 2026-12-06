import "server-only";
import { headers } from "next/headers";
import { CLAVE_MIN } from "@/lib/centro-datos";
import { SITIO_URL } from "@/lib/sitio";
import { supabaseSesion } from "@/lib/supabase/sesion";

/** Dirección del sitio para los links de los mails (la de esta visita, o la configurada). */
export async function origen() {
  const o = (await headers()).get("origin");
  return o && /^https?:\/\/[^/]+$/.test(o) ? o : SITIO_URL;
}

/** Crea la cuenta y manda el mail para confirmarla. Lo usa también el alta de /sumate. */
export async function crearCuentaLocal(email: string, clave: string): Promise<{ ok: boolean; texto: string }> {
  const db = await supabaseSesion();
  const { data, error } = await db.auth.signUp({
    email,
    password: clave,
    options: { emailRedirectTo: `${await origen()}/mi-local/auth?siguiente=/mi-local` },
  });
  if (error) {
    if (error.code === "weak_password") {
      return { ok: false, texto: `Elegí una contraseña más difícil, de al menos ${CLAVE_MIN} letras o números.` };
    }
    if (error.code === "user_already_exists" || error.code === "email_exists") {
      return { ok: false, texto: "Ya hay una cuenta con ese mail. Entrá con tu contraseña o usá “Olvidé mi contraseña”." };
    }
    return { ok: false, texto: "No pudimos mandarte el mail para activar la cuenta. Probá de nuevo en un rato." };
  }
  // Supabase no avisa si el mail ya tenía cuenta (para no revelarlo): llega sin identidades
  if (data.user && data.user.identities?.length === 0) {
    return { ok: false, texto: "Ya hay una cuenta con ese mail. Entrá con tu contraseña o usá “Olvidé mi contraseña”." };
  }
  if (data.session) return { ok: true, texto: "Listo, ya tenés tu cuenta." };
  return {
    ok: true,
    texto: `Te mandamos un mail a ${email}. Abrí el link que dice “Confirmar” y después entrá con tu mail y tu contraseña. Si no lo ves, fijate en spam.`,
  };
}

