import { ARGENTINA_RINGS } from "@/lib/geo/argentina-shape";
import { BOUNDS } from "@/lib/geo/project";

const PAD = 0.2;
const VB = {
  x: BOUNDS.minX - PAD,
  y: -BOUNDS.maxY - PAD,
  w: BOUNDS.maxX - BOUNDS.minX + PAD * 2,
  h: BOUNDS.maxY - BOUNDS.minY + PAD * 2,
};
const D = ARGENTINA_RINGS.map(
  (ring) => "M" + ring.map(([x, y]) => `${x.toFixed(3)} ${(-y).toFixed(3)}`).join("L") + "Z",
).join("");

/**
 * Imagen fija del mapa, servida en el HTML: es lo primero que se pinta (LCP) y el
 * reemplazo del 3D en equipos de gama baja o con movimiento reducido.
 */
export function MapPoster({ className = "", variant }: { className?: string; variant: "nacar" | "vidrio" | "cera" }) {
  return (
    <svg
      className={`map-poster map-poster--${variant} ${className}`}
      viewBox={`${VB.x} ${VB.y} ${VB.w} ${VB.h}`}
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label="Mapa de la República Argentina"
    >
      <defs>
        <pattern id={`dots-${variant}`} width="0.07" height="0.07" patternUnits="userSpaceOnUse">
          <circle cx="0.035" cy="0.035" r="0.017" className="map-poster__dot" />
        </pattern>
        <linearGradient id={`relief-${variant}`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" className="map-poster__stop-a" />
          <stop offset="1" className="map-poster__stop-b" />
        </linearGradient>
      </defs>
      <path d={D} className="map-poster__fill" fill={variant === "cera" ? `url(#relief-${variant})` : `url(#dots-${variant})`} />
      <path d={D} className="map-poster__line" fill="none" />
    </svg>
  );
}
