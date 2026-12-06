"use client";

import { BUCKET_FOTOS } from "@/lib/fotos";
import { supabaseNavegador } from "@/lib/supabase/navegador";

const LADO_MAX = 1600;

/**
 * Achica la foto en el celular antes de subirla (lado mayor 1600 px, WebP; si el navegador
 * no sabe hacer WebP, JPG). Una foto de 6 MB queda en unos 200-400 KB.
 */
export async function comprimirFoto(archivo: File): Promise<{ blob: Blob; ext: "webp" | "jpg" }> {
  if (!archivo.type.startsWith("image/")) throw new Error("Ese archivo no es una foto.");
  const bitmap = await createImageBitmap(archivo, { imageOrientation: "from-image" }).catch(() => {
    throw new Error("No pudimos abrir esa foto. Probá con otra (JPG, PNG o WebP).");
  });
  const escala = Math.min(1, LADO_MAX / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * escala);
  const h = Math.round(bitmap.height * escala);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No pudimos preparar la foto.");
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();

  const aBlob = (tipo: string, calidad: number) =>
    new Promise<Blob | null>((ok) => canvas.toBlob((b) => ok(b), tipo, calidad));
  const webp = await aBlob("image/webp", 0.82);
  if (webp && webp.type === "image/webp") return { blob: webp, ext: "webp" };
  const jpg = await aBlob("image/jpeg", 0.85);
  if (!jpg) throw new Error("No pudimos preparar la foto.");
  return { blob: jpg, ext: "jpg" };
}

/**
 * Las fotos van a pendientes/<carpeta>/<0-3>.<ext> (es lo único que dejan subir las políticas).
 * Cada carpeta admite 4; si se suben más (sacar y volver a poner), se abre otra.
 */
export function crearRepartidor() {
  let carpeta = crypto.randomUUID();
  let n = 0;
  return (ext: "webp" | "jpg") => {
    if (n > 3) {
      carpeta = crypto.randomUUID();
      n = 0;
    }
    return `pendientes/${carpeta}/${n++}.${ext}`;
  };
}

export async function subirFoto(ruta: string, blob: Blob) {
  const { error } = await supabaseNavegador()
    .storage.from(BUCKET_FOTOS)
    .upload(ruta, blob, { contentType: blob.type, upsert: false, cacheControl: "31536000" });
  if (error) throw new Error("No pudimos subir una de las fotos. Revisá la conexión y probá de nuevo.");
}
