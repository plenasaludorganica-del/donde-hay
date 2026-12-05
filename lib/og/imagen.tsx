import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { cacheLife } from "next/cache";
import { ImageResponse } from "next/og";
import { ARGENTINA_RINGS } from "@/lib/geo/argentina-shape";
import { BOUNDS, project } from "@/lib/geo/project";

// Imagen que se ve al compartir un link (WhatsApp, Instagram, Facebook): 1200 × 630.

export const TAMANO = { width: 1200, height: 630 };

const carpeta = join(process.cwd(), "lib/og");

async function recursos() {
  const [display, display700, sans, logo] = await Promise.all([
    readFile(join(carpeta, "fuentes/funnel-display-500.ttf")),
    readFile(join(carpeta, "fuentes/funnel-display-700.ttf")),
    readFile(join(carpeta, "fuentes/funnel-sans-400.ttf")),
    readFile(join(carpeta, "logo.svg"), "utf8"),
  ]);
  return {
    fuentes: [
      { name: "Display", data: display, weight: 500 as const, style: "normal" as const },
      { name: "Display", data: display700, weight: 700 as const, style: "normal" as const },
      { name: "Sans", data: sans, weight: 400 as const, style: "normal" as const },
    ],
    logo: `data:image/svg+xml;base64,${Buffer.from(logo).toString("base64")}`,
  };
}

/** Silueta de la Argentina con un punto dorado donde está la localidad. */
function mapa(punto?: { lat: number; lng: number }) {
  const pad = 0.3;
  const vb = `${BOUNDS.minX - pad} ${-BOUNDS.maxY - pad} ${BOUNDS.maxX - BOUNDS.minX + pad * 2} ${BOUNDS.maxY - BOUNDS.minY + pad * 2}`;
  const d = ARGENTINA_RINGS.map((r) => "M" + r.map(([x, y]) => `${x.toFixed(2)} ${(-y).toFixed(2)}`).join("L") + "Z").join("");
  let marca = "";
  if (punto) {
    const [x, y] = project(punto.lat, punto.lng);
    marca = `<circle cx="${x}" cy="${-y}" r="0.42" fill="#C9A46A" fill-opacity="0.28"/><circle cx="${x}" cy="${-y}" r="0.17" fill="#C9A46A" stroke="#24161F" stroke-width="0.05"/>`;
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="300" height="560"><defs><pattern id="p" width="0.09" height="0.09" patternUnits="userSpaceOnUse"><circle cx="0.045" cy="0.045" r="0.022" fill="#E2B6BE" fill-opacity="0.55"/></pattern></defs><path d="${d}" fill="url(#p)"/><path d="${d}" fill="none" stroke="#F3ECEF" stroke-opacity="0.55" stroke-width="0.02"/>${marca}</svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

type Datos = {
  antetitulo: string;
  titulo: string;
  bajada: string;
  punto?: { lat: number; lng: number };
};

/** La imagen se arma una vez y queda en el caché (no se redibuja en cada vista previa). */
export async function imagenCompartir(datos: Datos) {
  const png = await pngCompartir(datos);
  return new Response(png, {
    headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400" },
  });
}

async function pngCompartir(datos: Datos) {
  "use cache";
  cacheLife("days");
  const res = await dibujar(datos);
  return new Uint8Array(await res.arrayBuffer());
}

/**
 * Plantilla común: antetítulo, título grande, bajada y la silueta del país a la derecha.
 * Mismos colores que el sitio (ciruela, nácar, oro, verde agua).
 */
async function dibujar({ antetitulo, titulo, bajada, punto }: Datos) {
  const { fuentes, logo } = await recursos();
  const largo = titulo.length;
  const cuerpo = largo > 44 ? 64 : largo > 28 ? 76 : 92;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: "#24161F",
          backgroundImage:
            "radial-gradient(circle at 0% 100%, rgba(28,70,68,0.95) 0%, rgba(36,22,31,0) 55%), radial-gradient(circle at 100% 0%, rgba(226,182,190,0.35) 0%, rgba(36,22,31,0) 50%)",
          color: "#F3ECEF",
          fontFamily: "Sans",
          padding: "56px 64px",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", flex: 1, paddingRight: 32 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={logo} width={40} height={52} alt="" />
            <span style={{ fontFamily: "Display", fontWeight: 700, fontSize: 36, letterSpacing: -1.2 }}>Dónde Hay</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <span style={{ fontFamily: "Display", fontWeight: 500, fontSize: 30, color: "#DCBF8C" }}>{antetitulo}</span>
            <span
              style={{
                fontFamily: "Display",
                fontWeight: 700,
                fontSize: cuerpo,
                lineHeight: 1,
                letterSpacing: -cuerpo * 0.04,
              }}
            >
              {titulo}
            </span>
          </div>
          <span style={{ fontSize: 28, color: "#CDBEC7", maxWidth: 760 }}>{bajada}</span>
        </div>
        <div style={{ display: "flex", alignItems: "center" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={mapa(punto)} width={290} height={541} alt="" />
        </div>
      </div>
    ),
    { ...TAMANO, fonts: fuentes },
  );
}
