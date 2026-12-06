"use server";

import type { ExtraEnvio, RespuestaEnvio } from "@/components/centro/FormCentro";
import { CLAVE_MIN, MAIL, slugDe, validarCentro, type DatosCentro } from "@/lib/centro-datos";
import { crearCuentaLocal } from "@/lib/cuentas";
import { obtenerLocalidades } from "@/lib/datos";
import { supabasePublico } from "@/lib/supabase/servidor";

/**
 * Alta pública de un centro. Sin sesión: la base valida otra vez todo en sumar_centro y
 * deja el centro "pendiente" hasta que la admin lo apruebe. Con el mail y la contraseña se
 * crea la cuenta de Mi local (si el mail falla, el centro igual queda guardado).
 */
export async function enviarAlta(input: DatosCentro, extra: ExtraEnvio): Promise<RespuestaEnvio> {
  // la trampa para robots: respondemos como si nada
  if (typeof extra?.web === "string" && extra.web.trim() !== "") return { ok: true };
  if (extra?.consentimiento !== true) {
    return { ok: false, error: "Para publicar el centro necesitamos que aceptes que mostremos estos datos.", campo: "consentimiento" };
  }

  const email = typeof extra.email === "string" ? extra.email.trim().toLowerCase() : "";
  const clave = typeof extra.clave === "string" ? extra.clave : "";
  if (!MAIL.test(email) || email.length > 254) {
    return { ok: false, error: "Dejanos tu mail: con ese mail entrás después a Mi local.", campo: "email" };
  }
  if (clave.length < CLAVE_MIN) {
    return { ok: false, error: `Creá una contraseña de al menos ${CLAVE_MIN} letras o números.`, campo: "clave" };
  }

  const v = validarCentro(input);
  if (!v.ok) return v;
  const c = v.datos;

  const localidad = (await obtenerLocalidades(input.provinciaId as number).catch(() => [])).find((l) => l.id === c.localidadId);
  if (!localidad) return { ok: false, error: "Elegí la provincia y la localidad.", campo: "localidadId" };

  const { error } = await supabasePublico().rpc("sumar_centro", {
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
      slug: slugDe(c.nombre, localidad.slug),
      email,
    },
  });
  if (error) {
    return {
      ok: false,
      error: error.code === "22023" ? error.message : "No pudimos guardar el centro. Probá de nuevo en un ratito.",
    };
  }

  const cuenta = await crearCuentaLocal(email, clave).catch(() => null);
  if (cuenta?.ok) return { ok: true, mensaje: cuenta.texto };
  if (cuenta?.texto.startsWith("Ya hay una cuenta")) {
    return { ok: true, mensaje: "Ya tenías una cuenta con ese mail: entrá a Mi local con tu contraseña de siempre y lo vas a ver ahí." };
  }
  return {
    ok: true,
    mensaje:
      "No pudimos mandarte el mail para activar tu cuenta. Cuando quieras, entrá a Mi local y tocá “Creá tu cuenta” con el mismo mail.",
  };
}
