-- Las funciones con permisos elevados pasan a un esquema que la API no expone.
-- En public quedan solo puertas de entrada que corren con los permisos de quien llama.

create schema if not exists privado;
revoke all on schema privado from public;
grant usage on schema privado to anon, authenticated;

-- las políticas apuntan a la función por su id, así que siguen funcionando
alter function public.es_admin() set schema privado;
alter function public.buscar_centros(text[], integer, double precision, double precision) set schema privado;
alter function public.sumarse_lista_espera(text, text, text[], integer) set schema privado;

revoke execute on all functions in schema privado from public;
grant execute on function privado.es_admin() to anon, authenticated;
grant execute on function privado.buscar_centros(text[], integer, double precision, double precision) to anon, authenticated;
grant execute on function privado.sumarse_lista_espera(text, text, text[], integer) to anon, authenticated;

create function public.buscar_centros(
  p_terminos text[],
  p_localidad_id integer default null,
  p_lat double precision default null,
  p_lng double precision default null
)
returns jsonb
language sql
volatile
security invoker
set search_path = ''
as $$
  select privado.buscar_centros(p_terminos, p_localidad_id, p_lat, p_lng);
$$;

create function public.sumarse_lista_espera(
  p_nombre text,
  p_whatsapp text,
  p_terminos text[],
  p_localidad_id integer
)
returns void
language sql
volatile
security invoker
set search_path = ''
as $$
  select privado.sumarse_lista_espera(p_nombre, p_whatsapp, p_terminos, p_localidad_id);
$$;

revoke execute on function public.buscar_centros(text[], integer, double precision, double precision) from public;
revoke execute on function public.sumarse_lista_espera(text, text, text[], integer) from public;
grant execute on function public.buscar_centros(text[], integer, double precision, double precision) to anon, authenticated;
grant execute on function public.sumarse_lista_espera(text, text, text[], integer) to anon, authenticated;
