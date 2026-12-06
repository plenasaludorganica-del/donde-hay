-- Tratamientos corporales (pedido de la admin, 06/12/2026): sale "Masajes reductores";
-- entran tratamiento reductor, crioterapia, tratamiento para flacidez y HIFU corporal.
-- El HIFU de faciales pasa a llamarse "HIFU facial" para distinguirlos.

delete from public.centro_tratamientos
 where tratamiento_id in (select id from public.tratamientos where slug = 'masajes-reductores');
delete from public.tratamientos where slug = 'masajes-reductores';

update public.tratamientos set nombre = 'HIFU facial' where slug = 'hifu';

insert into public.tratamientos (slug, nombre, categoria_id, palabras, orden, activo)
select v.slug, v.nombre, c.id, v.palabras, v.orden, true
  from public.categorias c,
       (values
         ('tratamiento-reductor', 'Tratamiento reductor', 'reductor reducir medidas modeladores grasa localizada adelgazar', 1),
         ('crioterapia', 'Crioterapia', 'crioterapia frio tonificar', 13),
         ('tratamiento-para-flacidez', 'Tratamiento para flacidez', 'flacidez reafirmante tonificar', 14),
         ('hifu-corporal', 'HIFU corporal', 'hifu ultrasonido focalizado ultraformer flacidez reafirmante', 15)
       ) as v(slug, nombre, palabras, orden)
 where c.slug = 'corporales'
on conflict (slug) do nothing;
