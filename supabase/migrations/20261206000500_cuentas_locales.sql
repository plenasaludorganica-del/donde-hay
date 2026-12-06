-- Cuentas de los locales ("Mi local"): cada centro puede tener un mail de la persona responsable.
-- Cuando esa persona crea su cuenta con ese mail y lo confirma, el centro queda vinculado y puede
-- editarlo desde /mi-local. El mail NO va en la tabla centros (que se lee en público): va aparte,
-- en centro_duenos, que solo ven la admin y la dueña de cada fila.

create table if not exists public.centro_duenos (
  centro_id uuid primary key references public.centros (id) on delete cascade,
  email text not null check (char_length(email) <= 254 and email = lower(email) and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  user_id uuid references auth.users (id) on delete set null,
  creado_en timestamptz not null default now()
);
create index if not exists centro_duenos_email on public.centro_duenos (email);
create index if not exists centro_duenos_user on public.centro_duenos (user_id);

alter table public.centro_duenos enable row level security;

drop policy if exists "admin o dueña lee" on public.centro_duenos;
create policy "admin o dueña lee" on public.centro_duenos for select to authenticated
  using ((select privado.es_admin()) or user_id = (select auth.uid()));
drop policy if exists "admin inserta" on public.centro_duenos;
create policy "admin inserta" on public.centro_duenos for insert to authenticated
  with check ((select privado.es_admin()));
drop policy if exists "admin edita" on public.centro_duenos;
create policy "admin edita" on public.centro_duenos for update to authenticated
  using ((select privado.es_admin())) with check ((select privado.es_admin()));
drop policy if exists "admin borra" on public.centro_duenos;
create policy "admin borra" on public.centro_duenos for delete to authenticated
  using ((select privado.es_admin()));

revoke all on public.centro_duenos from anon;
grant select, insert, update, delete on public.centro_duenos to authenticated;

-- Fotos que una dueña sacó de su centro: solo esas puede borrar de Storage (con su sesión).
create table if not exists privado.fotos_sueltas (
  ruta text primary key,
  user_id uuid not null,
  creada_en timestamptz not null default now()
);

create or replace function privado.foto_suelta_mia(p_ruta text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from privado.fotos_sueltas f where f.ruta = p_ruta and f.user_id = (select auth.uid())
  );
$$;
revoke all on function privado.foto_suelta_mia(text) from public, anon;
grant execute on function privado.foto_suelta_mia(text) to authenticated;

drop policy if exists "dueña ve fotos que sacó" on storage.objects;
create policy "dueña ve fotos que sacó" on storage.objects for select to authenticated
  using (bucket_id = 'fotos-centros' and privado.foto_suelta_mia(name));
drop policy if exists "dueña borra fotos que sacó" on storage.objects;
create policy "dueña borra fotos que sacó" on storage.objects for delete to authenticated
  using (bucket_id = 'fotos-centros' and privado.foto_suelta_mia(name));

-- ---------------------------------------------------------------- alta con mail

-- sumar_centro acepta un mail opcional: se guarda en centro_duenos. Si quien envía ya está
-- logueada con ese mail confirmado, el centro queda vinculado en el acto.
do $$
declare
  v_def text;
begin
  select pg_get_functiondef('privado.sumar_centro(jsonb)'::regprocedure) into v_def;
  if position('v_email' in v_def) > 0 then
    return;
  end if;
  if position(E'  k text;\nbegin\n' in v_def) = 0 or position(E'  return v_slug;\nend;' in v_def) = 0 then
    raise exception 'sumar_centro cambió: revisar a mano';
  end if;
  v_def := replace(v_def, E'  k text;\nbegin\n', $q$  k text;
  v_email text := nullif(lower(btrim(coalesce(p ->> 'email', ''))), '');
begin
  if v_email is not null and (char_length(v_email) > 254 or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$') then
    raise exception 'Revisá el mail' using errcode = '22023';
  end if;
$q$);
  v_def := replace(v_def, E'  return v_slug;\nend;', $q$  if v_email is not null then
    insert into public.centro_duenos (centro_id, email, user_id)
    values (
      v_id,
      v_email,
      (select u.id from auth.users u
        where u.id = (select auth.uid()) and lower(u.email) = v_email and u.email_confirmed_at is not null)
    );
  end if;

  return v_slug;
end;$q$);
  execute v_def;
end;
$$;

-- ---------------------------------------------------------------- panel de la dueña

-- Los centros de la persona logueada. Antes vincula los que tengan su mail (ya confirmado).
create or replace function privado.mis_centros()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_email text;
begin
  if v_uid is null then
    return '[]'::jsonb;
  end if;
  select lower(u.email) into v_email from auth.users u where u.id = v_uid and u.email_confirmed_at is not null;
  if v_email is not null then
    update public.centro_duenos d set user_id = v_uid where d.user_id is null and d.email = v_email;
  end if;

  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', c.id,
      'nombre', c.nombre,
      'slug', c.slug,
      'estado', c.estado,
      'profesional', c.profesional,
      'whatsapp', c.whatsapp,
      'instagram', c.instagram,
      'direccion', c.direccion,
      'localidad_id', c.localidad_id,
      'provincia_id', l.provincia_id,
      'lat', c.lat,
      'lng', c.lng,
      'horarios', c.horarios,
      'fotos', c.fotos,
      'descripcion', c.descripcion,
      'tratamientos', coalesce((
        select jsonb_agg(t.slug order by t.slug)
          from public.centro_tratamientos ct join public.tratamientos t on t.id = ct.tratamiento_id
         where ct.centro_id = c.id
      ), '[]'::jsonb)
    ) order by c.creado_en)
      from public.centro_duenos d
      join public.centros c on c.id = d.centro_id
      left join public.localidades l on l.id = c.localidad_id
     where d.user_id = v_uid
  ), '[]'::jsonb);
end;
$$;

-- La dueña guarda su centro. Solo los datos de la ficha: el estado, las marcas y la dirección
-- de la página los maneja la admin. Devuelve las fotos que sacó (para borrarlas de Storage).
create or replace function privado.guardar_mi_centro(p_id uuid, p jsonb)
returns text[]
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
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
  v_antes text[];
  v_sacadas text[];
  v_loc record;
  v_n integer;
  k text;
begin
  if v_uid is null or not exists (
    select 1 from public.centro_duenos d where d.centro_id = p_id and d.user_id = v_uid
  ) then
    raise exception 'No encontramos tu centro. Volvé a entrar.' using errcode = '22023';
  end if;
  select c.fotos into v_antes from public.centros c where c.id = p_id;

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

  select l.id, l.lat, l.lng into v_loc from public.localidades l where l.id = v_loc_id;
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

  -- fotos: las que ya tenía el centro o nuevas subidas a pendientes/
  if cardinality(v_fotos) > 4 or exists (
    select 1 from unnest(v_fotos) f
     where f <> all (v_antes) and f !~ '^pendientes/[0-9a-f-]{36}/[0-3]\.(webp|jpg)$'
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

  update public.centros c set
    nombre = v_nombre,
    profesional = v_prof,
    whatsapp = v_tel,
    instagram = v_ig,
    direccion = v_dir,
    localidad_id = v_loc.id,
    lat = v_lat,
    lng = v_lng,
    descripcion = v_desc,
    horarios = v_horarios,
    fotos = v_fotos,
    -- si estaba rechazado y lo corrigió, vuelve a revisión
    estado = case when c.estado = 'rechazado' then 'pendiente'::public.estado_centro else c.estado end
  where c.id = p_id;

  delete from public.centro_tratamientos ct
   where ct.centro_id = p_id
     and ct.tratamiento_id not in (select t.id from public.tratamientos t where t.slug = any (v_trats));
  insert into public.centro_tratamientos (centro_id, tratamiento_id)
  select p_id, t.id from public.tratamientos t where t.slug = any (v_trats)
  on conflict do nothing;

  v_sacadas := array(select f from unnest(v_antes) f where f <> all (v_fotos) and f !~ '^https?:');
  insert into privado.fotos_sueltas (ruta, user_id)
  select f, v_uid from unnest(v_sacadas) f
  on conflict (ruta) do update set user_id = excluded.user_id;

  return v_sacadas;
end;
$$;

-- La dueña saca su centro de Dónde Hay (Ley 25.326). Devuelve las fotos para borrarlas.
create or replace function privado.borrar_mi_centro(p_id uuid)
returns text[]
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_fotos text[];
begin
  if v_uid is null or not exists (
    select 1 from public.centro_duenos d where d.centro_id = p_id and d.user_id = v_uid
  ) then
    raise exception 'No encontramos tu centro. Volvé a entrar.' using errcode = '22023';
  end if;
  delete from public.centros c where c.id = p_id returning c.fotos into v_fotos;
  v_fotos := array(select f from unnest(coalesce(v_fotos, '{}')) f where f !~ '^https?:');
  insert into privado.fotos_sueltas (ruta, user_id)
  select f, v_uid from unnest(v_fotos) f
  on conflict (ruta) do update set user_id = excluded.user_id;
  return v_fotos;
end;
$$;

revoke all on function privado.mis_centros() from public, anon;
revoke all on function privado.guardar_mi_centro(uuid, jsonb) from public, anon;
revoke all on function privado.borrar_mi_centro(uuid) from public, anon;
grant execute on function privado.mis_centros() to authenticated;
grant execute on function privado.guardar_mi_centro(uuid, jsonb) to authenticated;
grant execute on function privado.borrar_mi_centro(uuid) to authenticated;

create or replace function public.mis_centros()
returns jsonb language sql set search_path = '' as $$ select privado.mis_centros(); $$;
create or replace function public.guardar_mi_centro(p_id uuid, p jsonb)
returns text[] language sql set search_path = '' as $$ select privado.guardar_mi_centro(p_id, p); $$;
create or replace function public.borrar_mi_centro(p_id uuid)
returns text[] language sql set search_path = '' as $$ select privado.borrar_mi_centro(p_id); $$;

revoke all on function public.mis_centros() from public, anon;
revoke all on function public.guardar_mi_centro(uuid, jsonb) from public, anon;
revoke all on function public.borrar_mi_centro(uuid) from public, anon;
grant execute on function public.mis_centros() to authenticated;
grant execute on function public.guardar_mi_centro(uuid, jsonb) to authenticated;
grant execute on function public.borrar_mi_centro(uuid) to authenticated;
