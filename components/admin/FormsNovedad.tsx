"use client";

import { useActionState, useRef } from "react";
import { crearNovedad, editarNovedad } from "@/app/admin/acciones";

export type Categoria = { slug: string; nombre: string };
type Valores = {
  id: number;
  titulo: string;
  texto: string;
  fuente: string;
  fuente_url: string | null;
  buscar: string | null;
  fecha: string;
};

function Campos({ prefijo, categorias, v }: { prefijo: string; categorias: Categoria[]; v?: Valores }) {
  return (
    <div className="nuevo__campos nuevo__campos--novedad">
      <div className="campo campo--ancho">
        <label htmlFor={`${prefijo}-titulo`}>Título</label>
        <input id={`${prefijo}-titulo`} name="titulo" required minLength={3} maxLength={140} defaultValue={v?.titulo} />
      </div>
      <div className="campo campo--ancho">
        <label htmlFor={`${prefijo}-texto`}>Texto (hasta 700 letras)</label>
        <textarea id={`${prefijo}-texto`} name="texto" required minLength={3} maxLength={700} rows={5} defaultValue={v?.texto} />
      </div>
      <div className="campo">
        <label htmlFor={`${prefijo}-fecha`}>Fecha</label>
        <input id={`${prefijo}-fecha`} name="fecha" type="date" defaultValue={v?.fecha ?? new Date().toISOString().slice(0, 10)} />
      </div>
      <div className="campo">
        <label htmlFor={`${prefijo}-buscar`}>Botón para buscar (opcional)</label>
        <select id={`${prefijo}-buscar`} name="buscar" defaultValue={v?.buscar ?? ""}>
          <option value="">Sin botón</option>
          {categorias.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.nombre}
            </option>
          ))}
        </select>
      </div>
      <div className="campo">
        <label htmlFor={`${prefijo}-fuente`}>Fuente (de dónde salen los datos)</label>
        <input id={`${prefijo}-fuente`} name="fuente" maxLength={160} defaultValue={v?.fuente} placeholder="Por ejemplo: CAME, noviembre 2026" />
      </div>
      <div className="campo">
        <label htmlFor={`${prefijo}-url`}>Link de la fuente (opcional)</label>
        <input id={`${prefijo}-url`} name="fuente_url" type="url" maxLength={500} defaultValue={v?.fuente_url ?? ""} placeholder="https://" />
      </div>
    </div>
  );
}

export function NuevaNovedad({ categorias }: { categorias: Categoria[] }) {
  const form = useRef<HTMLFormElement>(null);
  const [aviso, accion, enviando] = useActionState(async (prev: string | null, datos: FormData) => {
    const r = await crearNovedad(prev, datos);
    if (r === null) form.current?.reset();
    return r ?? "Listo, ya está en la portada.";
  }, null);

  return (
    <form ref={form} action={accion} className="nuevo" aria-labelledby="nueva-novedad">
      <h2 id="nueva-novedad" className="panel__subtitulo">
        Publicar una novedad
      </h2>
      <Campos prefijo="nueva" categorias={categorias} />
      <p className={aviso?.startsWith("Listo") ? "panel__ok" : "panel__error"} role="status">
        {aviso}
      </p>
      <div>
        <button type="submit" className="btn btn--oro" disabled={enviando}>
          {enviando ? "Publicando…" : "Publicar"}
        </button>
      </div>
    </form>
  );
}

export function EditarNovedad({ categorias, v }: { categorias: Categoria[]; v: Valores }) {
  const [aviso, accion, enviando] = useActionState(editarNovedad, null);
  return (
    <form action={accion}>
      <input type="hidden" name="id" value={v.id} />
      <Campos prefijo={`n-${v.id}`} categorias={categorias} v={v} />
      <div className="acciones" style={{ alignItems: "center", marginTop: 12 }}>
        <button type="submit" className="btn btn--linea btn--chico" disabled={enviando}>
          Guardar cambios
        </button>
        <span className={aviso === "Guardado." ? "panel__ok" : "panel__error"} role="status">
          {aviso}
        </span>
      </div>
    </form>
  );
}
