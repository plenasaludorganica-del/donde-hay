import type { Metadata } from "next";
import { Suspense } from "react";
import { BotonAccion } from "@/components/admin/BotonAccion";
import { EditarHerramienta, NuevaHerramienta } from "@/components/admin/FormsHerramienta";
import { exigirAdmin } from "@/lib/supabase/sesion";
import { alternarHerramienta, borrarHerramienta } from "../../acciones";

export const metadata: Metadata = { title: "Herramientas" };

export default function Herramientas() {
  return (
    <>
      <div className="panel__cabeza">
        <div>
          <h1 className="panel__titulo">Herramientas para centros</h1>
          <p className="panel__nota">
            Tus apps y servicios pagos (turnero, insumos, equipos y los demás). Salen como “Recomendados para tu centro”
            solo donde miran los dueños de centros: Sumá tu centro, Mi local y el aviso para centros de la portada. Quien
            busca tratamientos no los ve. El texto conviene que diga para qué le sirve al centro.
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
  const { data, error } = await db
    .from("herramientas")
    .select("id, nombre, texto, url, boton, imagen, orden, publicada")
    .order("orden")
    .order("id");
  if (error) throw error;
  const lista = data ?? [];

  return (
    <>
      <NuevaHerramienta />

      <section className="bloque-panel" aria-labelledby="herr-cargadas">
        <h2 id="herr-cargadas" className="panel__subtitulo">
          Las que cargaste
        </h2>
        {lista.length === 0 ? (
          <p className="panel__vacio">Todavía no hay ninguna. Hasta que cargues una, el bloque no aparece en el sitio.</p>
        ) : (
          <ul className="nov-lista">
            {lista.map((h) => (
              <li key={h.id} className={`nov${h.publicada ? "" : " nov--oculta"}`}>
                <p className="panel__nota">{h.publicada ? "Se muestra" : "Oculta"}</p>
                <h3 className="nov__titulo">{h.nombre}</h3>
                <details>
                  <summary>Editar</summary>
                  <EditarHerramienta v={h} />
                </details>
                <div className="acciones">
                  <form action={alternarHerramienta.bind(null, h.id, !h.publicada)}>
                    <BotonAccion>{h.publicada ? "Ocultar" : "Volver a mostrar"}</BotonAccion>
                  </form>
                  <form action={borrarHerramienta.bind(null, h.id)}>
                    <BotonAccion className="btn btn--peligro btn--chico" confirmar={`¿Borrar ${h.nombre}? No se puede deshacer.`}>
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
