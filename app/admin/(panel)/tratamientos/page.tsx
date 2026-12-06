import type { Metadata } from "next";
import { Suspense } from "react";
import { BotonAccion } from "@/components/admin/BotonAccion";
import { EditarTratamiento, NuevoTratamiento } from "@/components/admin/FormsTratamiento";
import { exigirAdmin } from "@/lib/supabase/sesion";
import { alternarTratamiento } from "../../acciones";

export const metadata: Metadata = { title: "Tratamientos" };

export default function Tratamientos() {
  return (
    <>
      <div className="panel__cabeza">
        <div>
          <h1 className="panel__titulo">Tratamientos y productos</h1>
          <p className="panel__nota">
            Lo que se puede buscar y marcar al sumar un centro. Apagar uno lo saca del buscador sin borrarlo. Las palabras
            ayudan a encontrarlo (sinónimos, cómo lo dice la gente).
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
  const [{ data: rubros }, { data: categorias, error }] = await Promise.all([
    db.from("rubros").select("slug, nombre").order("orden"),
    db
      .from("categorias")
      .select("id, nombre, rubro, orden, tratamientos(id, slug, nombre, palabras, orden, activo)")
      .order("orden"),
  ]);
  if (error) throw error;

  const cats = (categorias ?? []).map((c) => ({ ...c, tratamientos: [...c.tratamientos].sort((a, b) => a.orden - b.orden) }));

  return (
    <>
      <NuevoTratamiento categorias={(rubros ?? []).map((r) => ({ rubro: r.nombre, categorias: cats.filter((c) => c.rubro === r.slug) }))} />

      {(rubros ?? []).map((r) => (
        <section key={r.slug} className="bloque-panel" aria-labelledby={`r-${r.slug}`}>
          <h2 id={`r-${r.slug}`} className="panel__subtitulo">
            {r.nombre}
          </h2>
          {cats
            .filter((c) => c.rubro === r.slug)
            .map((c) => (
              <details key={c.id} className="trat-cat">
                <summary>
                  {c.nombre} <span className="panel__nota">({c.tratamientos.length})</span>
                </summary>
                {c.tratamientos.map((t) => (
                  <div key={t.id} className={`trat${t.activo ? "" : " trat--apagado"}`}>
                    <EditarTratamiento id={t.id} nombre={t.nombre} palabras={t.palabras} slug={t.slug} />
                    <form action={alternarTratamiento.bind(null, t.id, !t.activo)}>
                      <BotonAccion className="marca" aria-pressed={t.activo}>
                        {t.activo ? "Activo" : "Apagado"}
                      </BotonAccion>
                    </form>
                  </div>
                ))}
              </details>
            ))}
        </section>
      ))}
    </>
  );
}
