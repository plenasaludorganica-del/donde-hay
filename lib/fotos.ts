/**
 * Fotos de los centros: en la base se guarda la ruta dentro del bucket público
 * "fotos-centros" (por ejemplo pendientes/<uuid>/0.webp) y acá se arma la URL.
 */
export const BUCKET_FOTOS = "fotos-centros";
export const MAX_FOTOS = 4;
export const RUTA_FOTO = /^pendientes\/[0-9a-f-]{36}\/[0-3]\.(webp|jpg)$/;

export function urlFoto(ruta: string) {
  // si alguna vez se carga una URL completa, se usa tal cual
  if (/^https?:\/\//.test(ruta)) return ruta;
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  return `${base}/storage/v1/object/public/${BUCKET_FOTOS}/${ruta.split("/").map(encodeURIComponent).join("/")}`;
}
