import { imagenCompartir, TAMANO } from "@/lib/og/imagen";
import { obtenerCombinaciones, obtenerPagina } from "@/lib/seo";

export const alt = "Dónde hay, cerca tuyo";
export const size = TAMANO;
export const contentType = "image/png";

export async function generateStaticParams() {
  const combos = await obtenerCombinaciones();
  if (!combos.length) return [{ termino: "-", localidad: "-" }];
  return combos.map(({ termino, localidad }) => ({ termino, localidad }));
}

export default async function Image({ params }: { params: Promise<{ termino: string; localidad: string }> }) {
  const { termino, localidad } = await params;
  const p = await obtenerPagina(termino, localidad);
  if (!p) {
    return imagenCompartir({ antetitulo: "Belleza cerca tuyo", titulo: "¿Dónde hay?", bajada: "Buscá lo que necesitás y te mostramos dónde hay." });
  }
  const esProducto = p.termino.rubro === "productos";
  return imagenCompartir({
    antetitulo: `${p.localidad.nombre}, ${p.provincia.nombre}`,
    titulo: `${p.termino.nombre} en ${p.localidad.nombre}`,
    bajada: esProducto
      ? "Los locales más cerca, con WhatsApp para consultar si lo tienen."
      : "Los lugares más cerca, con WhatsApp para pedir turno al toque.",
    punto: p.localidad,
  });
}
