import { ARGENTINA_RINGS, GEO } from "./argentina-shape";

export type Vec2 = readonly [number, number];

/** Proyecta lat/lng a las coordenadas planas de la escena (mismas que ARGENTINA_RINGS). */
export function project(lat: number, lng: number): [number, number] {
  return [(lng - GEO.lng0) * GEO.k * GEO.scale, (lat - GEO.lat0) * GEO.scale];
}

function inRing(x: number, y: number, ring: ReadonlyArray<Vec2>) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

export function insideArgentina(x: number, y: number) {
  for (const ring of ARGENTINA_RINGS) if (inRing(x, y, ring)) return true;
  return false;
}

export const BOUNDS = (() => {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const ring of ARGENTINA_RINGS) {
    for (const [x, y] of ring) {
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    }
  }
  return { minX, minY, maxX, maxY };
})();

/** Generador pseudoaleatorio determinista (mulberry32). */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Puntos uniformes dentro del territorio + puntos sobre el contorno para que la silueta se lea. */
export function sampleArgentina(count: number, seed = 7, edgeShare = 0.18) {
  const rand = rng(seed);
  const out = new Float32Array(count * 2);
  const edgeCount = Math.floor(count * edgeShare);
  // contorno: repartir según longitud de cada segmento
  const segs: Array<[Vec2, Vec2, number]> = [];
  let total = 0;
  for (const ring of ARGENTINA_RINGS) {
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i];
      const b = ring[(i + 1) % ring.length];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      total += len;
      segs.push([a, b, total]);
    }
  }
  for (let i = 0; i < edgeCount; i++) {
    const r = rand() * total;
    let lo = 0;
    let hi = segs.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (segs[mid][2] < r) lo = mid + 1;
      else hi = mid;
    }
    const [a, b] = segs[lo];
    const t = rand();
    const j = (rand() - 0.5) * 0.04;
    out[i * 2] = a[0] + (b[0] - a[0]) * t + j;
    out[i * 2 + 1] = a[1] + (b[1] - a[1]) * t + j;
  }
  const { minX, minY, maxX, maxY } = BOUNDS;
  let n = edgeCount;
  while (n < count) {
    const x = minX + rand() * (maxX - minX);
    const y = minY + rand() * (maxY - minY);
    if (insideArgentina(x, y)) {
      out[n * 2] = x;
      out[n * 2 + 1] = y;
      n++;
    }
  }
  return out;
}

/** Altura aproximada del relieve: la cordillera al oeste, llanura al este. */
export function reliefAt(x: number, y: number) {
  // distancia al borde oeste aproximada por x relativo al contorno en esa latitud
  const west = westEdgeAt(y);
  const d = Math.max(0, x - west);
  const andes = Math.exp(-d * 2.2) * 0.55;
  const ripple = Math.sin(x * 3.1 + y * 1.7) * Math.cos(y * 2.3 - x) * 0.04;
  return andes + ripple;
}

const westCache = new Map<number, number>();
function westEdgeAt(y: number) {
  const key = Math.round(y * 20);
  const hit = westCache.get(key);
  if (hit !== undefined) return hit;
  let west = Infinity;
  for (const ring of ARGENTINA_RINGS) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, yi] = ring[i];
      const [xj, yj] = ring[j];
      if (yi > y !== yj > y) {
        const x = ((xj - xi) * (y - yi)) / (yj - yi) + xi;
        if (x < west) west = x;
      }
    }
  }
  if (!Number.isFinite(west)) west = BOUNDS.minX;
  westCache.set(key, west);
  return west;
}
