-- Una opción puede mostrarse también en otras categorías (ej.: botox en Tratamientos faciales
-- y en Medicina estética). Sigue siendo UNA sola opción: los centros la marcan una vez y la
-- búsqueda no se parte en dos. La categoría propia sigue siendo categoria_id.

alter table public.tratamientos
  add column if not exists tambien_en integer[] not null default '{}';

-- Buscar "todo en <categoría>" incluye las opciones que también se muestran ahí.
-- Se reescribe solo esa línea de la función, para no copiar la función entera.
do $$
declare
  v_def text;
  v_viejo text := 'where x.categoria_id = c.id and x.activo';
  v_nuevo text := 'where (x.categoria_id = c.id or c.id = any (x.tambien_en)) and x.activo';
begin
  select pg_get_functiondef('privado.buscar_centros(text[], integer, double precision, double precision)'::regprocedure)
    into v_def;
  if position(v_nuevo in v_def) = 0 then
    if position(v_viejo in v_def) = 0 then
      raise exception 'buscar_centros cambió: revisar a mano';
    end if;
    execute replace(v_def, v_viejo, v_nuevo);
  end if;
end;
$$;

-- Páginas por zona: la página de una categoría también cuenta las opciones que se muestran ahí.
do $$
declare
  v_def text;
  v_viejo text := $q$    select t.id, t.slug, t.nombre, t.orden
    from public.tratamientos t
    join public.categorias cat on cat.id = t.categoria_id
    cross join ter
    where t.activo and cat.activa
      and (case when ter.es_categoria then cat.slug = ter.slug else t.slug = ter.slug end)$q$;
  v_nuevo text := $q$    select t.id, t.slug, t.nombre, t.orden
    from public.tratamientos t
    cross join ter
    where t.activo
      and exists (
        select 1 from public.categorias cat
        where (cat.id = t.categoria_id or cat.id = any (t.tambien_en)) and cat.activa
          and (case when ter.es_categoria then cat.slug = ter.slug else t.slug = ter.slug end)
      )$q$;
begin
  select pg_get_functiondef('public.pagina_seo(text, text)'::regprocedure) into v_def;
  if position(v_nuevo in v_def) = 0 then
    if position(v_viejo in v_def) = 0 then
      raise exception 'pagina_seo cambió: revisar a mano';
    end if;
    execute replace(v_def, v_viejo, v_nuevo);
  end if;

  select pg_get_functiondef('public.paginas_seo()'::regprocedure) into v_def;
  v_viejo := $q$    join public.categorias cat on cat.id = t.categoria_id and cat.activa
    join public.localidades l on l.id = c.localidad_id$q$;
  v_nuevo := $q$    join public.categorias cat on (cat.id = t.categoria_id or cat.id = any (t.tambien_en)) and cat.activa
    join public.localidades l on l.id = c.localidad_id$q$;
  if position(v_nuevo in v_def) = 0 then
    if position(v_viejo in v_def) = 0 then
      raise exception 'paginas_seo cambió: revisar a mano';
    end if;
    execute replace(v_def, v_viejo, v_nuevo);
  end if;
end;
$$;

-- Botox, rellenos e hilos tensores: propios de Tratamientos faciales y también en Medicina estética.
update public.tratamientos t
   set tambien_en = array[(select id from public.categorias where slug = 'medicina-estetica')]
 where t.slug in ('toxina-botulinica', 'rellenos-con-acido-hialuronico', 'hilos-tensores');
