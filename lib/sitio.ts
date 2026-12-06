/**
 * Dirección pública del sitio, leída de UNA sola variable para que el dominio se enchufe
 * al final sin tocar código.
 *
 * - NEXT_PUBLIC_SITIO_URL: el dominio propio (https://…). Se completa el día que se compra.
 * - Mientras no esté, se usa la URL que Netlify le da al sitio (variable URL, la pone Netlify
 *   sola) y, en la compu, localhost.
 *
 * Sin dominio propio el sitio NO se indexa: así Google no guarda la dirección de prueba
 * y después no hay duplicados.
 */
const crudo = process.env.NEXT_PUBLIC_SITIO_URL || process.env.URL || "http://localhost:3000";

export const SITIO_URL = new URL(crudo).origin;
export const SE_INDEXA = Boolean(process.env.NEXT_PUBLIC_SITIO_URL);
export const NOMBRE_SITIO = "Dónde Hay";
/** Mail de contacto: consultas y pedidos de corrección o baja de datos (Ley 25.326). */
export const MAIL_CONTACTO = "proyeccia.ar@gmail.com";

/** URL absoluta para una ruta del sitio ("/unas/rosario" → "https://…/unas/rosario"). */
export function absoluta(ruta: string) {
  return new URL(ruta, SITIO_URL).toString();
}

/** Para meter JSON-LD en un <script> sin abrir la puerta a inyectar HTML. */
export function jsonLd(datos: unknown) {
  return JSON.stringify(datos).replace(/</g, "\\u003c");
}

/** Lo que va en todas las vistas previas (las páginas pisan el openGraph entero, no lo mezclan). */
export const OG_BASE = { siteName: NOMBRE_SITIO, locale: "es_AR", type: "website" } as const;
