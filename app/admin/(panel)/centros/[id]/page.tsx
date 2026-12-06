import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BotonAccion } from "@/components/admin/BotonAccion";
import { FormMailDuena } from "@/components/admin/FormMailDuena";
import { FormCentro } from "@/components/centro/FormCentro";
import { DIAS, type DatosCentro } from "@/lib/centro-datos";
import { obtenerCatalogo, obtenerLocalidades, obtenerProvincias } from "@/lib/datos";
import { exigirAdmin } from "@/lib/supabase/sesion";
import { alternarMarca, borrarCentro, cambiarEstado, guardarCentro } from "../../../acciones";

export const metadata: Metadata = { title: "Editar centro" };

export default function EditarCentro({ params }: PageProps<"/admin/centros/[id]">) {
  return (
    <>
      <Link className="volver" href="/admin">
        ← Volver a los centros
      </Link>
      <Suspense fallback={<p className="panel__cargando">Cargando el centro…</p>}>
        <Edicion params={params} />
      </Suspense>
    </>
  );
}

async function Edicion({ params }: { params: PageProps<"/admin/centros/[id]">["params"] }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { db } = await exigirAdmin();

  const [{ data: c }, { data: duena }] = await Promise.all([
    db
      .from("centros")
      .select("*, localidades(id, provincia_id), centro_tratamientos(tratamientos(slug))")
      .eq("id", id)
      .maybeSingle(),
    db.from("centro_duenos").select("email, user_id").eq("centro_id", id).maybeSingle(),
  ]);
  if (!c) notFound();

  const provinciaId = c.localidades?.provincia_id ?? null;
  const [catalogo, provincias, localidades] = await Promise.all([
    obtenerCatalogo(),
    obtenerProvincias(),
    provinciaId ? obtenerLocalidades(provinciaId) : Promise.resolve([]),
  ]);

  const horarios = (c.horarios ?? {}) as Record<string, unknown>;
  const inicial: DatosCentro = {
    nombre: c.nombre,
    profesional: c.profesional ?? "",
    area: "",
    numero: c.whatsapp.startsWith("549") ? c.whatsapp.slice(3) : c.whatsapp,
    instagram: c.instagram ?? "",
    provinciaId,
    localidadId: c.localidad_id,
    direccion: c.direccion ?? "",
    lat: c.lat,
    lng: c.lng,
    tratamientos: c.centro_tratamientos.map((t) => t.tratamientos?.slug).filter((s): s is string => Boolean(s)),
    horarios: Object.fromEntries(
      DIAS.filter(([d]) => typeof horarios[d] === "string").map(([d]) => [d, horarios[d] as string]),
    ),
    fotos: c.fotos,
    descripcion: c.descripcion ?? "",
  };

  return (
    <>
      <div className="panel__cabeza">
        <h1 className="panel__titulo">{c.nombre}</h1>
        <div className="sellos">
          <span className={`sello sello--${c.estado}`}>{c.estado}</span>
          {c.es_ejemplo && <span className="sello sello--ejemplo">ejemplo</span>}
        </div>
      </div>

      <section className="edicion__barra" aria-label="Estado y marcas">
        <div className="acciones">
          {c.estado !== "aprobado" && (
            <form action={cambiarEstado.bind(null, c.id, "aprobado")}>
              <BotonAccion className="btn btn--verde">Aprobar y publicar</BotonAccion>
            </form>
          )}
          {c.estado !== "rechazado" && (
            <form action={cambiarEstado.bind(null, c.id, "rechazado")}>
              <BotonAccion className="btn btn--peligro">Rechazar</BotonAccion>
            </form>
          )}
          {c.estado !== "pendiente" && (
            <form action={cambiarEstado.bind(null, c.id, "pendiente")}>
              <BotonAccion className="btn btn--linea">Volver a pendiente</BotonAccion>
            </form>
          )}
          {c.estado === "aprobado" && (
            <a className="btn btn--linea" href={`/centro/${c.slug}`} target="_blank" rel="noreferrer">
              Ver ficha
            </a>
          )}
        </div>
        <div className="marcas">
          <form action={alternarMarca.bind(null, c.id, "destacado", !c.destacado)}>
            <BotonAccion className="marca" aria-pressed={c.destacado}>
              Destacado
            </BotonAccion>
          </form>
          <form action={alternarMarca.bind(null, c.id, "verificado", !c.verificado)}>
            <BotonAccion className="marca" aria-pressed={c.verificado}>
              Verificado
            </BotonAccion>
          </form>
        </div>
        <p className="panel__nota">
          Dirección de la ficha: /centro/{c.slug}
          {c.consentimiento_en
            ? ` · Aceptó publicar sus datos el ${new Date(c.consentimiento_en).toLocaleString("es-AR")}`
            : " · Cargado desde el panel"}
        </p>
        <FormMailDuena id={c.id} email={duena?.email ?? ""} vinculada={Boolean(duena?.user_id)} />
      </section>

      <FormCentro
        modo="admin"
        catalogo={catalogo}
        provincias={provincias}
        inicial={inicial}
        localidadesIniciales={localidades}
        enviar={guardarCentro.bind(null, c.id)}
      />

      <section className="edicion__barra" aria-label="Borrar">
        <p className="panel__nota">
          Borrar saca el centro y sus fotos para siempre (por ejemplo, si lo pide la persona responsable).
        </p>
        <form action={borrarCentro.bind(null, c.id)}>
          <BotonAccion className="btn btn--peligro" confirmar={`¿Borrar ${c.nombre} para siempre?`}>
            Borrar el centro
          </BotonAccion>
        </form>
      </section>
    </>
  );
}
