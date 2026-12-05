"use server";

import { obtenerLocalidades } from "@/lib/datos";
import { supabasePublico } from "@/lib/supabase/servidor";
import type { Localidad, LugarCercano, Resultado } from "@/lib/tipos";

// Estas funciones son públicas a propósito (no hay sesión): validan todo lo que reciben
// y la base solo deja hacer lo que permiten las políticas y las funciones públicas.

type Ok<T> = { ok: true; data: T };
type Falla = { ok: false; error: string };

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const esEntero = (n: unknown): n is number => typeof n === "number" && Number.isInteger(n) && n > 0;
const enArgentina = (lat: unknown, lng: unknown) =>
  typeof lat === "number" && typeof lng === "number" && lat >= -56 && lat <= -21 && lng >= -74 && lng <= -53;

function terminosValidos(terminos: unknown): string[] | null {
  if (!Array.isArray(terminos) || terminos.length === 0 || terminos.length > 30) return null;
  const limpios = [...new Set(terminos)].filter((t): t is string => typeof t === "string" && t.length <= 80 && SLUG.test(t));
  return limpios.length === terminos.length ? limpios : null;
}

const NO_SE_PUDO = "No pudimos buscar ahora. Probá de nuevo en un ratito.";

export async function buscar(input: {
  terminos: string[];
  localidadId?: number | null;
  lat?: number | null;
  lng?: number | null;
}): Promise<Ok<Resultado> | Falla> {
  const terminos = terminosValidos(input?.terminos);
  if (!terminos) return { ok: false, error: "Elegí al menos una opción." };

  const localidadId = esEntero(input.localidadId) ? input.localidadId : undefined;
  const conCoords = enArgentina(input.lat, input.lng);
  if (!localidadId && !conCoords) return { ok: false, error: "Contanos dónde estás." };

  const { data, error } = await supabasePublico().rpc("buscar_centros", {
    p_terminos: terminos,
    p_localidad_id: localidadId,
    p_lat: conCoords ? (input.lat as number) : undefined,
    p_lng: conCoords ? (input.lng as number) : undefined,
  });
  if (error) {
    // los errores de validación de la base vienen con un mensaje pensado para mostrar
    return { ok: false, error: error.code === "22023" ? error.message : NO_SE_PUDO };
  }
  return { ok: true, data: data as unknown as Resultado };
}

export async function localidadesDe(provinciaId: number): Promise<Ok<Localidad[]> | Falla> {
  if (!esEntero(provinciaId)) return { ok: false, error: "Elegí una provincia." };
  try {
    return { ok: true, data: await obtenerLocalidades(provinciaId) };
  } catch {
    return { ok: false, error: "No pudimos cargar las localidades." };
  }
}

export async function lugarCercano(lat: number, lng: number): Promise<Ok<LugarCercano> | Falla> {
  if (!enArgentina(lat, lng)) {
    return { ok: false, error: "Por ahora buscamos solo en Argentina. Elegí tu provincia y localidad." };
  }
  const { data, error } = await supabasePublico().rpc("localidad_cercana", { p_lat: lat, p_lng: lng });
  const l = data?.[0];
  if (error || !l) return { ok: false, error: "No pudimos ubicarte. Elegí tu provincia y localidad." };
  return {
    ok: true,
    data: { id: l.id, slug: l.slug, nombre: l.nombre, provincia: { id: l.provincia_id, slug: l.provincia_slug, nombre: l.provincia_nombre } },
  };
}

export async function sumarseListaEspera(input: {
  nombre: string;
  whatsapp: string;
  terminos: string[];
  localidadId: number;
}): Promise<Ok<null> | Falla> {
  const terminos = terminosValidos(input?.terminos) ?? [];
  const nombre = typeof input?.nombre === "string" ? input.nombre.trim().slice(0, 80) : "";
  const whatsapp = typeof input?.whatsapp === "string" ? input.whatsapp.replace(/[^0-9]/g, "") : "";
  if (!nombre) return { ok: false, error: "Contanos tu nombre." };
  if (whatsapp.length < 8 || whatsapp.length > 15) return { ok: false, error: "Revisá el número de WhatsApp." };
  if (!esEntero(input.localidadId)) return { ok: false, error: "Falta tu localidad." };

  const { error } = await supabasePublico().rpc("sumarse_lista_espera", {
    p_nombre: nombre,
    p_whatsapp: whatsapp,
    p_terminos: terminos,
    p_localidad_id: input.localidadId,
  });
  if (error) return { ok: false, error: error.code === "22023" ? error.message : "No pudimos anotarte. Probá de nuevo." };
  return { ok: true, data: null };
}
