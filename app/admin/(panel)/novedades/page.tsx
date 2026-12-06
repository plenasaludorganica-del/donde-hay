import type { Metadata } from "next";
import { Suspense } from "react";
import { BotonAccion } from "@/components/admin/BotonAccion";
import { EditarNovedad, NuevaNovedad } from "@/components/admin/FormsNovedad";
import { exigirAdmin } from "@/lib/supabase/sesion";
import { alternarNovedad, borrarNovedad } from "../../acciones";

export const metadata: Metadata = { title: "Novedades" };

const FECHA = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export default function Novedades() {
  return (
    <>
      <div className="panel__cabeza">
        <div>
          <h1 className="panel__titulo">Novedades de la portada</h1>
          <p className="panel__nota">
            Salen arriba de todo en la página de inicio: la más nueva grande y hasta tres anteriores al costado. Se ven
            apenas las publicás. Si una nota da cifras, poné siempre de dónde salen.
          </p>
        </div>
      </div>
      <Suspense fallback={<p className="panel__cargando">Cargando…</p>}>
        <Lista />
      </Suspense>
    </>
  );
}

async function Lista() {
  const { db } = await exigirAdmin();
  const [{ data: novedades, error }, { data: categorias }] = await Promise.all([
    db
      .from("novedades")
      .select("id, titulo, texto, fuente, fuente_url, buscar, fecha, publicada")
      .order("fecha", { ascending: false })
      .order("id", { ascending: false }),
    db.from("categorias").select("slug, nombre").eq("activa", true).order("orden"),
  ]);
  if (error) throw error;
  const cats = categorias ?? [];

  return (
    <>
      <NuevaNovedad categorias={cats} />

      <section className="bloque-panel" aria-labelledby="nov-publicadas">
        <h2 id="nov-publicadas" className="panel__subtitulo">
          Las que cargaste
        </h2>
        {(novedades ?? []).length === 0 ? (
          <p className="panel__vacio">Todavía no hay novedades. La sección no aparece en la portada hasta que publiques una.</p>
        ) : (
          <ul className="nov-lista">
            {(novedades ?? []).map((n) => (
              <li key={n.id} className={`nov${n.publicada ? "" : " nov--oculta"}`}>
                <p className="panel__nota">
                  {FECHA.format(new Date(`${n.fecha}T00:00:00Z`))} · {n.publicada ? "En la portada" : "Oculta"}
                </p>
                <h3 className="nov__titulo">{n.titulo}</h3>
                <details>
                  <summary>Editar</summary>
                  <EditarNovedad categorias={cats} v={n} />
                </details>
                <div className="acciones">
                  <form action={alternarNovedad.bind(null, n.id, !n.publicada)}>
                    <BotonAccion>{n.publicada ? "Ocultar" : "Volver a mostrar"}</BotonAccion>
                  </form>
                  <form action={borrarNovedad.bind(null, n.id)}>
                    <BotonAccion className="btn btn--peligro btn--chico" confirmar="¿Borrar esta novedad? No se puede deshacer.">
                      Borrar
                    </BotonAccion>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
