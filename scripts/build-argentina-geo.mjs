// Genera lib/geo/argentina-shape.ts a partir de Natural Earth (world-atlas, 50m).
// Incluye las Islas Malvinas, como en la cartografía oficial argentina.
// Uso: node scripts/build-argentina-geo.mjs
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
import { feature } from "topojson-client";

const require = createRequire(import.meta.url);
const topo = require("world-atlas/countries-50m.json");

const LAT0 = -38.5;
const LNG0 = -64;
const K = Math.cos((LAT0 * Math.PI) / 180);
const SCALE = 0.3; // unidades de escena por grado de latitud

const project = ([lng, lat]) => [
  +((lng - LNG0) * K * SCALE).toFixed(3),
  +((lat - LAT0) * SCALE).toFixed(3),
];

function sqSegDist(p, a, b) {
  let [x, y] = a;
  let dx = b[0] - x;
  let dy = b[1] - y;
  if (dx || dy) {
    const t = ((p[0] - x) * dx + (p[1] - y) * dy) / (dx * dx + dy * dy);
    if (t > 1) [x, y] = b;
    else if (t > 0) {
      x += dx * t;
      y += dy * t;
    }
  }
  dx = p[0] - x;
  dy = p[1] - y;
  return dx * dx + dy * dy;
}

function simplify(points, tol) {
  const sq = tol * tol;
  const keep = new Uint8Array(points.length);
  keep[0] = keep[points.length - 1] = 1;
  const stack = [[0, points.length - 1]];
  while (stack.length) {
    const [first, last] = stack.pop();
    let max = 0;
    let index = 0;
    for (let i = first + 1; i < last; i++) {
      const d = sqSegDist(points[i], points[first], points[last]);
      if (d > max) {
        index = i;
        max = d;
      }
    }
    if (max > sq) {
      keep[index] = 1;
      stack.push([first, index], [index, last]);
    }
  }
  return points.filter((_, i) => keep[i]);
}

const area = (ring) => {
  let a = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    a += (ring[j][0] + ring[i][0]) * (ring[j][1] - ring[i][1]);
  }
  return a / 2;
};

const geoms = topo.objects.countries.geometries.filter((g) =>
  ["032", "238"].includes(g.id),
);
const rings = [];
for (const g of geoms) {
  const f = feature(topo, g);
  for (const poly of f.geometry.coordinates) {
    const outer = poly[0].map(project);
    const s = simplify(outer, 0.012);
    if (Math.abs(area(s)) < 0.004) continue;
    // sentido antihorario para THREE.Shape
    if (area(s) < 0) s.reverse();
    // quitar punto de cierre duplicado
    const last = s[s.length - 1];
    if (last[0] === s[0][0] && last[1] === s[0][1]) s.pop();
    rings.push(s);
  }
}
rings.sort((a, b) => Math.abs(area(b)) - Math.abs(area(a)));

const total = rings.reduce((n, r) => n + r.length, 0);
const out = `// Archivo generado por scripts/build-argentina-geo.mjs. No editar a mano.
// Fuente: Natural Earth 1:50m (dominio público) vía world-atlas.
export const GEO = { lat0: ${LAT0}, lng0: ${LNG0}, k: ${K.toFixed(6)}, scale: ${SCALE} } as const;

export const ARGENTINA_RINGS: ReadonlyArray<ReadonlyArray<readonly [number, number]>> = ${JSON.stringify(rings)};
`;
writeFileSync(new URL("../lib/geo/argentina-shape.ts", import.meta.url), out);
console.log(`anillos: ${rings.length}, vértices: ${total}`);
