"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import type { RespuestaEnvio } from "@/components/centro/FormCentro";
import { CLAVE_MIN, MAIL, validarCentro, type DatosCentro } from "@/lib/centro-datos";
import { crearCuentaLocal, origen } from "@/lib/cuentas";
import { obtenerLocalidades } from "@/lib/datos";
import { BUCKET_FOTOS } from "@/lib/fotos";
import { exigirCuenta, supabaseSesion } from "@/lib/supabase/sesion";

// Mi local: el panel de cada centro. Entran siempre con mail y contraseña.
// La base controla que cada cuenta toque solo sus centros (guardar_mi_centro, borrar_mi_centro).

const UUID = /^[0-9a-f-]{36}$/;

export type Aviso = { ok: boolean; texto: string } | null;

/* ------------------------------------------------------------------ entrar */

export async function ingresarLocal(_prev: Aviso, form: FormData): Promise<Aviso> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const clave = String(form.get("clave") ?? "");
  if (!email || !clave) return { ok: false, texto: "Completá el mail y la contraseña." };

  const db = await supabaseSesion();
  const { error } = await db.auth.signInWithPassword({ email, password: clave });
  if (error) {
    if (error.code === "email_not_confirmed") {
      return {
        ok: false,
        texto: "Todavía no confirmaste tu mail. Buscá el mail de Dónde Hay (fijate también en spam) y abrí el link.",
      };
    }
    return { ok: false, texto: "El mail o la contraseña no coinciden." };
  }
  redirect("/mi-local");
}

export async function salirLocal() {
  const db = await supabaseSesion();
  await db.auth.signOut();
  redirect("/mi-local/ingresar");
}

/* ------------------------------------------------------------------ cuenta */

export async function crearCuenta(_prev: Aviso, form: FormData): Promise<Aviso> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const clave = String(form.get("clave") ?? "");
  if (!MAIL.test(email) || email.length > 254) return { ok: false, texto: "Revisá el mail." };
  if (clave.length < CLAVE_MIN) return { ok: false, texto: `La contraseña tiene que tener al menos ${CLAVE_MIN} letras o números.` };
  const r = await crearCuentaLocal(email, clave);
  if (r.ok && r.texto.startsWith("Listo")) redirect("/mi-local");
  return r;
}

export async function olvideClave(_prev: Aviso, form: FormData): Promise<Aviso> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (!MAIL.test(email)) return { ok: false, texto: "Revisá el mail." };
  const db = await supabaseSesion();
  const { error } = await db.auth.resetPasswordForEmail(email, {
    redirectTo: `${await origen()}/mi-local/auth?siguiente=/mi-local/nueva-clave`,
  });
  if (error?.code === "over_email_send_rate_limit") {
    return { ok: false, texto: "Ya te mandamos un mail hace poquito. Esperá unos minutos y probá de nuevo." };
  }
  // haya cuenta o no, la respuesta es la misma (así nadie averigua qué mails están anotados)
  return {
    ok: true,
    texto: `Si hay una cuenta con ${email}, te llega un mail con un link para crear una contraseña nueva. Fijate también en spam.`,
  };
}

export async function nuevaClave(_prev: Aviso, form: FormData): Promise<Aviso> {
  const clave = String(form.get("clave") ?? "");
  if (clave.length < CLAVE_MIN) return { ok: false, texto: `La contraseña tiene que tener al menos ${CLAVE_MIN} letras o números.` };
  const { db } = await exigirCuenta();
  const { error } = await db.auth.updateUser({ password: clave });
  if (error) {
    if (error.code === "same_password") return { ok: false, texto: "Es la misma contraseña que ya tenías. Elegí otra." };
    if (error.code === "weak_password") return { ok: false, texto: "Elegí una contraseña más difícil." };
    return { ok: false, texto: "No pudimos cambiar la contraseña. Pedí un link nuevo y probá otra vez." };
  }
  redirect("/mi-local?aviso=clave");
}

/* ------------------------------------------------------------------ el centro */

export async function guardarMiCentro(id: string, input: DatosCentro): Promise<RespuestaEnvio> {
  if (!UUID.test(id)) return { ok: false, error: "No encontramos tu centro." };
  const { db } = await exigirCuenta();
  const v = validarCentro(input);
  if (!v.ok) return v;
  const c = v.datos;

  const localidad = (await obtenerLocalidades(input.provinciaId as number).catch(() => [])).find((l) => l.id === c.localidadId);
  if (!localidad) return { ok: false, error: "Elegí la provincia y la localidad.", campo: "localidadId" };

  const { data: sacadas, error } = await db.rpc("guardar_mi_centro", {
    p_id: id,
    p: {
      nombre: c.nombre,
      profesional: c.profesional,
      whatsapp: c.whatsapp,
      instagram: c.instagram,
      direccion: c.direccion,
      descripcion: c.descripcion,
      localidad_id: c.localidadId,
      lat: c.lat,
      lng: c.lng,
      horarios: c.horarios,
      fotos: c.fotos,
      tratamientos: c.tratamientos,
    },
  });
  if (error) {
    return { ok: false, error: error.code === "22023" ? error.message : "No pudimos guardar. Probá de nuevo en un ratito." };
  }
  if (sacadas?.length) await db.storage.from(BUCKET_FOTOS).remove(sacadas);
  updateTag("centros");
  return { ok: true, mensaje: "Guardado. Los cambios ya están en tu ficha." };
}

export async function borrarMiCentro(id: string) {
  if (!UUID.test(id)) return;
  const { db } = await exigirCuenta();
  const { data: fotos, error } = await db.rpc("borrar_mi_centro", { p_id: id });
  if (error) throw new Error("No pudimos sacar el centro. Probá de nuevo.");
  if (fotos?.length) await db.storage.from(BUCKET_FOTOS).remove(fotos);
  updateTag("centros");
  redirect("/mi-local?aviso=borrado");
}
