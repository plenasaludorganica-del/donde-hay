// Genera lib/geo/vecinos-shape.ts: los países limítrofes (Chile, Bolivia, Paraguay, Brasil y
// Uruguay) con la misma proyección que el mapa de la Argentina, recortados al cuadro que se ve.
// Uso: node scripts/build-vecinos-geo.mjs
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
import { feature } from "topojson-client";

const require = createRequire(import.meta.url);
const topo = require("world-atlas/countries-50m.json");

const LAT0 = -38.5;
const LNG0 = -64;
const K = Math.cos((LAT0 * Math.PI) / 180);
const SCALE = 0.3;
// el cuadro que interesa: un poco más que la Argentina
const CAJA = { latMin: -57, latMax: -14, lngMin: -80, lngMax: -40 };

const PAISES = { "152": "Chile", "068": "Bolivia", "600": "Paraguay", "076": "Brasil", "858": "Uruguay" };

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

// recorte de un polígono contra el cuadro (Sutherland–Hodgman, en lat/lng)
function recortar(ring) {
  const lados = [
    (p) => p[0] >= CAJA.lngMin,
    (p) => p[0] <= CAJA.lngMax,
    (p) => p[1] >= CAJA.latMin,
    (p) => p[1] <= CAJA.latMax,
  ];
  const corte = [
    (a, b) => cruce(a, b, 0, CAJA.lngMin),
    (a, b) => cruce(a, b, 0, CAJA.lngMax),
    (a, b) => cruce(a, b, 1, CAJA.latMin),
    (a, b) => cruce(a, b, 1, CAJA.latMax),
  ];
  let out = ring;
  for (let k = 0; k < 4 && out.length; k++) {
    const input = out;
    out = [];
    for (let i = 0; i < input.length; i++) {
      const cur = input[i];
      const prev = input[(i + input.length - 1) % input.length];
      const inCur = lados[k](cur);
      const inPrev = lados[k](prev);
      if (inCur) {
        if (!inPrev) out.push(corte[k](prev, cur));
        out.push(cur);
      } else if (inPrev) {
        out.push(corte[k](prev, cur));
      }
    }
  }
  return out;
}
function cruce(a, b, eje, v) {
  const t = (v - a[eje]) / (b[eje] - a[eje]);
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

const paises = [];
for (const g of topo.objects.countries.geometries) {
  const nombre = PAISES[g.id];
  if (!nombre) continue;
  const f = feature(topo, g);
  const polys = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
  const rings = [];
  for (const poly of polys) {
    const r = recortar(poly[0]);
    if (r.length < 3) continue;
    const s = simplify(r.map(project), 0.02);
    if (Math.abs(area(s)) < 0.01) continue;
    if (area(s) < 0) s.reverse();
    const last = s[s.length - 1];
    if (last[0] === s[0][0] && last[1] === s[0][1]) s.pop();
    rings.push(s);
  }
  rings.sort((a, b) => Math.abs(area(b)) - Math.abs(area(a)));
  paises.push({ nombre, rings });
}

const total = paises.reduce((n, p) => n + p.rings.reduce((m, r) => m + r.length, 0), 0);
const out = `// Archivo generado por scripts/build-vecinos-geo.mjs. No editar a mano.
// Fuente: Natural Earth 1:50m (dominio público) vía world-atlas. Misma proyección que argentina-shape.

export type Pais = { nombre: string; rings: ReadonlyArray<ReadonlyArray<readonly [number, number]>> };

export const VECINOS: ReadonlyArray<Pais> = ${JSON.stringify(paises)};
`;
writeFileSync(new URL("../lib/geo/vecinos-shape.ts", import.meta.url), out);
console.log(paises.map((p) => `${p.nombre}: ${p.rings.length}`).join(", "), `vértices: ${total}`);
