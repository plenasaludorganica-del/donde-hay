-- Herramientas pagas para los centros (turnero, agenda y demás, hechas aparte).
-- Dónde Hay es gratis: acá solo se muestran como publicidad en los lugares que ven los dueños
-- de centros (Sumá tu centro, Mi local), con un link a cada app. Las carga la admin.

create table if not exists public.herramientas (
  id integer generated always as identity primary key,
  nombre text not null check (char_length(nombre) between 2 and 80),
  texto text not null check (char_length(texto) between 3 and 300),
  url text not null check (url ~ '^https://[^\s]+$' and char_length(url) <= 500),
  boton text check (boton is null or char_length(boton) between 2 and 40),
  imagen text check (imagen is null or imagen ~ '^pendientes/[0-9a-f-]{36}/[0-3]\.(webp|jpg)$'),
  orden integer not null default 0,
  publicada boolean not null default true,
  creada_en timestamptz not null default now()
);

alter table public.herramientas enable row level security;

drop policy if exists "lectura de publicadas" on public.herramientas;
create policy "lectura de publicadas" on public.herramientas for select to anon, authenticated
  using (publicada or (select privado.es_admin()));
drop policy if exists "admin inserta" on public.herramientas;
create policy "admin inserta" on public.herramientas for insert to authenticated
  with check ((select privado.es_admin()));
drop policy if exists "admin edita" on public.herramientas;
create policy "admin edita" on public.herramientas for update to authenticated
  using ((select privado.es_admin())) with check ((select privado.es_admin()));
drop policy if exists "admin borra" on public.herramientas;
create policy "admin borra" on public.herramientas for delete to authenticated
  using ((select privado.es_admin()));

grant select on public.herramientas to anon;
grant select, insert, update, delete on public.herramientas to authenticated;
