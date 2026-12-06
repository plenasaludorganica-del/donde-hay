import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BotonAccion } from "@/components/admin/BotonAccion";
import { FormCentro } from "@/components/centro/FormCentro";
import { Herramientas } from "@/components/mi-local/Herramientas";
import { DIAS, type DatosCentro } from "@/lib/centro-datos";
import { obtenerCatalogo, obtenerHerramientas, obtenerLocalidades, obtenerProvincias } from "@/lib/datos";
import { MAIL_CONTACTO } from "@/lib/sitio";
import { exigirCuenta } from "@/lib/supabase/sesion";
import { borrarMiCentro, guardarMiCentro, salirLocal } from "./acciones";

export const metadata: Metadata = { title: "Mi local" };

/** Lo que devuelve mis_centros() por cada centro de la cuenta. */
type CentroMio = {
  id: string;
  nombre: string;
  slug: string;
  estado: "pendiente" | "aprobado" | "rechazado";
  profesional: string | null;
  whatsapp: string;
  instagram: string | null;
  direccion: string | null;
  localidad_id: number;
  provincia_id: number | null;
  lat: number;
  lng: number;
  horarios: Record<string, unknown> | null;
  fotos: string[];
  descripcion: string | null;
  tratamientos: string[];
};

const ESTADO: Record<CentroMio["estado"], string> = {
  aprobado: "Publicado",
  pendiente: "En revisión",
  rechazado: "No publicado",
};

const AVISOS: Record<string, string> = {
  clave: "Listo, cambiaste tu contraseña.",
  borrado: "Sacamos tu centro de Dónde Hay, con sus fotos.",
};

export default function MiLocal({ searchParams }: PageProps<"/mi-local">) {
  return (
    <Suspense fallback={<p className="milocal__cargando">Cargando tu centro…</p>}>
      <Panel searchParams={searchParams} />
    </Suspense>
  );
}

async function Panel({ searchParams }: { searchParams: PageProps<"/mi-local">["searchParams"] }) {
  const { cuenta, db } = await exigirCuenta();
  const [{ aviso, centro: elegido }, { data }, herramientas] = await Promise.all([
    searchParams,
    db.rpc("mis_centros"),
    obtenerHerramientas().catch(() => []),
  ]);
  const centros = (Array.isArray(data) ? data : []) as unknown as CentroMio[];
  const actual = centros.find((c) => c.id === elegido) ?? (centros.length === 1 ? centros[0] : null);
  const textoAviso = typeof aviso === "string" ? AVISOS[aviso] : undefined;

  return (
    <div className="milocal">
      <header className="milocal__cabeza">
        <div>
          <p className="cabecera__antetitulo">Mi local</p>
          <h1 className="milocal__titulo">{actual ? actual.nombre : "Tu cuenta"}</h1>
          <p className="milocal__cuenta">Entraste como {cuenta.email}</p>
        </div>
        <div className="milocal__acciones">
          <Link href="/mi-local/nueva-clave" className="btn btn--linea">
            Cambiar contraseña
          </Link>
          <form action={salirLocal}>
            <BotonAccion className="btn btn--linea">Salir</BotonAccion>
          </form>
        </div>
      </header>

      {textoAviso && (
        <p className="cuenta__aviso" role="status">
          {textoAviso}
        </p>
      )}

      {centros.length === 0 ? (
        <section className="milocal__vacio">
          <h2 className="milocal__subtitulo">Todavía no hay un centro con tu mail</h2>
          <p>
            Si ya sumaste tu centro con otro mail, creá la cuenta con ese mail o escribinos a {MAIL_CONTACTO} y lo pasamos a
            esta cuenta. Si todavía no lo sumaste, hacelo ahora: es gratis y te queda en esta cuenta.
          </p>
          <Link href="/sumate" className="btn btn--oro">
            Sumar mi centro
          </Link>
        </section>
      ) : !actual ? (
        <section aria-labelledby="mis-centros">
          <h2 id="mis-centros" className="milocal__subtitulo">
            Tus centros
          </h2>
          <ul className="milocal__lista">
            {centros.map((c) => (
              <li key={c.id}>
                <Link href={`/mi-local?centro=${c.id}`} className="milocal__item">
                  <span className="milocal__item-nombre">{c.nombre}</span>
                  <span className={`milocal__estado milocal__estado--${c.estado}`}>{ESTADO[c.estado]}</span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="milocal__nota">
            ¿Tenés otro local? <Link href="/sumate">Sumalo</Link> con el mismo mail y aparece acá.
          </p>
        </section>
      ) : (
        <Editor centro={actual} varios={centros.length > 1} />
      )}

      <Herramientas herramientas={herramientas} />
    </div>
  );
}

async function Editor({ centro: c, varios }: { centro: CentroMio; varios: boolean }) {
  const [catalogo, provincias, localidades] = await Promise.all([
    obtenerCatalogo(),
    obtenerProvincias(),
    c.provincia_id ? obtenerLocalidades(c.provincia_id) : Promise.resolve([]),
  ]);
  const horarios = c.horarios ?? {};
  const inicial: DatosCentro = {
    nombre: c.nombre,
    profesional: c.profesional ?? "",
    area: "",
    numero: c.whatsapp.startsWith("549") ? c.whatsapp.slice(3) : c.whatsapp,
    instagram: c.instagram ?? "",
    provinciaId: c.provincia_id,
    localidadId: c.localidad_id,
    direccion: c.direccion ?? "",
    lat: c.lat,
    lng: c.lng,
    tratamientos: c.tratamientos,
    horarios: Object.fromEntries(
      DIAS.filter(([d]) => typeof horarios[d] === "string").map(([d]) => [d, horarios[d] as string]),
    ),
    fotos: c.fotos ?? [],
    descripcion: c.descripcion ?? "",
  };

  return (
    <>
      <section className="milocal__estado-caja" aria-label="Estado de tu centro">
        {varios && (
          <Link href="/mi-local" className="milocal__volver">
            ← Tus centros
          </Link>
        )}
        <p>
          <span className={`milocal__estado milocal__estado--${c.estado}`}>{ESTADO[c.estado]}</span>{" "}
          {c.estado === "aprobado"
            ? "La gente ya lo encuentra en Dónde Hay. Lo que cambies acá se ve al toque."
            : c.estado === "pendiente"
              ? "Lo estamos revisando. Cuando esté aprobado aparece en Dónde Hay. Mientras, podés corregir lo que quieras."
              : `Tu centro no está publicado. Corregí los datos y guardá: lo volvemos a revisar. Si tenés dudas, escribinos a ${MAIL_CONTACTO}.`}
        </p>
        {c.estado === "aprobado" && (
          <Link href={`/centro/${c.slug}`} className="btn btn--linea" target="_blank">
            Ver mi ficha
          </Link>
        )}
      </section>

      <FormCentro
        key={c.id}
        modo="duena"
        catalogo={catalogo}
        provincias={provincias}
        inicial={inicial}
        localidadesIniciales={localidades}
        enviar={guardarMiCentro.bind(null, c.id)}
      />

      <section className="milocal__borrar" aria-labelledby="borrar-titulo">
        <h2 id="borrar-titulo" className="milocal__subtitulo">
          Sacar mi centro de Dónde Hay
        </h2>
        <p>Se borra la ficha con sus fotos y deja de aparecer en las búsquedas. No se puede deshacer.</p>
        <form action={borrarMiCentro.bind(null, c.id)}>
          <BotonAccion className="btn btn--linea milocal__peligro" confirmar={`¿Sacar ${c.nombre} de Dónde Hay para siempre?`}>
            Sacar mi centro
          </BotonAccion>
        </form>
      </section>
    </>
  );
}
