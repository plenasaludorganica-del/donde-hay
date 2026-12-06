-- Tratamientos faciales: se suman fotorrejuvenecimiento, tratamiento para arrugas y HIFU,
-- y pasan desde Medicina estética botox, rellenos e hilos tensores (pedido de la admin, 06/12/2026).
-- Cada opción vive en una sola categoría para que la búsqueda no se parta en dos.

insert into public.tratamientos (slug, nombre, categoria_id, palabras, orden, activo)
select 'fotorrejuvenecimiento', 'Fotorrejuvenecimiento', c.id, 'fotorrejuvenecimiento luz pulsada ipl rejuvenecimiento manchas', 13, true
  from public.categorias c where c.slug = 'faciales'
on conflict (slug) do nothing;

update public.tratamientos t
   set categoria_id = c.id,
       orden = v.orden,
       nombre = coalesce(v.nombre, t.nombre),
       palabras = v.palabras
  from public.categorias c,
       (values
         ('toxina-botulinica', 14, 'Botox (toxina botulínica)', 'botox toxina botulinica arrugas lineas de expresion'),
         ('rellenos-con-acido-hialuronico', 15, null, 'relleno rellenos acido hialuronico'),
         ('hilos-tensores', 16, null, 'hilos tensores hilos')
       ) as v(slug, orden, nombre, palabras)
 where c.slug = 'faciales' and t.slug = v.slug;

insert into public.tratamientos (slug, nombre, categoria_id, palabras, orden, activo)
select v.slug, v.nombre, c.id, v.palabras, v.orden, true
  from public.categorias c,
       (values
         ('tratamiento-para-arrugas', 'Tratamiento para arrugas', 'arrugas antiarrugas antiage lineas de expresion', 17),
         ('hifu', 'HIFU', 'hifu ultrasonido focalizado ultraformer lifting flacidez', 18)
       ) as v(slug, nombre, palabras, orden)
 where c.slug = 'faciales'
on conflict (slug) do nothing;
