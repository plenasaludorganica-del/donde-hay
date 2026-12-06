import type { MetadataRoute } from "next";
import { absoluta, SE_INDEXA } from "@/lib/sitio";

/** Sin dominio propio (NEXT_PUBLIC_SITIO_URL vacía) no se indexa nada: ver lib/sitio.ts. */
export default function robots(): MetadataRoute.Robots {
  if (!SE_INDEXA) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/lab", "/admin"] },
    sitemap: absoluta("/sitemap.xml"),
  };
}
