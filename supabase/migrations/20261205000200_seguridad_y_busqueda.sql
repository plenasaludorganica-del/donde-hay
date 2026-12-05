-- Dónde Hay: seguridad (RLS) y funciones públicas.
--
-- Lo público solo lee la geografía, el catálogo activo y los centros aprobados.
-- Las búsquedas y la lista de espera solo se escriben a través de funciones, que validan.
-- Todo lo demás es solo para admins (tabla public.admins).

-- ------------------------------------------------------------------ helpers
create or replace function public.es_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins a where a.user_id = (select auth.uid()));
$$;

create or replace function public.haversine_km(lat1 double precision, lng1 double precision, lat2 double precision, lng2 double precision)
returns double precision
language sql
immutable
parallel safe
set search_path = ''
as $$
  select 2 * 6371 * asin(sqrt(
    power(sin(radians(lat2 - lat1) / 2), 2)
    + cos(radians(lat1)) * cos(radians(lat2)) * power(sin(radians(lng2 - lng1) / 2), 2)
  ));
$$;

create or replace function public.tocar_actualizado_en()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.actualizado_en := now();
  return new;
end;
$$;

create trigger centros_actualizado_en
before update on public.centros
for each row execute function public.tocar_actualizado_en();

-- ------------------------------------------------------------------ RLS
alter table public.provincias enable row level security;
alter table public.localidades enable row level security;
alter table public.rubros enable row level security;
alter table public.categorias enable row level security;
alter table public.tratamientos enable row level security;
alter table public.centros enable row level security;
alter table public.centro_tratamientos enable row level security;
alter table public.busquedas enable row level security;
alter table public.lista_espera enable row level security;
alter table public.admins enable row level security;

-- lectura pública
create policy "lectura publica" on public.provincias for select to anon, authenticated using (true);
create policy "lectura publica" on public.localidades for select to anon, authenticated using (true);
create policy "lectura publica" on public.rubros for select to anon, authenticated using (true);
create policy "lectura publica" on public.categorias for select to anon, authenticated
  using (activa or (select public.es_admin()));
create policy "lectura publica" on public.tratamientos for select to anon, authenticated
  using (activo or (select public.es_admin()));
create policy "lectura de aprobados" on public.centros for select to anon, authenticated
  using (estado = 'aprobado' or (select public.es_admin()));
create policy "lectura de aprobados" on public.centro_tratamientos for select to anon, authenticated
  using (
    (select public.es_admin())
    or exists (select 1 from public.centros c where c.id = centro_id and c.estado = 'aprobado')
  );

-- solo admins
create policy "admin lee" on public.busquedas for select to authenticated using ((select public.es_admin()));
create policy "admin lee" on public.lista_espera for select to authenticated using ((select public.es_admin()));
create policy "admin lee" on public.admins for select to authenticated
  using (user_id = (select auth.uid()) or (select public.es_admin()));

-- escritura de admins en todas las tablas (insert, update y delete por separado,
-- para no superponer políticas de lectura)
do $$
declare
  t text;
begin
  foreach t in array array[
    'provincias', 'localidades', 'rubros', 'categorias', 'tratamientos',
    'centros', 'centro_tratamientos', 'busquedas', 'lista_espera'
  ] loop
    execute format('create policy "admin inserta" on public.%I for insert to authenticated with check ((select public.es_admin()))', t);
    execute format('create policy "admin edita" on public.%I for update to authenticated using ((select public.es_admin())) with check ((select public.es_admin()))', t);
    execute format('create policy "admin borra" on public.%I for delete to authenticated using ((select public.es_admin()))', t);
  end loop;
end;
$$;

-- privilegios explícitos: lo público solo lee; nada de escribir directo
revoke all on all tables in schema public from anon;
grant select on public.provincias, public.localidades, public.rubros, public.categorias,
  public.tratamientos, public.centros, public.centro_tratamientos to anon, authenticated;
grant insert, update, delete on all tables in schema public to authenticated;
grant select on public.busquedas, public.lista_espera, public.admins to authenticated;
revoke insert, update, delete on public.admins from authenticated;

-- ------------------------------------------------------------------ localidad más cercana
create or replace function public.localidad_cercana(p_lat double precision, p_lng double precision)
returns table (
  id integer,
  slug text,
  nombre text,
  provincia_id smallint,
  provincia_slug text,
  provincia_nombre text
)
language sql
stable
security invoker
set search_path = ''
as $$
  select l.id, l.slug, l.nombre, p.id, p.slug, p.nombre
  from public.localidades l
  join public.provincias p on p.id = l.provincia_id
  where p_lat between -56 and -21 and p_lng between -74 and -53
  order by public.haversine_km(p_lat, p_lng, l.lat, l.lng)
  limit 1;
$$;

-- ------------------------------------------------------------------ búsqueda
-- Recibe los slugs elegidos (opciones o categorías completas) y la ubicación.
-- Devuelve: modo 'todo' (centros que hacen todo), 'combo' (el más cercano para cada cosa,
-- agrupando cuando uno cubre varias) o 'nada' (sin lugares en la provincia).
-- Como máximo 3 centros. Registra la búsqueda.
create or replace function public.buscar_centros(
  p_terminos text[],
  p_localidad_id integer default null,
  p_lat double precision default null,
  p_lng double precision default null
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_loc record;
  v_lat double precision;
  v_lng double precision;
  v_reqs jsonb;
  v_n integer;
  v_cands jsonb;
  v_todo jsonb;
  v_elegidos jsonb := '[]'::jsonb;
  v_sin_mostrar jsonb := '[]'::jsonb;
  v_faltan jsonb;
  v_modo text;
  v_req jsonb;
  v_cand jsonb;
  v_idx integer;
  i integer;
begin
  if p_terminos is null or cardinality(p_terminos) = 0 or cardinality(p_terminos) > 30 then
    raise exception 'Elegí entre 1 y 30 opciones' using errcode = '22023';
  end if;
  if (p_lat is null) <> (p_lng is null)
     or (p_lat is not null and not (p_lat between -56 and -21 and p_lng between -74 and -53)) then
    raise exception 'Ubicación fuera de Argentina' using errcode = '22023';
  end if;

  -- de dónde se busca
  if p_localidad_id is null and p_lat is null then
    raise exception 'Falta la ubicación' using errcode = '22023';
  end if;
  if p_localidad_id is not null then
    select l.id, l.slug, l.nombre, l.lat, l.lng, l.provincia_id, p.slug as provincia_slug, p.nombre as provincia_nombre
      into v_loc
      from public.localidades l join public.provincias p on p.id = l.provincia_id
     where l.id = p_localidad_id;
  elsif p_lat is not null then
    select l.id, l.slug, l.nombre, l.lat, l.lng, l.provincia_id, p.slug as provincia_slug, p.nombre as provincia_nombre
      into v_loc
      from public.localidades l join public.provincias p on p.id = l.provincia_id
     order by public.haversine_km(p_lat, p_lng, l.lat, l.lng)
     limit 1;
  end if;
  if not found then
    raise exception 'Falta la ubicación' using errcode = '22023';
  end if;
  v_lat := coalesce(p_lat, v_loc.lat);
  v_lng := coalesce(p_lng, v_loc.lng);

  -- requisitos: cada slug es una opción o una categoría completa (cualquiera de sus opciones)
  select coalesce(jsonb_agg(jsonb_build_object('slug', r.slug, 'nombre', r.nombre, 'ids', to_jsonb(r.ids)) order by r.pos), '[]'::jsonb)
    into v_reqs
    from (
      select distinct on (t.term)
             t.term as slug,
             t.pos,
             coalesce(tr.nombre, c.nombre) as nombre,
             case when tr.id is not null then array[tr.id]
                  else array(select x.id from public.tratamientos x where x.categoria_id = c.id and x.activo)
             end as ids
        from unnest(p_terminos) with ordinality as t(term, pos)
        left join public.tratamientos tr on tr.slug = t.term and tr.activo
        left join public.categorias c on c.slug = t.term and c.activa
       where tr.id is not null or c.id is not null
       order by t.term, t.pos
    ) r;
  v_n := jsonb_array_length(v_reqs);
  if v_n = 0 then
    raise exception 'No reconozco esas opciones' using errcode = '22023';
  end if;

  -- centros aprobados de la provincia, con lo que cubre cada uno, del más cerca al más lejos
  with reqs as (
    select r ->> 'slug' as slug,
           o as pos,
           array(select jsonb_array_elements_text(r -> 'ids')::integer) as ids
      from jsonb_array_elements(v_reqs) with ordinality as e(r, o)
  ),
  cands as (
    select c.id, c.slug, c.nombre, c.profesional, c.whatsapp, c.instagram, c.direccion,
           l.nombre as localidad, c.lat, c.lng, c.fotos[1] as foto, c.destacado, c.verificado,
           public.haversine_km(v_lat, v_lng, c.lat, c.lng) as dist,
           array(
             select r.slug from reqs r
              where exists (
                select 1 from public.centro_tratamientos ct
                 where ct.centro_id = c.id and ct.tratamiento_id = any (r.ids)
              )
              order by r.pos
           ) as cubre
      from public.centros c
      join public.localidades l on l.id = c.localidad_id
     where c.estado = 'aprobado'
       and l.provincia_id = v_loc.provincia_id
  )
  select coalesce(jsonb_agg(
           jsonb_build_object(
             'id', x.id, 'slug', x.slug, 'nombre', x.nombre, 'profesional', x.profesional,
             'whatsapp', x.whatsapp, 'instagram', x.instagram, 'direccion', x.direccion,
             'localidad', x.localidad, 'lat', x.lat, 'lng', x.lng, 'foto', x.foto,
             'destacado', x.destacado, 'verificado', x.verificado,
             'distancia_km', round(x.dist::numeric, 1), 'cubre', to_jsonb(x.cubre)
           )
           order by round(x.dist::numeric, 1), x.destacado desc, x.dist
         ), '[]'::jsonb)
    into v_cands
    from cands x
   where cardinality(x.cubre) > 0;

  -- 1) los que hacen todo
  select coalesce(jsonb_agg(c order by o), '[]'::jsonb)
    into v_todo
    from (
      select c, o from jsonb_array_elements(v_cands) with ordinality as e(c, o)
       where jsonb_array_length(c -> 'cubre') = v_n
       order by o
       limit 3
    ) s;

  if jsonb_array_length(v_todo) > 0 then
    v_modo := 'todo';
    v_elegidos := v_todo;
  elsif jsonb_array_length(v_cands) = 0 then
    v_modo := 'nada';
  else
    -- 2) combo: para cada requisito, primero un centro ya elegido que lo haga;
    --    si no, el más cercano que lo haga. Máximo 3 lugares.
    v_modo := 'combo';
    for v_req in select r from jsonb_array_elements(v_reqs) as e(r) loop
      v_idx := null;
      for i in 0 .. jsonb_array_length(v_elegidos) - 1 loop
        if (v_elegidos -> i -> 'cubre') ? (v_req ->> 'slug') then
          v_idx := i;
          exit;
        end if;
      end loop;
      if v_idx is null then
        select c into v_cand
          from jsonb_array_elements(v_cands) with ordinality as e(c, o)
         where (c -> 'cubre') ? (v_req ->> 'slug')
         order by o
         limit 1;
        if v_cand is null then
          continue; -- nadie lo hace en la provincia: va a "faltan"
        end if;
        if jsonb_array_length(v_elegidos) >= 3 then
          v_sin_mostrar := v_sin_mostrar || jsonb_build_object('slug', v_req ->> 'slug', 'nombre', v_req ->> 'nombre');
          continue;
        end if;
        v_elegidos := v_elegidos || jsonb_build_array(v_cand || jsonb_build_object('para', '[]'::jsonb));
        v_idx := jsonb_array_length(v_elegidos) - 1;
      end if;
      v_elegidos := jsonb_set(
        v_elegidos,
        array[v_idx::text, 'para'],
        coalesce(v_elegidos -> v_idx -> 'para', '[]'::jsonb) || to_jsonb(v_req ->> 'slug')
      );
    end loop;
  end if;

  -- lo que nadie hace en la provincia
  select coalesce(jsonb_agg(jsonb_build_object('slug', r ->> 'slug', 'nombre', r ->> 'nombre') order by o), '[]'::jsonb)
    into v_faltan
    from jsonb_array_elements(v_reqs) with ordinality as e(r, o)
   where not exists (
     select 1 from jsonb_array_elements(v_cands) as c(c) where (c -> 'cubre') ? (r ->> 'slug')
   );

  insert into public.busquedas (terminos, provincia_id, localidad_id, con_ubicacion, modo, tuvo_resultados)
  values (
    array(select r ->> 'slug' from jsonb_array_elements(v_reqs) as e(r)),
    v_loc.provincia_id,
    v_loc.id,
    p_lat is not null,
    v_modo,
    v_modo <> 'nada'
  );

  return jsonb_build_object(
    'modo', v_modo,
    'localidad', jsonb_build_object('id', v_loc.id, 'slug', v_loc.slug, 'nombre', v_loc.nombre),
    'provincia', jsonb_build_object('id', v_loc.provincia_id, 'slug', v_loc.provincia_slug, 'nombre', v_loc.provincia_nombre),
    'terminos', (select jsonb_agg(jsonb_build_object('slug', r ->> 'slug', 'nombre', r ->> 'nombre')) from jsonb_array_elements(v_reqs) as e(r)),
    'centros', v_elegidos,
    'faltan', v_faltan,
    'sin_mostrar', v_sin_mostrar
  );
end;
$$;

-- ------------------------------------------------------------------ lista de espera
create or replace function public.sumarse_lista_espera(
  p_nombre text,
  p_whatsapp text,
  p_terminos text[],
  p_localidad_id integer
)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_tel text := regexp_replace(coalesce(p_whatsapp, ''), '[^0-9]', '', 'g');
  v_nombre text := btrim(coalesce(p_nombre, ''));
  v_prov smallint;
begin
  if char_length(v_nombre) not between 1 and 80 then
    raise exception 'Contanos tu nombre' using errcode = '22023';
  end if;
  if char_length(v_tel) not between 8 and 15 then
    raise exception 'Revisá el número de WhatsApp' using errcode = '22023';
  end if;
  select l.provincia_id into v_prov from public.localidades l where l.id = p_localidad_id;
  insert into public.lista_espera (nombre, whatsapp, terminos, provincia_id, localidad_id)
  values (
    v_nombre,
    v_tel,
    coalesce((select array_agg(t) from (select distinct unnest(p_terminos) as t limit 30) s), '{}'),
    v_prov,
    case when v_prov is null then null else p_localidad_id end
  );
end;
$$;

-- funciones: solo las públicas quedan abiertas
revoke execute on all functions in schema public from public, anon;
grant execute on function public.buscar_centros(text[], integer, double precision, double precision) to anon, authenticated;
grant execute on function public.sumarse_lista_espera(text, text, text[], integer) to anon, authenticated;
grant execute on function public.localidad_cercana(double precision, double precision) to anon, authenticated;
grant execute on function public.haversine_km(double precision, double precision, double precision, double precision) to anon, authenticated;
-- las políticas de lectura la consultan también para visitantes anónimos (devuelve false)
grant execute on function public.es_admin() to anon, authenticated;
