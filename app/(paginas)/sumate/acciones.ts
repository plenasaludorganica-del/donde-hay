"use server";

import type { RespuestaEnvio } from "@/components/centro/FormCentro";
import { slugDe, validarCentro, type DatosCentro } from "@/lib/centro-datos";
import { obtenerLocalidades } from "@/lib/datos";
import { supabasePublico } from "@/lib/supabase/servidor";

/**
 * Alta pública de un centro. Sin sesión: la base valida otra vez todo en sumar_centro y
 * deja el centro "pendiente" hasta que la admin lo apruebe.
 */
export async function enviarAlta(
  input: DatosCentro,
  extra: { consentimiento: boolean; web: string },
): Promise<RespuestaEnvio> {
  // la trampa para robots: respondemos como si nada
  if (typeof extra?.web === "string" && extra.web.trim() !== "") return { ok: true };
  if (extra?.consentimiento !== true) {
    return { ok: false, error: "Para publicar el centro necesitamos que aceptes que mostremos estos datos.", campo: "consentimiento" };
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
    },
  });
  if (error) {
    return {
      ok: false,
      error: error.code === "22023" ? error.message : "No pudimos guardar el centro. Probá de nuevo en un ratito.",
    };
  }
  return { ok: true };
}
