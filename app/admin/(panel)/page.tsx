import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BotonAccion } from "@/components/admin/BotonAccion";
import { urlFoto } from "@/lib/fotos";
import { exigirAdmin } from "@/lib/supabase/sesion";
import { alternarMarca, cambiarEstado } from "../acciones";

export const metadata: Metadata = { title: "Centros" };

const PESTANAS = [
  { estado: "pendiente", nombre: "Pendientes" },
  { estado: "aprobado", nombre: "Aprobados" },
  { estado: "rechazado", nombre: "Rechazados" },
] as const;
type Estado = (typeof PESTANAS)[number]["estado"];

export default function Centros({ searchParams }: PageProps<"/admin">) {
  return (
    <>
      <div className="panel__cabeza">
        <h1 className="panel__titulo">Centros</h1>
        <p className="panel__nota">Los pendientes no se ven en el sitio hasta que los aprobás.</p>
      </div>
      <Suspense fallback={<p className="panel__cargando">Cargando centros…</p>}>
        <Lista searchParams={searchParams} />
      </Suspense>
    </>
  );
}

const fecha = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

async function Lista({ searchParams }: { searchParams: PageProps<"/admin">["searchParams"] }) {
  const sp = await searchParams;
  const estado: Estado = PESTANAS.some((p) => p.estado === sp.estado) ? (sp.estado as Estado) : "pendiente";
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 80) : "";
  const { db } = await exigirAdmin();

  let consulta = db
    .from("centros")
    .select(
      "id, slug, nombre, profesional, whatsapp, instagram, direccion, fotos, estado, destacado, verificado, es_ejemplo, creado_en, localidades(nombre, provincias(nombre)), centro_tratamientos(tratamientos(nombre))",
    )
    .eq("estado", estado)
    .order("creado_en", { ascending: estado === "pendiente" })
    .limit(300);
  if (q) consulta = consulta.ilike("nombre", `%${q.replace(/[%_\\]/g, "")}%`);

  const [{ data: centros, error }, ...cuentas] = await Promise.all([
    consulta,
    ...PESTANAS.map((p) => db.from("centros").select("id", { count: "exact", head: true }).eq("estado", p.estado)),
  ]);
  if (error) throw error;

  return (
    <>
      <nav aria-label="Estado de los centros">
        <ul className="pestanas">
          {PESTANAS.map((p, i) => (
            <li key={p.estado}>
              <Link href={`/admin?estado=${p.estado}`} aria-current={p.estado === estado ? "page" : undefined}>
                {p.nombre} ({cuentas[i].count ?? 0})
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <form className="panel__cabeza" role="search" action="/admin">
        <input type="hidden" name="estado" value={estado} />
        <div className="campo" style={{ flex: "1 1 260px" }}>
          <label htmlFor="buscar-centro">Buscar por nombre</label>
          <input id="buscar-centro" name="q" type="search" defaultValue={q} />
        </div>
        <button type="submit" className="btn btn--linea">
          Buscar
        </button>
      </form>

      {!centros.length ? (
        <p className="panel__vacio">{q ? "No hay centros con ese nombre acá." : "No hay centros en esta lista."}</p>
      ) : (
        <ul className="centros">
          {centros.map((c) => {
            const loc = c.localidades;
            const trats = c.centro_tratamientos.map((t) => t.tratamientos?.nombre).filter(Boolean);
            return (
              <li key={c.id} className="centro">
                {c.fotos[0] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img className="centro__foto" src={urlFoto(c.fotos[0])} alt="" loading="lazy" />
                ) : (
                  <span className="centro__foto" aria-hidden />
                )}
                <div className="centro__datos">
                  <h2 className="centro__nombre">
                    <Link href={`/admin/centros/${c.id}`}>{c.nombre}</Link>
                  </h2>
                  <p className="centro__linea">
                    {[c.direccion, loc?.nombre, loc?.provincias?.nombre].filter(Boolean).join(", ")}
                  </p>
                  <p className="centro__linea">
                    {c.profesional ? `${c.profesional} · ` : ""}
                    <a href={`https://wa.me/${c.whatsapp}`} target="_blank" rel="noreferrer">
                      +{c.whatsapp}
                    </a>
                    {c.instagram && (
                      <>
                        {" · "}
                        <a href={`https://www.instagram.com/${c.instagram}/`} target="_blank" rel="noreferrer">
                          @{c.instagram}
                        </a>
                      </>
                    )}
                  </p>
                  <p className="centro__trats">{trats.join(", ")}</p>
                  <p className="panel__nota">
                    Llegó el {fecha.format(new Date(c.creado_en))}
                    {c.fotos.length ? ` · ${c.fotos.length} foto${c.fotos.length > 1 ? "s" : ""}` : " · sin fotos"}
                  </p>
                </div>
                <div className="centro__lado">
                  <div className="sellos">
                    <span className={`sello sello--${c.estado}`}>{c.estado}</span>
                    {c.es_ejemplo && <span className="sello sello--ejemplo">ejemplo</span>}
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
                  <div className="acciones">
                    {c.estado !== "aprobado" && (
                      <form action={cambiarEstado.bind(null, c.id, "aprobado")}>
                        <BotonAccion className="btn btn--verde btn--chico">Aprobar</BotonAccion>
                      </form>
                    )}
                    {c.estado !== "rechazado" && (
                      <form action={cambiarEstado.bind(null, c.id, "rechazado")}>
                        <BotonAccion className="btn btn--peligro btn--chico">Rechazar</BotonAccion>
                      </form>
                    )}
                    <Link className="btn btn--linea btn--chico" href={`/admin/centros/${c.id}`}>
                      Editar
                    </Link>
                    {c.estado === "aprobado" && (
                      <a className="btn btn--linea btn--chico" href={`/centro/${c.slug}`} target="_blank" rel="noreferrer">
                        Ver ficha
                      </a>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
