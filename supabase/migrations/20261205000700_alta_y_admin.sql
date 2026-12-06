-- Etapa 5: alta de centros ("Sumá tu centro"), fotos en Storage y estadísticas para la admin.

-- ------------------------------------------------------------------ búsquedas: qué faltó
-- Para "búsquedas sin resultados": lo que la persona pidió y nadie hace en su provincia.
alter table public.busquedas add column if not exists faltan text[] not null default '{}';

CREATE OR REPLACE FUNCTION privado.buscar_centros(p_terminos text[], p_localidad_id integer DEFAULT NULL::integer, p_lat double precision DEFAULT NULL::double precision, p_lng double precision DEFAULT NULL::double precision)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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

  insert into public.busquedas (terminos, provincia_id, localidad_id, con_ubicacion, modo, tuvo_resultados, faltan)
  values (
    array(select r ->> 'slug' from jsonb_array_elements(v_reqs) as e(r)),
    v_loc.provincia_id,
    v_loc.id,
    p_lat is not null,
    v_modo,
    v_modo <> 'nada',
    case when v_modo = 'nada'
      then array(select r ->> 'slug' from jsonb_array_elements(v_reqs) as e(r))
      else array(select x ->> 'slug' from jsonb_array_elements(v_faltan) as e(x))
    end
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
$function$;

-- ------------------------------------------------------------------ fotos
-- Bucket público para leer. Lo público solo sube a pendientes/ (imágenes, hasta 5 MB, sin
-- pisar archivos); la admin puede todo.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos-centros', 'fotos-centros', true, 5242880, array['image/webp', 'image/jpeg'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy "alta sube fotos pendientes" on storage.objects for insert to anon, authenticated
  with check (
    bucket_id = 'fotos-centros'
    and (storage.foldername(name))[1] = 'pendientes'
    and name ~ '^pendientes/[0-9a-f-]{36}/[0-3]\.(webp|jpg)$'
  );
create policy "admin lee fotos" on storage.objects for select to authenticated
  using (bucket_id = 'fotos-centros' and (select privado.es_admin()));
create policy "admin edita fotos" on storage.objects for update to authenticated
  using (bucket_id = 'fotos-centros' and (select privado.es_admin()))
  with check (bucket_id = 'fotos-centros' and (select privado.es_admin()));
create policy "admin borra fotos" on storage.objects for delete to authenticated
  using (bucket_id = 'fotos-centros' and (select privado.es_admin()));

-- ------------------------------------------------------------------ alta de centros
-- Valida todo y deja el centro "pendiente" hasta que la admin lo apruebe.
create function privado.sumar_centro(p jsonb)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_nombre text := btrim(coalesce(p ->> 'nombre', ''));
  v_prof text := nullif(btrim(coalesce(p ->> 'profesional', '')), '');
  v_tel text := regexp_replace(coalesce(p ->> 'whatsapp', ''), '[^0-9]', '', 'g');
  v_ig text := nullif(btrim(coalesce(p ->> 'instagram', '')), '');
  v_dir text := nullif(btrim(coalesce(p ->> 'direccion', '')), '');
  v_desc text := nullif(btrim(coalesce(p ->> 'descripcion', '')), '');
  v_loc_id integer := (p ->> 'localidad_id')::integer;
  v_lat double precision := (p ->> 'lat')::double precision;
  v_lng double precision := (p ->> 'lng')::double precision;
  v_horarios jsonb := coalesce(p -> 'horarios', '{}'::jsonb);
  v_fotos text[] := coalesce(array(select jsonb_array_elements_text(p -> 'fotos')), '{}');
  v_trats text[] := coalesce(array(select distinct jsonb_array_elements_text(p -> 'tratamientos')), '{}');
  v_base text := coalesce(p ->> 'slug', '');
  v_loc record;
  v_slug text;
  v_id uuid;
  v_n integer;
  k text;
begin
  if char_length(v_nombre) not between 2 and 120 then
    raise exception 'Contanos el nombre del centro' using errcode = '22023';
  end if;
  if v_prof is not null and char_length(v_prof) > 120 then
    raise exception 'El nombre de la profesional es muy largo' using errcode = '22023';
  end if;
  if v_tel !~ '^549[0-9]{10}$' then
    raise exception 'Revisá el WhatsApp: código de área y número, sin el 0 ni el 15' using errcode = '22023';
  end if;
  if v_ig is not null and v_ig !~ '^[A-Za-z0-9._]{1,30}$' then
    raise exception 'Revisá el usuario de Instagram' using errcode = '22023';
  end if;
  if v_dir is null or char_length(v_dir) > 200 then
    raise exception 'Contanos la dirección' using errcode = '22023';
  end if;
  if v_desc is not null and char_length(v_desc) > 1200 then
    raise exception 'La descripción puede tener hasta 1200 caracteres' using errcode = '22023';
  end if;

  select l.id, l.slug, l.lat, l.lng into v_loc from public.localidades l where l.id = v_loc_id;
  if v_loc.id is null then
    raise exception 'Elegí provincia y localidad' using errcode = '22023';
  end if;
  if v_lat is null or v_lng is null or public.haversine_km(v_loc.lat, v_loc.lng, v_lat, v_lng) > 60 then
    raise exception 'Marcá el lugar en el mapa, cerca de la localidad que elegiste' using errcode = '22023';
  end if;

  if jsonb_typeof(v_horarios) <> 'object' then
    raise exception 'Revisá los horarios' using errcode = '22023';
  end if;
  for k in select jsonb_object_keys(v_horarios) loop
    if k not in ('lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo')
       or jsonb_typeof(v_horarios -> k) <> 'string'
       or char_length(v_horarios ->> k) > 60 then
      raise exception 'Revisá los horarios' using errcode = '22023';
    end if;
  end loop;

  if cardinality(v_fotos) > 4 or exists (
    select 1 from unnest(v_fotos) f where f !~ '^pendientes/[0-9a-f-]{36}/[0-3]\.(webp|jpg)$'
  ) then
    raise exception 'Revisá las fotos' using errcode = '22023';
  end if;

  if cardinality(v_trats) not between 1 and 80 then
    raise exception 'Elegí al menos un tratamiento o producto' using errcode = '22023';
  end if;
  select count(*) into v_n
    from public.tratamientos t join public.categorias c on c.id = t.categoria_id
   where t.slug = any (v_trats) and t.activo and c.activa;
  if v_n <> cardinality(v_trats) then
    raise exception 'Revisá la lista de tratamientos' using errcode = '22023';
  end if;

  -- freno a envíos repetidos o masivos
  if exists (
    select 1 from public.centros c
     where c.whatsapp = v_tel and c.estado = 'pendiente' and c.creado_en > now() - interval '1 day'
  ) then
    raise exception 'Ya recibimos un centro con este WhatsApp. Lo estamos revisando.' using errcode = '22023';
  end if;
  if (select count(*) from public.centros c where c.estado = 'pendiente' and c.creado_en > now() - interval '1 hour') >= 30 then
    raise exception 'Estamos recibiendo muchos pedidos. Probá de nuevo en un rato.' using errcode = '22023';
  end if;

  -- dirección única: nombre-localidad, y si ya existe, con un número
  if v_base !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or char_length(v_base) > 90 then
    raise exception 'Revisá el nombre del centro' using errcode = '22023';
  end if;
  v_slug := v_base;
  v_n := 2;
  while exists (select 1 from public.centros c where c.slug = v_slug) loop
    v_slug := v_base || '-' || v_n;
    v_n := v_n + 1;
  end loop;

  insert into public.centros (
    nombre, slug, profesional, whatsapp, instagram, direccion, localidad_id, lat, lng,
    descripcion, horarios, fotos, estado, consentimiento_en
  ) values (
    v_nombre, v_slug, v_prof, v_tel, v_ig, v_dir, v_loc.id, v_lat, v_lng,
    v_desc, v_horarios, v_fotos, 'pendiente', now()
  ) returning id into v_id;

  insert into public.centro_tratamientos (centro_id, tratamiento_id)
  select v_id, t.id from public.tratamientos t where t.slug = any (v_trats);

  return v_slug;
end;
$$;

revoke execute on function privado.sumar_centro(jsonb) from public;
grant execute on function privado.sumar_centro(jsonb) to anon, authenticated;

create function public.sumar_centro(p jsonb)
returns text
language sql
volatile
security invoker
set search_path = ''
as $$
  select privado.sumar_centro(p);
$$;

revoke execute on function public.sumar_centro(jsonb) from public;
grant execute on function public.sumar_centro(jsonb) to anon, authenticated;

-- ------------------------------------------------------------------ estadísticas (solo admin)
create function public.estadisticas_busquedas(p_dias integer default 30)
returns jsonb
language plpgsql
stable
security invoker
set search_path = ''
as $$
declare
  v_desde timestamptz := now() - make_interval(days => greatest(1, least(coalesce(p_dias, 30), 3650)));
begin
  if not (select privado.es_admin()) then
    raise exception 'Solo para la admin' using errcode = '42501';
  end if;

  return (
    with
    b as (select * from public.busquedas where creado_en >= v_desde),
    nombres as (
      select slug, nombre from public.tratamientos
      union all
      select slug, nombre from public.categorias
    ),
    term as (
      select unnest(b.terminos) as slug, b.provincia_id, b.localidad_id, b.tuvo_resultados from b
    ),
    falta as (
      select unnest(b.faltan) as slug, b.provincia_id, b.localidad_id from b
    )
    select jsonb_build_object(
      'total', (select count(*) from b),
      'sin_resultados', (select count(*) from b where not tuvo_resultados),
      'con_faltantes', (select count(*) from b where cardinality(faltan) > 0),
      'mas_buscado', (
        select coalesce(jsonb_agg(jsonb_build_object('slug', x.slug, 'nombre', coalesce(n.nombre, x.slug), 'veces', x.veces) order by x.veces desc, x.slug), '[]'::jsonb)
        from (select slug, count(*) as veces from term group by slug order by veces desc, slug limit 20) x
        left join nombres n on n.slug = x.slug
      ),
      'por_provincia', (
        select coalesce(jsonb_agg(jsonb_build_object('provincia', p.nombre, 'veces', z.veces, 'top', z.top) order by z.veces desc), '[]'::jsonb)
        from (
          select t.provincia_id, count(*) as veces,
                 (select jsonb_agg(jsonb_build_object('nombre', coalesce(n.nombre, y.slug), 'veces', y.veces) order by y.veces desc, y.slug)
                    from (select slug, count(*) as veces from term t2 where t2.provincia_id = t.provincia_id
                          group by slug order by veces desc, slug limit 5) y
                    left join nombres n on n.slug = y.slug) as top
          from term t where t.provincia_id is not null
          group by t.provincia_id
        ) z join public.provincias p on p.id = z.provincia_id
      ),
      'por_localidad', (
        select coalesce(jsonb_agg(jsonb_build_object('localidad', l.nombre, 'provincia', p.nombre, 'veces', z.veces) order by z.veces desc), '[]'::jsonb)
        from (select localidad_id, count(*) as veces from b where localidad_id is not null group by localidad_id order by veces desc limit 15) z
        join public.localidades l on l.id = z.localidad_id
        join public.provincias p on p.id = l.provincia_id
      ),
      'faltantes', (
        select coalesce(jsonb_agg(jsonb_build_object(
          'nombre', coalesce(n.nombre, z.slug), 'localidad', l.nombre, 'provincia', p.nombre, 'veces', z.veces
        ) order by z.veces desc, z.slug), '[]'::jsonb)
        from (select slug, localidad_id, count(*) as veces from falta group by slug, localidad_id order by veces desc, slug limit 30) z
        left join nombres n on n.slug = z.slug
        left join public.localidades l on l.id = z.localidad_id
        left join public.provincias p on p.id = l.provincia_id
      )
    )
  );
end;
$$;

revoke execute on function public.estadisticas_busquedas(integer) from public;
grant execute on function public.estadisticas_busquedas(integer) to authenticated;

create index if not exists centros_estado_creado_idx on public.centros (estado, creado_en desc);
