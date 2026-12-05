import { imagenCompartir, TAMANO } from "@/lib/og/imagen";

export const alt = "Dónde Hay: tratamientos, servicios y productos de belleza cerca tuyo";
export const size = TAMANO;
export const contentType = "image/png";

export default function Image() {
  return imagenCompartir({
    antetitulo: "Belleza cerca tuyo",
    titulo: "¿Dónde hay?",
    bajada: "Elegí todo lo que te querés hacer y te mostramos dónde hay, con WhatsApp para pedir turno.",
  });
}
