import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BotonAccion } from "@/components/admin/BotonAccion";
import { nombresDeTerminos, obtenerListaEspera } from "@/lib/admin-datos";
import { SITIO_URL } from "@/lib/sitio";
import { exigirAdmin } from "@/lib/supabase/sesion";
import { linkWhatsApp, listaEnProsa } from "@/lib/texto";
import { borrarEspera, marcarAvisado } from "../../acciones";

export const metadata: Metadata = { title: "Lista de espera" };

export default function ListaEspera({ searchParams }: PageProps<"/admin/lista-espera">) {
  return (
    <>
      <div className="panel__cabeza">
        <div>
          <h1 className="panel__titulo">Lista de espera</h1>
          <p className="panel__nota">Gente que buscó algo que todavía no había cerca y pidió que le avisemos.</p>
        </div>
        <a className="btn btn--oro" href="/admin/lista-espera/csv" download>
          Descargar planilla (CSV)
        </a>
      </div>
      <Suspense fallback={<p className="panel__cargando">Cargando…</p>}>
        <Tabla searchParams={searchParams} />
      </Suspense>
    </>
  );
}

const fecha = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "short", year: "2-digit" });

async function Tabla({ searchParams }: { searchParams: PageProps<"/admin/lista-espera">["searchParams"] }) {
  const sp = await searchParams;
  const todos = sp.ver === "todos";
  const { db } = await exigirAdmin();
  const [filas, nombres] = await Promise.all([obtenerListaEspera(db, !todos), nombresDeTerminos(db)]);

  return (
    <>
      <nav aria-label="Qué mostrar">
        <ul className="pestanas">
          <li>
            <Link href="/admin/lista-espera" aria-current={!todos ? "page" : undefined}>
              Sin avisar
            </Link>
          </li>
          <li>
            <Link href="/admin/lista-espera?ver=todos" aria-current={todos ? "page" : undefined}>
              Todos
            </Link>
          </li>
        </ul>
      </nav>

      {!filas.length ? (
        <p className="panel__vacio">{todos ? "Todavía no se anotó nadie." : "No hay nadie esperando aviso."}</p>
      ) : (
        <div className="tabla-caja">
          <table className="tabla">
            <thead>
              <tr>
                <th scope="col">Fecha</th>
                <th scope="col">Nombre</th>
                <th scope="col">Busca</th>
                <th scope="col">Dónde</th>
                <th scope="col">WhatsApp</th>
                <th scope="col">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filas.map((f) => {
                const busca = f.terminos.map((t) => nombres.get(t) ?? t);
                const mensaje = `Hola ${f.nombre}! Te escribimos de Dónde Hay: ya hay lugares cerca tuyo para ${listaEnProsa(busca.map((b) => b.toLowerCase()))}. Entrá a ${SITIO_URL} y buscalo.`;
                return (
                  <tr key={f.id} className={f.avisado ? "apagado" : undefined}>
                    <td>{fecha.format(new Date(f.creado_en))}</td>
                    <td>{f.nombre}</td>
                    <td>{busca.join(", ") || "—"}</td>
                    <td>{[f.localidades?.nombre, f.provincias?.nombre].filter(Boolean).join(", ") || "—"}</td>
                    <td>
                      <a href={linkWhatsApp(f.whatsapp, mensaje)} target="_blank" rel="noreferrer">
                        {f.whatsapp}
                      </a>
                    </td>
                    <td>
                      <div className="acciones">
                        <form action={marcarAvisado.bind(null, f.id, !f.avisado)}>
                          <BotonAccion className="marca" aria-pressed={f.avisado}>
                            Avisado
                          </BotonAccion>
                        </form>
                        <form action={borrarEspera.bind(null, f.id)}>
                          <BotonAccion className="btn btn--peligro btn--chico" confirmar={`¿Borrar a ${f.nombre} de la lista?`}>
                            Borrar
                          </BotonAccion>
                        </form>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
