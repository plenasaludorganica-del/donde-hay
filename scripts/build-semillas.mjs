/**
 * Genera las semillas SQL de catálogo y de geografía.
 *
 *   node scripts/build-semillas.mjs
 *
 * Localidades: @geomelon/argentina (CC0, datos de Wikidata), filtradas a las principales
 * de cada provincia. Los barrios de la Ciudad de Buenos Aires van escritos a mano.
 */
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
import { CATEGORIAS, RUBROS } from "./data/catalogo.mjs";

const require = createRequire(import.meta.url);
const geo = require("@geomelon/argentina/data.json");

const OUT = new URL("../supabase/migrations/", import.meta.url);

export function slugify(s) {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/ñ/g, "n")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const q = (s) => `'${String(s).replace(/'/g, "''")}'`;

// ------------------------------------------------------------------ provincias
const PROVINCIAS = [
  ["buenos-aires", "Buenos Aires", "Provincia de Buenos Aires", "La Plata"],
  ["caba", "Ciudad de Buenos Aires", null, null],
  ["catamarca", "Catamarca", "Provincia de Catamarca", "San Fernando del Valle de Catamarca"],
  ["chaco", "Chaco", "Provincia de Chaco", "Resistencia"],
  ["chubut", "Chubut", "Provincia de Chubut", "Rawson"],
  ["cordoba", "Córdoba", "Provincia de Córdoba", "Córdoba"],
  ["corrientes", "Corrientes", "Provincia de Corrientes", "Corrientes"],
  ["entre-rios", "Entre Ríos", "Provincia de Entre Ríos", "Paraná"],
  ["formosa", "Formosa", "Provincia de Formosa", "Formosa"],
  ["jujuy", "Jujuy", "Provincia de Jujuy", "San Salvador de Jujuy"],
  ["la-pampa", "La Pampa", "Provincia de La Pampa", "Santa Rosa"],
  ["la-rioja", "La Rioja", "Provincia de La Rioja", "La Rioja"],
  ["mendoza", "Mendoza", "Provincia de Mendoza", "Mendoza"],
  ["misiones", "Misiones", "Provincia de Misiones", "Posadas"],
  ["neuquen", "Neuquén", "Provincia de Neuquén", "Neuquén"],
  ["rio-negro", "Río Negro", "Provincia de Río Negro", "Viedma"],
  ["salta", "Salta", "Provincia de Salta", "Salta"],
  ["san-juan", "San Juan", "Provincia de San Juan", "San Juan"],
  ["san-luis", "San Luis", "Provincia de San Luis", "San Luis"],
  ["santa-cruz", "Santa Cruz", "Provincia de Santa Cruz", "Río Gallegos"],
  ["santa-fe", "Santa Fe", "Provincia de Santa Fe", "Santa Fe"],
  ["santiago-del-estero", "Santiago del Estero", "Provincia de Santiago del Estero", "Santiago del Estero"],
  ["tierra-del-fuego", "Tierra del Fuego", "Provincia de Tierra del Fuego, Antártida e Islas del Atlántico Sur", "Ushuaia"],
  ["tucuman", "Tucumán", "Provincia de Tucumán", "San Miguel de Tucumán"],
];

/** Los 48 barrios porteños, con su centro aproximado. */
const BARRIOS_CABA = [
  ["Agronomía", -34.5925, -58.4917], ["Almagro", -34.6091, -58.4211], ["Balvanera", -34.6094, -58.4039],
  ["Barracas", -34.6457, -58.3836], ["Belgrano", -34.5627, -58.4583], ["Boedo", -34.63, -58.4183],
  ["Caballito", -34.6187, -58.4423], ["Chacarita", -34.5877, -58.4534], ["Coghlan", -34.5602, -58.4747],
  ["Colegiales", -34.5741, -58.4495], ["Constitución", -34.6276, -58.3846], ["Flores", -34.6286, -58.4636],
  ["Floresta", -34.628, -58.484], ["La Boca", -34.6345, -58.3631], ["La Paternal", -34.5972, -58.4683],
  ["Liniers", -34.642, -58.525], ["Mataderos", -34.6577, -58.503], ["Monte Castro", -34.6197, -58.5085],
  ["Montserrat", -34.6127, -58.381], ["Nueva Pompeya", -34.6501, -58.4185], ["Núñez", -34.545, -58.463],
  ["Palermo", -34.578, -58.4265], ["Parque Avellaneda", -34.647, -58.479], ["Parque Chacabuco", -34.6347, -58.437],
  ["Parque Chas", -34.5854, -58.479], ["Parque Patricios", -34.6371, -58.4026], ["Puerto Madero", -34.6118, -58.3625],
  ["Recoleta", -34.5875, -58.3974], ["Retiro", -34.5917, -58.377], ["Saavedra", -34.5545, -58.486],
  ["San Cristóbal", -34.6236, -58.402], ["San Nicolás", -34.6033, -58.3817], ["San Telmo", -34.6212, -58.3717],
  ["Vélez Sarsfield", -34.631, -58.493], ["Versalles", -34.631, -58.521], ["Villa Crespo", -34.599, -58.438],
  ["Villa del Parque", -34.605, -58.49], ["Villa Devoto", -34.601, -58.513], ["Villa General Mitre", -34.611, -58.468],
  ["Villa Lugano", -34.676, -58.474], ["Villa Luro", -34.638, -58.502], ["Villa Ortúzar", -34.58, -58.468],
  ["Villa Pueyrredón", -34.58, -58.503], ["Villa Real", -34.62, -58.525], ["Villa Riachuelo", -34.693, -58.47],
  ["Villa Santa Rita", -34.615, -58.481], ["Villa Soldati", -34.664, -58.444], ["Villa Urquiza", -34.572, -58.488],
];

/** Ciudades importantes que faltan en la fuente, con su centro aproximado. */
const SUMAR = {
  "buenos-aires": [
    ["Tigre", -34.4264, -58.5797], ["San Isidro", -34.4708, -58.5286], ["San Fernando", -34.4417, -58.5597],
    ["San Miguel", -34.5431, -58.7125], ["Ituzaingó", -34.6583, -58.6672], ["San Justo", -34.6833, -58.55],
    ["Avellaneda", -34.6625, -58.365], ["San Martín", -34.575, -58.537], ["Belén de Escobar", -34.3483, -58.7958],
    ["Canning", -34.88, -58.51], ["Junín", -34.585, -60.9589],
  ],
  "la-rioja": [["Chamical", -30.36, -66.31], ["Aimogasta", -28.56, -66.82], ["Chepes", -31.35, -66.6], ["Villa Unión", -29.31, -68.22]],
  "san-juan": [
    ["Rivadavia", -31.53, -68.58], ["Chimbas", -31.49, -68.53], ["Santa Lucía", -31.54, -68.49],
    ["Pocito", -31.68, -68.58], ["Albardón", -31.44, -68.53], ["San José de Jáchal", -30.24, -68.75],
  ],
};

const NO_ES_LOCALIDAD = /^(partido|departamento|municipio|comuna|barrio|gran |aglomerado|distrito|pedan[ií]a|villa \d|estancia|parque nacional|reserva|aeropuerto)/i;
const RENOMBRAR = { "Ciudad de Santiago del Estero": "Santiago del Estero" };

function haversine(a, b) {
  const R = 6371;
  const r = (d) => (d * Math.PI) / 180;
  const dLat = r(b[0] - a[0]);
  const dLng = r(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a[0])) * Math.cos(r(b[0])) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

const regionPorNombre = new Map(geo.regions.map((r) => [r.translations?.es ?? r.name, r.id]));
const nombreEs = (c) => (RENOMBRAR[c.translations?.es ?? c.name] ?? c.translations?.es ?? c.name).replace(/\s*\(.*\)\s*$/, "").replace(/,.*$/, "").trim();

const localidades = []; // {prov, nombre, lat, lng, poblacion, capital}
const provincias = [];

for (const [slug, nombre, regionEs, capital] of PROVINCIAS) {
  if (slug === "caba") {
    provincias.push({ slug, nombre, lat: -34.6037, lng: -58.3816 });
    for (const [n, lat, lng] of BARRIOS_CABA) localidades.push({ prov: slug, nombre: n, lat, lng, poblacion: null, capital: false });
    continue;
  }
  const regionId = regionPorNombre.get(regionEs);
  if (!regionId) throw new Error(`No encuentro la región ${regionEs}`);
  const todas = geo.cities
    .filter((c) => c.regionId === regionId && c.latitude != null && c.longitude != null)
    .map((c) => ({
      nombre: nombreEs(c),
      lat: c.latitude,
      lng: c.longitude,
      poblacion: c.population ?? null,
      tipos: c.settlementTypes ?? [],
    }))
    .filter((c) => !NO_ES_LOCALIDAD.test(c.nombre));

  const cap = todas
    .filter((c) => c.nombre === capital)
    .sort((a, b) => (b.poblacion ?? 0) - (a.poblacion ?? 0))[0];
  if (!cap) throw new Error(`Falta la capital ${capital} en ${nombre}`);
  provincias.push({ slug, nombre, lat: cap.lat, lng: cap.lng });

  let elegidas = todas.filter(
    (c) => (c.poblacion ?? 0) >= 4000 || c.tipos.some((t) => t === "city" || t === "city of Argentina"),
  );
  // las provincias con pocos datos de población: completamos con las más pobladas
  if (elegidas.length < 12) {
    const extra = todas.filter((c) => (c.poblacion ?? 0) >= 1500).sort((a, b) => b.poblacion - a.poblacion).slice(0, 14);
    elegidas = [...elegidas, ...extra];
  }
  elegidas.push(cap);
  for (const [n, lat, lng] of SUMAR[slug] ?? []) {
    if (!elegidas.some((c) => slugify(c.nombre) === slugify(n))) elegidas.push({ nombre: n, lat, lng, poblacion: null, tipos: [] });
  }

  const porSlug = new Map();
  const porPunto = new Set();
  for (const c of elegidas) {
    // descartamos coordenadas que caen lejísimos de la capital (errores de origen)
    if (haversine([cap.lat, cap.lng], [c.lat, c.lng]) > 1300) continue;
    const k = slugify(c.nombre);
    // mismo lugar con dos nombres (25 de Mayo / Veinticinco de Mayo)
    const punto = `${c.lat.toFixed(3)},${c.lng.toFixed(3)}`;
    if (!porSlug.has(k) && porPunto.has(punto)) continue;
    porPunto.add(punto);
    const prev = porSlug.get(k);
    if (!prev || (c.poblacion ?? 0) > (prev.poblacion ?? 0)) porSlug.set(k, c);
  }
  for (const c of porSlug.values()) {
    localidades.push({
      prov: slug,
      nombre: c.nombre,
      lat: +c.lat.toFixed(5),
      lng: +c.lng.toFixed(5),
      poblacion: c.poblacion,
      capital: c === cap || (c.nombre === cap.nombre && c.lat === cap.lat),
    });
  }
}

// slugs únicos en todo el país: si un nombre se repite, todas llevan la provincia
const cuenta = new Map();
for (const l of localidades) cuenta.set(slugify(l.nombre), (cuenta.get(slugify(l.nombre)) ?? 0) + 1);
for (const l of localidades) {
  const base = slugify(l.nombre);
  l.slug = cuenta.get(base) > 1 ? `${base}-${l.prov}` : base;
}
const vistos = new Set();
for (const l of localidades) {
  if (vistos.has(l.slug)) throw new Error(`slug repetido ${l.slug}`);
  vistos.add(l.slug);
}

// ------------------------------------------------------------------ catálogo
const slugsCatalogo = new Set();
const usar = (s) => {
  if (slugsCatalogo.has(s)) throw new Error(`slug de catálogo repetido: ${s}`);
  slugsCatalogo.add(s);
  return s;
};
const filasCat = [];
const filasOpc = [];
CATEGORIAS.forEach((c, i) => {
  filasCat.push(`(${q(usar(c.slug))}, ${q(c.nombre)}, ${q(c.rubro)}, ${i + 1})`);
  c.opciones.forEach(([nombre, palabras = "", slug], j) => {
    filasOpc.push(`(${q(usar(slug ?? slugify(nombre)))}, ${q(nombre)}, ${q(c.slug)}, ${q(palabras)}, ${j + 1})`);
  });
});

// ------------------------------------------------------------------ salida
const cabecera = (t) => `-- ${t}\n-- Generado por scripts/build-semillas.mjs. No editar a mano.\n\n`;

writeFileSync(
  new URL("20261205000300_semilla_geografia.sql", OUT),
  cabecera("Provincias y localidades principales (fuente: Wikidata vía @geomelon/argentina, CC0).") +
    `insert into public.provincias (slug, nombre, lat, lng, orden) values\n` +
    provincias.map((p, i) => `  (${q(p.slug)}, ${q(p.nombre)}, ${p.lat}, ${p.lng}, ${i + 1})`).join(",\n") +
    `\non conflict (slug) do update set nombre = excluded.nombre, lat = excluded.lat, lng = excluded.lng, orden = excluded.orden;\n\n` +
    `insert into public.localidades (provincia_id, slug, nombre, lat, lng, poblacion, es_capital)\nselect p.id, v.slug, v.nombre, v.lat, v.lng, v.poblacion, v.es_capital\nfrom (values\n` +
    localidades
      .map((l) => `  (${q(l.prov)}, ${q(l.slug)}, ${q(l.nombre)}, ${l.lat}, ${l.lng}, ${l.poblacion ?? "null"}, ${l.capital})`)
      .join(",\n") +
    `\n) as v(provincia, slug, nombre, lat, lng, poblacion, es_capital)\njoin public.provincias p on p.slug = v.provincia\non conflict (slug) do update set nombre = excluded.nombre, lat = excluded.lat, lng = excluded.lng, poblacion = excluded.poblacion, es_capital = excluded.es_capital;\n`,
);

writeFileSync(
  new URL("20261205000400_semilla_catalogo.sql", OUT),
  cabecera("Rubros, categorías y opciones iniciales (fuente: scripts/data/catalogo.mjs).") +
    `insert into public.rubros (slug, nombre, bajada, orden) values\n` +
    RUBROS.map((r, i) => `  (${q(r.slug)}, ${q(r.nombre)}, ${q(r.bajada)}, ${i + 1})`).join(",\n") +
    `\non conflict (slug) do update set nombre = excluded.nombre, bajada = excluded.bajada, orden = excluded.orden;\n\n` +
    `insert into public.categorias (slug, nombre, rubro, orden) values\n  ${filasCat.join(",\n  ")}\n` +
    `on conflict (slug) do update set nombre = excluded.nombre, rubro = excluded.rubro, orden = excluded.orden;\n\n` +
    `insert into public.tratamientos (slug, nombre, categoria_id, palabras, orden)\nselect v.slug, v.nombre, c.id, v.palabras, v.orden\nfrom (values\n  ${filasOpc.join(",\n  ")}\n) as v(slug, nombre, categoria, palabras, orden)\njoin public.categorias c on c.slug = v.categoria\n` +
    `on conflict (slug) do update set nombre = excluded.nombre, categoria_id = excluded.categoria_id, palabras = excluded.palabras, orden = excluded.orden;\n`,
);

const porProv = Object.groupBy(localidades, (l) => l.prov);
console.log(
  `provincias ${provincias.length}, localidades ${localidades.length}, categorías ${filasCat.length}, opciones ${filasOpc.length}`,
);
console.log(Object.entries(porProv).map(([k, v]) => `${k}:${v.length}`).join(" "));
