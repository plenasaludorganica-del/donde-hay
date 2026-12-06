export type RubroSlug = "servicios" | "productos";

/** `prestada`: la opción es de otra categoría y se muestra también en esta (es la misma opción). */
export type Opcion = { slug: string; nombre: string; palabras: string; prestada?: boolean };
export type Categoria = { slug: string; nombre: string; rubro: RubroSlug; opciones: Opcion[] };
export type Rubro = { slug: RubroSlug; nombre: string; bajada: string; categorias: Categoria[] };

/** lat y lng vienen cuando se leen de la tabla (sirven para ubicar el punto en el mapa 3D) */
export type Provincia = { id: number; slug: string; nombre: string; lat?: number; lng?: number };
export type Localidad = { id: number; slug: string; nombre: string; lat?: number; lng?: number };
export type LugarCercano = Localidad & { provincia: Provincia };

/** Lo que elige la persona: una opción puntual o una categoría completa (cualquiera de sus opciones). */
export type Termino = { slug: string; nombre: string; rubro: RubroSlug; esCategoria: boolean };

export type CentroResultado = {
  id: string;
  slug: string;
  nombre: string;
  profesional: string | null;
  whatsapp: string;
  instagram: string | null;
  direccion: string | null;
  localidad: string;
  lat: number;
  lng: number;
  foto: string | null;
  destacado: boolean;
  verificado: boolean;
  distancia_km: number;
  /** slugs buscados que hace */
  cubre: string[];
  /** en el combo: para qué lo elegimos */
  para?: string[];
};

export type Resultado = {
  modo: "todo" | "combo" | "nada";
  localidad: Localidad;
  provincia: Provincia;
  terminos: Array<{ slug: string; nombre: string }>;
  centros: CentroResultado[];
  faltan: Array<{ slug: string; nombre: string }>;
  sin_mostrar: Array<{ slug: string; nombre: string }>;
};

/* ---------- páginas para buscadores ---------- */
export type Enlace = { slug: string; nombre: string };

export type CentroPagina = {
  slug: string;
  nombre: string;
  profesional: string | null;
  whatsapp: string;
  instagram: string | null;
  direccion: string | null;
  localidad: string;
  lat: number;
  lng: number;
  foto: string | null;
  destacado: boolean;
  verificado: boolean;
  distancia_km: number;
  en_la_localidad: boolean;
  /** lo que hace (o tiene) de lo que se busca en la página */
  hace: string[];
};

export type PaginaSeo = {
  termino: { slug: string; nombre: string; es_categoria: boolean; categoria: Enlace; rubro: RubroSlug };
  opciones: Enlace[];
  localidad: Enlace & { lat: number; lng: number };
  provincia: Enlace;
  centros: CentroPagina[];
  /** localidades cercanas donde también hay */
  cercanas: Enlace[];
  /** otras categorías que hay en la misma localidad */
  otros: Enlace[];
};

export type FichaCentro = {
  slug: string;
  nombre: string;
  profesional: string | null;
  whatsapp: string;
  instagram: string | null;
  direccion: string | null;
  lat: number;
  lng: number;
  descripcion: string | null;
  horarios: Record<string, string>;
  fotos: string[];
  destacado: boolean;
  verificado: boolean;
  es_ejemplo: boolean;
  actualizado: string;
  localidad: Enlace;
  provincia: Enlace;
  categorias: Array<Enlace & { rubro: RubroSlug; opciones: Enlace[] }>;
};
