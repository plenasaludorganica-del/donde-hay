import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { exigirAdmin } from "@/lib/supabase/sesion";

export const metadata: Metadata = { title: "Búsquedas" };

const PERIODOS = [7, 30, 90, 365];

type Estadisticas = {
  total: number;
  sin_resultados: number;
  con_faltantes: number;
  mas_buscado: Array<{ slug: string; nombre: string; veces: number }>;
  por_provincia: Array<{ provincia: string; veces: number; top: Array<{ nombre: string; veces: number }> | null }>;
  por_localidad: Array<{ localidad: string; provincia: string; veces: number }>;
  faltantes: Array<{ nombre: string; localidad: string | null; provincia: string | null; veces: number }>;
};

export default function Busquedas({ searchParams }: PageProps<"/admin/estadisticas">) {
  return (
    <>
      <div className="panel__cabeza">
        <div>
          <h1 className="panel__titulo">Búsquedas</h1>
          <p className="panel__nota">Qué busca la gente y dónde. Sirve para saber qué centros sumar primero.</p>
        </div>
      </div>
      <Suspense fallback={<p className="panel__cargando">Cargando…</p>}>
        <Contenido searchParams={searchParams} />
      </Suspense>
    </>
  );
}

const n = new Intl.NumberFormat("es-AR");

async function Contenido({ searchParams }: { searchParams: PageProps<"/admin/estadisticas">["searchParams"] }) {
  const sp = await searchParams;
  const dias = PERIODOS.includes(Number(sp.dias)) ? Number(sp.dias) : 30;
  const { db } = await exigirAdmin();
  const { data, error } = await db.rpc("estadisticas_busquedas", { p_dias: dias });
  if (error) throw error;
  const e = data as unknown as Estadisticas;

  return (
    <>
      <nav aria-label="Período">
        <ul className="pestanas">
          {PERIODOS.map((p) => (
            <li key={p}>
              <Link href={`/admin/estadisticas?dias=${p}`} aria-current={p === dias ? "page" : undefined}>
                {p === 365 ? "Último año" : `Últimos ${p} días`}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <dl className="resumen">
        <div>
          <dt>Búsquedas</dt>
          <dd>{n.format(e.total)}</dd>
        </div>
        <div>
          <dt>Sin ningún resultado</dt>
          <dd>{n.format(e.sin_resultados)}</dd>
        </div>
        <div>
          <dt>Con algo que no había</dt>
          <dd>{n.format(e.con_faltantes)}</dd>
        </div>
      </dl>

      <div className="columnas">
        <section className="bloque-panel" aria-labelledby="t-faltantes">
          <h2 id="t-faltantes" className="panel__subtitulo">
            Lo que buscaron y no había
          </h2>
          <Tabla
            vacio="Nada por ahora."
            columnas={["Qué", "Dónde", "Veces"]}
            filas={e.faltantes.map((f) => [f.nombre, [f.localidad, f.provincia].filter(Boolean).join(", ") || "Sin localidad", f.veces])}
          />
        </section>

        <section className="bloque-panel" aria-labelledby="t-mas">
          <h2 id="t-mas" className="panel__subtitulo">
            Lo más buscado
          </h2>
          <Tabla vacio="Todavía no hay búsquedas." columnas={["Qué", "Veces"]} filas={e.mas_buscado.map((m) => [m.nombre, m.veces])} />
        </section>

        <section className="bloque-panel" aria-labelledby="t-prov">
          <h2 id="t-prov" className="panel__subtitulo">
            Por provincia
          </h2>
          <Tabla
            vacio="Todavía no hay búsquedas."
            columnas={["Provincia", "Lo más buscado ahí", "Veces"]}
            filas={e.por_provincia.map((p) => [p.provincia, (p.top ?? []).map((t) => `${t.nombre} (${t.veces})`).join(", "), p.veces])}
          />
        </section>

        <section className="bloque-panel" aria-labelledby="t-loc">
          <h2 id="t-loc" className="panel__subtitulo">
            Localidades que más buscan
          </h2>
          <Tabla
            vacio="Todavía no hay búsquedas."
            columnas={["Localidad", "Veces"]}
            filas={e.por_localidad.map((l) => [`${l.localidad}, ${l.provincia}`, l.veces])}
          />
        </section>
      </div>
    </>
  );
}

function Tabla({ columnas, filas, vacio }: { columnas: string[]; filas: Array<Array<string | number>>; vacio: string }) {
  if (!filas.length) return <p className="panel__vacio">{vacio}</p>;
  return (
    <div className="tabla-caja">
      <table className="tabla">
        <thead>
          <tr>
            {columnas.map((c, i) => (
              <th key={c} scope="col" className={i === columnas.length - 1 ? "num" : undefined}>
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filas.map((f, i) => (
            <tr key={i}>
              {f.map((v, j) => (
                <td key={j} className={typeof v === "number" ? "num" : undefined}>
                  {typeof v === "number" ? n.format(v) : v}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
