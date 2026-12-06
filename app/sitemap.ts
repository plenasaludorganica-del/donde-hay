import type { MetadataRoute } from "next";
import { obtenerCentrosPublicados, obtenerCombinaciones } from "@/lib/seo";
import { absoluta } from "@/lib/sitio";

/**
 * Solo entran las combinaciones tratamiento + localidad con al menos un centro aprobado
 * en esa localidad, y las fichas de los centros aprobados.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [combos, centros] = await Promise.all([obtenerCombinaciones(), obtenerCentrosPublicados()]);
  return [
    { url: absoluta("/"), changeFrequency: "weekly", priority: 1 },
    { url: absoluta("/sumate"), changeFrequency: "monthly", priority: 0.5 },
    ...combos.map((c) => ({
      url: absoluta(`/${c.termino}/${c.localidad}`),
      lastModified: new Date(c.actualizado),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...centros.map((c) => ({
      url: absoluta(`/centro/${c.slug}`),
      lastModified: new Date(c.actualizado),
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ];
}
