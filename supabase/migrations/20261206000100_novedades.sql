-- Novedades de la portada: notas cortas que la admin carga y saca desde el panel.
-- La portada lee las publicadas; el cambio se ve al guardar (sin volver a publicar el sitio).

create table public.novedades (
  id bigint generated always as identity primary key,
  titulo text not null check (char_length(titulo) between 3 and 140),
  texto text not null check (char_length(texto) between 3 and 700),
  fuente text not null default '' check (char_length(fuente) <= 160),
  fuente_url text check (fuente_url is null or fuente_url ~ '^https://'),
  -- categoría que se suma al buscador con el botón de la nota (opcional)
  buscar text check (buscar is null or char_length(buscar) <= 80),
  fecha date not null default current_date,
  publicada boolean not null default true,
  creada_en timestamptz not null default now()
);

create index novedades_portada on public.novedades (fecha desc, id desc) where publicada;

alter table public.novedades enable row level security;

create policy "lectura publica" on public.novedades for select to anon, authenticated
  using (publicada or (select privado.es_admin()));
create policy "admin inserta" on public.novedades for insert to authenticated
  with check ((select privado.es_admin()));
create policy "admin edita" on public.novedades for update to authenticated
  using ((select privado.es_admin())) with check ((select privado.es_admin()));
create policy "admin borra" on public.novedades for delete to authenticated
  using ((select privado.es_admin()));

revoke all on public.novedades from anon;
grant select on public.novedades to anon, authenticated;
grant insert, update, delete on public.novedades to authenticated;
