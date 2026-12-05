import { imagenCompartir, TAMANO } from "@/lib/og/imagen";
import { obtenerCentrosPublicados, obtenerFicha } from "@/lib/seo";
import { enFrase, listaEnProsa } from "@/lib/texto";

export const alt = "Ficha del centro en Dónde Hay";
export const size = TAMANO;
export const contentType = "image/png";

export async function generateStaticParams() {
  const centros = await obtenerCentrosPublicados();
  if (!centros.length) return [{ slug: "-" }];
  return centros.map(({ slug }) => ({ slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const f = await obtenerFicha(slug);
  if (!f) {
    return imagenCompartir({ antetitulo: "Belleza cerca tuyo", titulo: "¿Dónde hay?", bajada: "Buscá lo que necesitás y te mostramos dónde hay." });
  }
  const que = listaEnProsa(f.categorias.slice(0, 3).map((c) => enFrase(c.nombre)));
  return imagenCompartir({
    antetitulo: `${f.localidad.nombre}, ${f.provincia.nombre}`,
    titulo: f.nombre,
    bajada: que ? `${que.charAt(0).toUpperCase()}${que.slice(1)}. Escribile por WhatsApp.` : "Escribile por WhatsApp.",
    punto: f,
  });
}
