import { MAX_FOTOS, RUTA_FOTO } from "./fotos";

/**
 * Datos del formulario de un centro (alta pública y edición en el panel) y su validación.
 * Corre igual en el navegador (para avisar antes de subir fotos) y en el servidor
 * (que es el que manda). La base vuelve a validar todo en sumar_centro.
 */

export const DIAS = [
  ["lunes", "Lunes"],
  ["martes", "Martes"],
  ["miercoles", "Miércoles"],
  ["jueves", "Jueves"],
  ["viernes", "Viernes"],
  ["sabado", "Sábado"],
  ["domingo", "Domingo"],
] as const;
export type Dia = (typeof DIAS)[number][0];

export type DatosCentro = {
  nombre: string;
  profesional: string;
  /** código de área y número; se aceptan con 0, 15, espacios o guiones */
  area: string;
  numero: string;
  instagram: string;
  provinciaId: number | null;
  localidadId: number | null;
  direccion: string;
  lat: number | null;
  lng: number | null;
  tratamientos: string[];
  horarios: Partial<Record<Dia, string>>;
  /** rutas ya subidas a Storage */
  fotos: string[];
  descripcion: string;
};

export type CentroLimpio = {
  nombre: string;
  profesional: string | null;
  whatsapp: string;
  instagram: string | null;
  localidadId: number;
  direccion: string;
  lat: number;
  lng: number;
  tratamientos: string[];
  horarios: Partial<Record<Dia, string>>;
  fotos: string[];
  descripcion: string | null;
};

export type Campo = keyof DatosCentro | "consentimiento" | "email" | "clave";
export type Validacion = { ok: true; datos: CentroLimpio } | { ok: false; error: string; campo: Campo };

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const texto = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max + 1) : "");

/** "0351 15-555-1234" → "5493515551234" (formato de wa.me). null si no cierra. */
export function whatsappDe(area: string, numero: string): string | null {
  let a = (area ?? "").replace(/\D/g, "");
  let n = (numero ?? "").replace(/\D/g, "");
  // si pegaron el número completo con el 54 9 en un solo campo
  const todo = a + n;
  if (/^549\d{10}$/.test(todo)) return todo;
  if (/^54\d{10}$/.test(todo)) return "549" + todo.slice(2);
  a = a.replace(/^0+/, "");
  if (a.length + n.length === 12 && n.startsWith("15")) n = n.slice(2);
  const juntos = a + n;
  return /^\d{10}$/.test(juntos) && !juntos.startsWith("0") ? "549" + juntos : null;
}

/** "@estudio.alma", "instagram.com/estudio.alma/" → "estudio.alma". "" si no hay; null si no sirve. */
export function instagramDe(valor: string): string | null {
  const v = (valor ?? "").trim();
  if (!v) return "";
  const usuario = v
    .replace(/^https?:\/\/(www\.)?instagram\.com\//i, "")
    .replace(/^instagram\.com\//i, "")
    .replace(/^@/, "")
    .replace(/[/?#].*$/, "");
  return /^[A-Za-z0-9._]{1,30}$/.test(usuario) ? usuario : null;
}

/** "Estudio Alma" + "rosario" → "estudio-alma-rosario" */
export function slugDe(nombre: string, localidadSlug: string) {
  const base = nombre
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");
  return [base || "centro", localidadSlug].join("-").slice(0, 90).replace(/-+$/g, "");
}

export function validarCentro(d: Partial<DatosCentro> | null | undefined): Validacion {
  const mal = (campo: Campo, error: string): Validacion => ({ ok: false, error, campo });
  if (!d || typeof d !== "object") return mal("nombre", "Faltan los datos del centro.");

  const nombre = texto(d.nombre, 120);
  if (nombre.length < 2) return mal("nombre", "Contanos el nombre del centro.");
  if (nombre.length > 120) return mal("nombre", "El nombre puede tener hasta 120 letras.");

  const profesional = texto(d.profesional, 120);
  if (profesional.length > 120) return mal("profesional", "El nombre de la profesional es muy largo.");

  const whatsapp = whatsappDe(String(d.area ?? ""), String(d.numero ?? ""));
  if (!whatsapp) return mal("area", "Revisá el WhatsApp: código de área sin el 0 y número sin el 15 (10 números en total).");

  const instagram = instagramDe(String(d.instagram ?? ""));
  if (instagram === null) return mal("instagram", "Revisá el usuario de Instagram (solo letras, números, puntos y guiones bajos).");

  if (!Number.isInteger(d.provinciaId) || (d.provinciaId as number) <= 0) return mal("provinciaId", "Elegí la provincia.");
  if (!Number.isInteger(d.localidadId) || (d.localidadId as number) <= 0) return mal("localidadId", "Elegí la localidad.");

  const direccion = texto(d.direccion, 200);
  if (direccion.length < 3) return mal("direccion", "Contanos la dirección.");
  if (direccion.length > 200) return mal("direccion", "La dirección es muy larga.");

  const { lat, lng } = d;
  if (typeof lat !== "number" || typeof lng !== "number" || !Number.isFinite(lat) || !Number.isFinite(lng)) {
    return mal("lat", "Marcá el lugar en el mapa.");
  }

  const tratamientos = Array.isArray(d.tratamientos) ? [...new Set(d.tratamientos)] : [];
  if (tratamientos.length === 0) return mal("tratamientos", "Elegí al menos un tratamiento o producto.");
  if (tratamientos.length > 80 || tratamientos.some((t) => typeof t !== "string" || !SLUG.test(t))) {
    return mal("tratamientos", "Revisá la lista de tratamientos.");
  }

  const horarios: Partial<Record<Dia, string>> = {};
  for (const [dia] of DIAS) {
    const h = texto(d.horarios?.[dia], 60);
    if (h.length > 60) return mal("horarios", "Cada horario puede tener hasta 60 letras.");
    if (h) horarios[dia] = h;
  }

  const fotos = Array.isArray(d.fotos) ? d.fotos : [];
  if (fotos.length > MAX_FOTOS) return mal("fotos", `Podés subir hasta ${MAX_FOTOS} fotos.`);
  if (fotos.some((f) => typeof f !== "string" || !RUTA_FOTO.test(f))) return mal("fotos", "Revisá las fotos.");

  const descripcion = typeof d.descripcion === "string" ? d.descripcion.trim() : "";
  if (descripcion.length > 1200) return mal("descripcion", "La descripción puede tener hasta 1200 letras.");

  return {
    ok: true,
    datos: {
      nombre,
      profesional: profesional || null,
      whatsapp,
      instagram: instagram || null,
      localidadId: d.localidadId as number,
      direccion,
      lat,
      lng,
      tratamientos,
      horarios,
      fotos,
      descripcion: descripcion || null,
    },
  };
}

/** Cuentas de Mi local: largo mínimo de la contraseña y forma del mail. */
export const CLAVE_MIN = 8;
export const MAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
