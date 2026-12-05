/** "a, b y c" con la regla de la "e" delante de sonido i ("láser e hidratación"). */
export function listaEnProsa(items: string[]) {
  if (items.length === 0) return "";
  if (items.length === 1) return items[0];
  const last = items[items.length - 1];
  const nexo = /^(i|hi)[^aeou]/i.test(last) ? "e" : "y";
  return `${items.slice(0, -1).join(", ")} ${nexo} ${last}`;
}

/** Nombre en minúscula para usar dentro de una frase, salvo siglas ("LED"). */
export function enFrase(nombre: string) {
  return nombre
    .split(" ")
    .map((w, i) => (i === 0 && !/^[A-ZÁÉÍÓÚÑ]{2,}$/.test(w) ? w.charAt(0).toLowerCase() + w.slice(1) : w))
    .join(" ");
}

/**
 * Mensaje de WhatsApp. Para servicios usa la frase acordada; si también hay productos,
 * los suma aparte para que el mensaje tenga sentido en una perfumería o un local de insumos.
 */
export function mensajeWhatsApp(servicios: string[], productos: string[] = []) {
  const partes = ["Hola! Te encontré en Dónde Hay."];
  if (servicios.length) partes.push(`Me quiero hacer: ${listaEnProsa(servicios)}. ¿Tenés turno?`);
  if (productos.length) partes.push(`${servicios.length ? "También busco" : "Estoy buscando"}: ${listaEnProsa(productos)}. ¿Tenés?`);
  return partes.join(" ");
}

export function linkWhatsApp(numero: string, mensaje: string) {
  return `https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`;
}

export function linkComoLlegar(lat: number, lng: number) {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
}

export function linkInstagram(usuario: string) {
  return `https://www.instagram.com/${encodeURIComponent(usuario)}/`;
}

export function distanciaEnTexto(km: number) {
  if (km < 1) return `a ${Math.max(100, Math.round((km * 1000) / 100) * 100)} m`;
  if (km < 10) return `a ${km.toLocaleString("es-AR", { maximumFractionDigits: 1 })} km`;
  return `a ${Math.round(km)} km`;
}

/** Para comparar sin tildes ni mayúsculas en el filtro. */
export function normalizar(s: string) {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();
}
