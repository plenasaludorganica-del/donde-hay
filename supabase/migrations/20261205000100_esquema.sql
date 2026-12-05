-- Dónde Hay: esquema base.
-- Geografía, catálogo (rubros > categorías > opciones), centros, búsquedas, lista de espera y admins.

-- ------------------------------------------------------------------ geografía
create table public.provincias (
  id smallint generated always as identity primary key,
  slug text not null unique,
  nombre text not null,
  lat double precision not null,
  lng double precision not null,
  orden smallint not null default 0
);

create table public.localidades (
  id integer generated always as identity primary key,
  provincia_id smallint not null references public.provincias (id),
  slug text not null unique,
  nombre text not null,
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  -- solo para ordenar y elegir las principales; nunca se muestra
  poblacion integer,
  es_capital boolean not null default false
);
create index localidades_provincia_idx on public.localidades (provincia_id);

-- ------------------------------------------------------------------ catálogo
create table public.rubros (
  id smallint generated always as identity primary key,
  slug text not null unique,
  nombre text not null,
  bajada text not null default '',
  orden smallint not null default 0
);

create table public.categorias (
  id smallint generated always as identity primary key,
  slug text not null unique,
  nombre text not null,
  rubro text not null references public.rubros (slug) on update cascade,
  orden smallint not null default 0,
  activa boolean not null default true
);
create index categorias_rubro_idx on public.categorias (rubro);

-- "tratamientos": cada opción que se puede buscar, sea un servicio o un producto.
create table public.tratamientos (
  id integer generated always as identity primary key,
  slug text not null unique,
  nombre text not null,
  categoria_id smallint not null references public.categorias (id),
  -- sinónimos y palabras para el filtro del buscador
  palabras text not null default '',
  orden smallint not null default 0,
  activo boolean not null default true
);
create index tratamientos_categoria_idx on public.tratamientos (categoria_id);

-- ------------------------------------------------------------------ centros
create type public.estado_centro as enum ('pendiente', 'aprobado', 'rechazado');

create table public.centros (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (char_length(nombre) between 2 and 120),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  profesional text check (char_length(profesional) <= 120),
  -- con código de país, sin + ni espacios: 5491122334455
  whatsapp text not null check (whatsapp ~ '^[0-9]{10,15}$'),
  instagram text check (instagram ~ '^[A-Za-z0-9._]{1,30}$'),
  direccion text check (char_length(direccion) <= 200),
  localidad_id integer not null references public.localidades (id),
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  descripcion text check (char_length(descripcion) <= 1200),
  horarios jsonb not null default '{}'::jsonb,
  -- rutas en Storage; hasta 4
  fotos text[] not null default '{}' check (cardinality(fotos) <= 4),
  estado public.estado_centro not null default 'pendiente',
  destacado boolean not null default false,
  verificado boolean not null default false,
  es_ejemplo boolean not null default false,
  consentimiento_en timestamptz,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);
create index centros_localidad_idx on public.centros (localidad_id);
create index centros_aprobados_idx on public.centros (localidad_id) where estado = 'aprobado';

create table public.centro_tratamientos (
  centro_id uuid not null references public.centros (id) on delete cascade,
  tratamiento_id integer not null references public.tratamientos (id) on delete cascade,
  primary key (centro_id, tratamiento_id)
);
create index centro_tratamientos_tratamiento_idx on public.centro_tratamientos (tratamiento_id);

-- ------------------------------------------------------------------ registro
create table public.busquedas (
  id bigint generated always as identity primary key,
  terminos text[] not null,
  provincia_id smallint references public.provincias (id),
  localidad_id integer references public.localidades (id),
  con_ubicacion boolean not null default false,
  modo text not null check (modo in ('todo', 'combo', 'nada')),
  tuvo_resultados boolean not null,
  creado_en timestamptz not null default now()
);
create index busquedas_creado_idx on public.busquedas (creado_en desc);
create index busquedas_provincia_idx on public.busquedas (provincia_id);
create index busquedas_localidad_idx on public.busquedas (localidad_id);

create table public.lista_espera (
  id bigint generated always as identity primary key,
  nombre text not null check (char_length(nombre) between 1 and 80),
  whatsapp text not null check (whatsapp ~ '^[0-9]{8,15}$'),
  terminos text[] not null default '{}',
  provincia_id smallint references public.provincias (id),
  localidad_id integer references public.localidades (id),
  avisado boolean not null default false,
  creado_en timestamptz not null default now()
);
create index lista_espera_creado_idx on public.lista_espera (creado_en desc);
create index lista_espera_provincia_idx on public.lista_espera (provincia_id);
create index lista_espera_localidad_idx on public.lista_espera (localidad_id);

-- ------------------------------------------------------------------ admins
create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  creado_en timestamptz not null default now()
);
