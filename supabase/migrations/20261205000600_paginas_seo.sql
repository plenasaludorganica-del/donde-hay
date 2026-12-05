-- Páginas para buscadores (Google): qué combinaciones de tratamiento + localidad existen,
-- qué muestra cada una y la ficha de cada centro.
-- Todas corren con los permisos de quien llama, así que solo ven centros aprobados (RLS).

-- ------------------------------------------------------------------ combinaciones
-- Una combinación existe si hay al menos un centro aprobado EN esa localidad que la hace.
-- El término puede ser una opción ("depilacion-laser") o una categoría entera ("unas").
create function public.paginas_seo()
returns table (termino text, localidad text, actualizado timestamptz)
language sql
stable
security invoker
set search_path = ''
as $$
  with base as (
    select t.slug as opcion, cat.slug as categoria, l.slug as localidad, c.actualizado_en
    from public.centros c
    join public.centro_tratamientos ct on ct.centro_id = c.id
    join public.tratamientos t on t.id = ct.tratamiento_id and t.activo
    join public.categorias cat on cat.id = t.categoria_id and cat.activa
    join public.localidades l on l.id = c.localidad_id
    where c.estado = 'aprobado'
  )
  select x.termino, x.localidad, max(x.actualizado_en)
  from (
    select opcion as termino, localidad, actualizado_en from base
    union all
    select categoria, localidad, actualizado_en from base
  ) x
  group by x.termino, x.localidad
  order by x.termino, x.localidad;
$$;

create function public.centros_seo()
returns table (slug text, actualizado timestamptz)
language sql
stable
security invoker
set search_path = ''
as $$
  select c.slug, c.actualizado_en from public.centros c where c.estado = 'aprobado' order by c.slug;
$$;

-- ------------------------------------------------------------------ página tratamiento + localidad
-- Devuelve null si la combinación no existe (la página responde 404).
create function public.pagina_seo(p_termino text, p_localidad text)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  with
  loc as (
    select l.id, l.slug, l.nombre, l.lat, l.lng, p.slug as prov_slug, p.nombre as prov_nombre
    from public.localidades l
    join public.provincias p on p.id = l.provincia_id
    where l.slug = p_localidad
  ),
  ter as (
    select t.slug, t.nombre, false as es_categoria, cat.slug as cat_slug, cat.nombre as cat_nombre, cat.rubro
    from public.tratamientos t
    join public.categorias cat on cat.id = t.categoria_id
    where t.slug = p_termino and t.activo and cat.activa
    union all
    select cat.slug, cat.nombre, true, cat.slug, cat.nombre, cat.rubro
    from public.categorias cat
    where cat.slug = p_termino and cat.activa
  ),
  -- las opciones que cuentan para el término (una sola, o todas las de la categoría)
  ops as (
    select t.id, t.slug, t.nombre, t.orden
    from public.tratamientos t
    join public.categorias cat on cat.id = t.categoria_id
    cross join ter
    where t.activo and cat.activa
      and (case when ter.es_categoria then cat.slug = ter.slug else t.slug = ter.slug end)
  ),
  cand as (
    select c.id, c.slug, c.nombre, c.profesional, c.whatsapp, c.instagram, c.direccion, c.lat, c.lng,
           c.fotos[1] as foto, c.destacado, c.verificado,
           l2.nombre as localidad, (c.localidad_id = loc.id) as en_la_localidad,
           public.haversine_km(loc.lat, loc.lng, c.lat, c.lng) as distancia_km,
           (
             select coalesce(jsonb_agg(o.nombre order by o.orden), '[]'::jsonb)
             from public.centro_tratamientos ct
             join ops o on o.id = ct.tratamiento_id
             where ct.centro_id = c.id
           ) as hace
    from public.centros c
    join public.localidades l2 on l2.id = c.localidad_id
    cross join loc
    where c.estado = 'aprobado'
      and exists (
        select 1 from public.centro_tratamientos ct join ops o on o.id = ct.tratamiento_id where ct.centro_id = c.id
      )
  ),
  -- primero los de la localidad, después los vecinos (hasta 30 km)
  elegidos as (
    select * from cand
    where en_la_localidad or distancia_km <= 30
    order by en_la_localidad desc, destacado desc, distancia_km
    limit 6
  ),
  -- otras localidades cercanas donde también hay
  cercanas as (
    select distinct on (l3.id) l3.slug, l3.nombre, public.haversine_km(loc.lat, loc.lng, l3.lat, l3.lng) as km
    from cand
    join public.centros c on c.id = cand.id
    join public.localidades l3 on l3.id = c.localidad_id
    cross join loc
    where l3.id <> loc.id
  ),
  -- otras cosas que se pueden buscar en esta misma localidad (categorías)
  otros as (
    select distinct cat.slug, cat.nombre, cat.orden
    from public.centros c
    join public.centro_tratamientos ct on ct.centro_id = c.id
    join public.tratamientos t on t.id = ct.tratamiento_id and t.activo
    join public.categorias cat on cat.id = t.categoria_id and cat.activa
    cross join loc
    cross join ter
    where c.estado = 'aprobado' and c.localidad_id = loc.id and cat.slug <> ter.cat_slug
  )
  select case
    when not exists (select 1 from cand where en_la_localidad) then null
    else jsonb_build_object(
      'termino', (
        select jsonb_build_object(
          'slug', ter.slug, 'nombre', ter.nombre, 'es_categoria', ter.es_categoria,
          'categoria', jsonb_build_object('slug', ter.cat_slug, 'nombre', ter.cat_nombre), 'rubro', ter.rubro
        ) from ter limit 1
      ),
      'opciones', (select coalesce(jsonb_agg(jsonb_build_object('slug', o.slug, 'nombre', o.nombre) order by o.orden), '[]'::jsonb) from ops o),
      'localidad', (select jsonb_build_object('slug', loc.slug, 'nombre', loc.nombre, 'lat', loc.lat, 'lng', loc.lng) from loc),
      'provincia', (select jsonb_build_object('slug', loc.prov_slug, 'nombre', loc.prov_nombre) from loc),
      'centros', (
        select coalesce(jsonb_agg(jsonb_build_object(
          'slug', e.slug, 'nombre', e.nombre, 'profesional', e.profesional, 'whatsapp', e.whatsapp,
          'instagram', e.instagram, 'direccion', e.direccion, 'localidad', e.localidad, 'lat', e.lat, 'lng', e.lng,
          'foto', e.foto, 'destacado', e.destacado, 'verificado', e.verificado,
          'distancia_km', round(e.distancia_km::numeric, 1), 'en_la_localidad', e.en_la_localidad, 'hace', e.hace
        ) order by e.en_la_localidad desc, e.destacado desc, e.distancia_km), '[]'::jsonb)
        from elegidos e
      ),
      'cercanas', (
        select coalesce(jsonb_agg(jsonb_build_object('slug', x.slug, 'nombre', x.nombre) order by x.km), '[]'::jsonb)
        from (select * from cercanas where km <= 80 order by km limit 8) x
      ),
      'otros', (
        select coalesce(jsonb_agg(jsonb_build_object('slug', x.slug, 'nombre', x.nombre) order by x.orden), '[]'::jsonb)
        from (select * from otros order by orden limit 10) x
      )
    )
  end;
$$;

-- ------------------------------------------------------------------ ficha del centro
create function public.ficha_centro(p_slug text)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  select jsonb_build_object(
    'slug', c.slug, 'nombre', c.nombre, 'profesional', c.profesional, 'whatsapp', c.whatsapp,
    'instagram', c.instagram, 'direccion', c.direccion, 'lat', c.lat, 'lng', c.lng,
    'descripcion', c.descripcion, 'horarios', c.horarios, 'fotos', to_jsonb(c.fotos),
    'destacado', c.destacado, 'verificado', c.verificado, 'es_ejemplo', c.es_ejemplo,
    'actualizado', c.actualizado_en,
    'localidad', jsonb_build_object('slug', l.slug, 'nombre', l.nombre),
    'provincia', jsonb_build_object('slug', p.slug, 'nombre', p.nombre),
    'categorias', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'slug', g.slug, 'nombre', g.nombre, 'rubro', g.rubro, 'opciones', g.opciones
      ) order by g.rubro desc, g.orden), '[]'::jsonb)
      from (
        select cat.slug, cat.nombre, cat.rubro, cat.orden,
               jsonb_agg(jsonb_build_object('slug', t.slug, 'nombre', t.nombre) order by t.orden) as opciones
        from public.centro_tratamientos ct
        join public.tratamientos t on t.id = ct.tratamiento_id and t.activo
        join public.categorias cat on cat.id = t.categoria_id and cat.activa
        where ct.centro_id = c.id
        group by cat.slug, cat.nombre, cat.rubro, cat.orden
      ) g
    )
  )
  from public.centros c
  join public.localidades l on l.id = c.localidad_id
  join public.provincias p on p.id = l.provincia_id
  where c.slug = p_slug and c.estado = 'aprobado';
$$;

revoke execute on function public.paginas_seo() from public;
revoke execute on function public.centros_seo() from public;
revoke execute on function public.pagina_seo(text, text) from public;
revoke execute on function public.ficha_centro(text) from public;
grant execute on function public.paginas_seo() to anon, authenticated;
grant execute on function public.centros_seo() to anon, authenticated;
grant execute on function public.pagina_seo(text, text) to anon, authenticated;
grant execute on function public.ficha_centro(text) to anon, authenticated;
