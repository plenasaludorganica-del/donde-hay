-- 8 centros de ejemplo (es_ejemplo = true) en Buenos Aires y Córdoba, para probar el buscador.
-- Los números de WhatsApp no existen (11 0000-00xx) y los datos son inventados.
-- Para borrarlos: supabase/scripts/borrar_ejemplos.sql

with nuevos (slug, nombre, profesional, whatsapp, instagram, direccion, localidad, lat, lng, descripcion, destacado, opciones) as (
  values
  ('estudio-alma-ejemplo', 'Estudio Alma', 'Lucía Ferreyra', '5491100000001', 'estudioalma.ejemplo',
   'Av. Santa Fe 4100', 'palermo', -34.5880, -58.4300,
   'Láser, uñas y mirada en un mismo lugar.', true,
   array['depilacion-laser', 'esmaltado-semipermanente', 'kapping-gel', 'lifting-de-pestanas', 'extensiones-pelo-a-pelo', 'perfilado-de-cejas']),
  ('casa-nacar-ejemplo', 'Casa Nácar', 'Dra. Paula Ibarra', '5491100000002', 'casanacar.ejemplo',
   'Av. Cabildo 2200', 'belgrano-caba', -34.5620, -58.4560,
   'Estética facial y medicina estética.', false,
   array['limpieza-facial', 'peeling', 'dermaplaning', 'microneedling', 'toxina-botulinica', 'rellenos-con-acido-hialuronico']),
  ('perfumeria-bruma-ejemplo', 'Perfumería Bruma', null, '5491100000003', 'bruma.ejemplo',
   'Av. Rivadavia 5100', 'caballito', -34.6180, -58.4400,
   'Perfumes, maquillaje y dermocosmética.', false,
   array['perfumes-de-mujer', 'perfumes-de-hombre', 'perfumes-importados', 'labiales', 'bases-y-correctores', 'protector-solar', 'dermocosmetica']),
  ('lumbre-estetica-ejemplo', 'Lumbre Estética', 'Romina Sosa', '5491100000004', 'lumbre.ejemplo',
   'Rivadavia 300', 'quilmes', -34.7230, -58.2560,
   'Tratamientos corporales y depilación.', false,
   array['depilacion-cera', 'depilacion-laser', 'tratamiento-reductor', 'drenaje-linfatico', 'radiofrecuencia', 'cavitacion']),
  ('peluqueria-trama-ejemplo', 'Peluquería Trama', 'Martín Ochoa', '5491100000005', 'trama.ejemplo',
   'Calle 8 900', 'la-plata', -34.9205, -57.9536,
   'Corte, color y peinados para eventos.', false,
   array['corte-de-pelo', 'color', 'mechas-y-balayage', 'alisado', 'botox-capilar', 'maquillaje-social', 'peinados']),
  ('atelier-sal-ejemplo', 'Atelier Sal', 'Agustina Paz', '5493510000006', 'ateliersal.ejemplo',
   'Bv. Chacabuco 600', 'cordoba', -31.4250, -64.1870,
   'Uñas, pestañas y cejas.', true,
   array['esmaltado-semipermanente', 'unas-esculpidas', 'manicuria', 'pedicuria', 'lifting-de-pestanas', 'extensiones-volumen-ruso', 'laminado-de-cejas']),
  ('ola-spa-ejemplo', 'Ola Spa', 'Carla Méndez', '5493510000007', 'olaspa.ejemplo',
   'Av. Rafael Núñez 4500', 'cordoba', -31.3720, -64.2360,
   'Masajes, spa y faciales.', false,
   array['masajes-descontracturantes', 'masajes-relajantes', 'masajes-con-piedras-calientes', 'dia-de-spa', 'drenaje-linfatico', 'limpieza-facial']),
  ('insumos-brillo-ejemplo', 'Insumos Brillo', null, '5493510000008', 'brillo.ejemplo',
   'Av. San Martín 1200', 'villa-carlos-paz', -31.4240, -64.4970,
   'Insumos para uñas, pestañas y depilación.', false,
   array['esmaltes-semipermanentes', 'geles-y-acrilicos', 'tornos-y-lamparas', 'pestanas-para-extensiones', 'adhesivos-para-pestanas', 'cera-depilatoria'])
),
insertados as (
  insert into public.centros (slug, nombre, profesional, whatsapp, instagram, direccion, localidad_id, lat, lng,
                              descripcion, estado, destacado, verificado, es_ejemplo, consentimiento_en)
  select n.slug, n.nombre, n.profesional, n.whatsapp, n.instagram, n.direccion, l.id, n.lat, n.lng,
         n.descripcion, 'aprobado', n.destacado, false, true, now()
    from nuevos n
    join public.localidades l on l.slug = n.localidad
  on conflict (slug) do nothing
  returning id, slug
)
insert into public.centro_tratamientos (centro_id, tratamiento_id)
select i.id, t.id
  from insertados i
  join nuevos n on n.slug = i.slug
  cross join lateral unnest(n.opciones) as o(slug)
  join public.tratamientos t on t.slug = o.slug
on conflict do nothing;
