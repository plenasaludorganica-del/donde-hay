// Datos mínimos para el laboratorio visual. En la fase 2 se reemplazan por Supabase.

export type Tratamiento = { slug: string; nombre: string; corto: string };

export const TRATAMIENTOS: Tratamiento[] = [
  { slug: "depilacion-laser", nombre: "Depilación láser", corto: "depilación láser" },
  { slug: "depilacion-cera", nombre: "Depilación con cera", corto: "depilación con cera" },
  { slug: "unas", nombre: "Uñas", corto: "uñas" },
  { slug: "pestanas", nombre: "Pestañas", corto: "pestañas" },
  { slug: "cejas", nombre: "Cejas", corto: "cejas" },
  { slug: "limpieza-facial", nombre: "Limpieza facial", corto: "limpieza facial" },
  { slug: "peeling", nombre: "Peeling", corto: "peeling" },
  { slug: "dermaplaning", nombre: "Dermaplaning", corto: "dermaplaning" },
  { slug: "masajes", nombre: "Masajes", corto: "masajes" },
  { slug: "masajes-reductores", nombre: "Masajes reductores", corto: "masajes reductores" },
  { slug: "drenaje-linfatico", nombre: "Drenaje linfático", corto: "drenaje linfático" },
  { slug: "radiofrecuencia", nombre: "Radiofrecuencia", corto: "radiofrecuencia" },
  { slug: "maquillaje", nombre: "Maquillaje", corto: "maquillaje" },
  { slug: "peluqueria", nombre: "Peluquería", corto: "peluquería" },
  { slug: "bronceado", nombre: "Bronceado", corto: "bronceado" },
];

export type Provincia = { slug: string; nombre: string; capital: string; lat: number; lng: number };

export const PROVINCIAS: Provincia[] = [
  { slug: "buenos-aires", nombre: "Buenos Aires", capital: "La Plata", lat: -34.921, lng: -57.955 },
  { slug: "caba", nombre: "Ciudad de Buenos Aires", capital: "CABA", lat: -34.6037, lng: -58.3816 },
  { slug: "catamarca", nombre: "Catamarca", capital: "San Fernando del Valle de Catamarca", lat: -28.4696, lng: -65.7795 },
  { slug: "chaco", nombre: "Chaco", capital: "Resistencia", lat: -27.4514, lng: -58.9867 },
  { slug: "chubut", nombre: "Chubut", capital: "Rawson", lat: -43.3002, lng: -65.1023 },
  { slug: "cordoba", nombre: "Córdoba", capital: "Córdoba", lat: -31.4201, lng: -64.1888 },
  { slug: "corrientes", nombre: "Corrientes", capital: "Corrientes", lat: -27.4692, lng: -58.8306 },
  { slug: "entre-rios", nombre: "Entre Ríos", capital: "Paraná", lat: -31.7319, lng: -60.5238 },
  { slug: "formosa", nombre: "Formosa", capital: "Formosa", lat: -26.1775, lng: -58.1781 },
  { slug: "jujuy", nombre: "Jujuy", capital: "San Salvador de Jujuy", lat: -24.1858, lng: -65.2995 },
  { slug: "la-pampa", nombre: "La Pampa", capital: "Santa Rosa", lat: -36.6167, lng: -64.2833 },
  { slug: "la-rioja", nombre: "La Rioja", capital: "La Rioja", lat: -29.4131, lng: -66.8558 },
  { slug: "mendoza", nombre: "Mendoza", capital: "Mendoza", lat: -32.8895, lng: -68.8458 },
  { slug: "misiones", nombre: "Misiones", capital: "Posadas", lat: -27.3671, lng: -55.8961 },
  { slug: "neuquen", nombre: "Neuquén", capital: "Neuquén", lat: -38.9516, lng: -68.0591 },
  { slug: "rio-negro", nombre: "Río Negro", capital: "Viedma", lat: -40.8135, lng: -62.9967 },
  { slug: "salta", nombre: "Salta", capital: "Salta", lat: -24.7821, lng: -65.4232 },
  { slug: "san-juan", nombre: "San Juan", capital: "San Juan", lat: -31.5375, lng: -68.5364 },
  { slug: "san-luis", nombre: "San Luis", capital: "San Luis", lat: -33.3017, lng: -66.3378 },
  { slug: "santa-cruz", nombre: "Santa Cruz", capital: "Río Gallegos", lat: -51.623, lng: -69.2168 },
  { slug: "santa-fe", nombre: "Santa Fe", capital: "Santa Fe", lat: -31.6333, lng: -60.7 },
  { slug: "santiago-del-estero", nombre: "Santiago del Estero", capital: "Santiago del Estero", lat: -27.7951, lng: -64.2615 },
  { slug: "tierra-del-fuego", nombre: "Tierra del Fuego", capital: "Ushuaia", lat: -54.8019, lng: -68.303 },
  { slug: "tucuman", nombre: "Tucumán", capital: "San Miguel de Tucumán", lat: -26.8083, lng: -65.2176 },
];

/** Ciudades donde se pueden "encender" luces al elegir tratamientos. */
export const CIUDADES: Array<{ nombre: string; lat: number; lng: number }> = [
  ...PROVINCIAS.map((p) => ({ nombre: p.capital, lat: p.lat, lng: p.lng })),
  { nombre: "Rosario", lat: -32.9442, lng: -60.6505 },
  { nombre: "Mar del Plata", lat: -38.0055, lng: -57.5426 },
  { nombre: "Bahía Blanca", lat: -38.7196, lng: -62.2724 },
  { nombre: "Quilmes", lat: -34.7206, lng: -58.2546 },
  { nombre: "San Carlos de Bariloche", lat: -41.1335, lng: -71.3103 },
  { nombre: "Comodoro Rivadavia", lat: -45.8641, lng: -67.4966 },
  { nombre: "Río Cuarto", lat: -33.1232, lng: -64.3493 },
  { nombre: "Villa María", lat: -32.4075, lng: -63.2402 },
  { nombre: "Tandil", lat: -37.3217, lng: -59.1332 },
  { nombre: "San Rafael", lat: -34.6177, lng: -68.3301 },
  { nombre: "Pilar", lat: -34.4587, lng: -58.9142 },
  { nombre: "Puerto Madryn", lat: -42.7692, lng: -65.0385 },
];

/** Ciudades que se encienden con un tratamiento (determinista, solo para el laboratorio). */
export function ciudadesPara(slug: string): number[] {
  let h = 2166136261;
  for (const c of slug) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const out: number[] = [];
  for (let i = 0; i < 6; i++) {
    h = Math.imul(h ^ (h >>> 13), 0x5bd1e995);
    out.push(Math.abs(h) % CIUDADES.length);
  }
  return out;
}

export function listaEnProsa(items: string[]) {
  if (items.length === 0) return "";
  if (items.length === 1) return items[0];
  // "y" pasa a "e" delante de palabras que empiezan con sonido i
  const last = items[items.length - 1];
  const nexo = /^(i|hi)[^aeou]/i.test(last) ? "e" : "y";
  return `${items.slice(0, -1).join(", ")} ${nexo} ${last}`;
}

/** Centro de ejemplo que se revela al buscar en el laboratorio. */
export const CENTRO_DEMO = {
  nombre: "Estudio Alma",
  profesional: "Carolina Ríos",
  direccion: "Av. Rivadavia 412",
  instagram: "estudioalma.ok",
  whatsapp: "5491100000000",
};

export function mensajeWhatsApp(tratamientos: string[]) {
  return `Hola! Te encontré en Dónde Hay. Me quiero hacer: ${listaEnProsa(tratamientos)}. ¿Tenés turno?`;
}
