"use client";

import { useActionState, useRef } from "react";
import { crearTratamiento, editarTratamiento } from "@/app/admin/acciones";

type Grupo = { rubro: string; categorias: Array<{ id: number; nombre: string }> };

export function NuevoTratamiento({ categorias }: { categorias: Grupo[] }) {
  const form = useRef<HTMLFormElement>(null);
  const [error, accion, enviando] = useActionState(async (prev: string | null, datos: FormData) => {
    const r = await crearTratamiento(prev, datos);
    if (r === null) form.current?.reset();
    return r ?? "Listo, ya se puede buscar.";
  }, null);

  return (
    <form ref={form} action={accion} className="nuevo" aria-labelledby="nuevo-titulo">
      <h2 id="nuevo-titulo" className="panel__subtitulo">
        Sumar uno nuevo
      </h2>
      <div className="nuevo__campos">
        <div className="campo">
          <label htmlFor="nuevo-nombre">Nombre</label>
          <input id="nuevo-nombre" name="nombre" required maxLength={80} placeholder="Por ejemplo: Lifting de pestañas" />
        </div>
        <div className="campo">
          <label htmlFor="nuevo-categoria">Categoría</label>
          <select id="nuevo-categoria" name="categoria" required defaultValue="">
            <option value="" disabled>
              Elegí
            </option>
            {categorias.map((g) => (
              <optgroup key={g.rubro} label={g.rubro}>
                {g.categorias.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>
        <div className="campo">
          <label htmlFor="nuevo-palabras">Palabras para encontrarlo (opcional)</label>
          <input id="nuevo-palabras" name="palabras" maxLength={400} placeholder="lifting, pestañas arqueadas" />
        </div>
      </div>
      <p className={error?.startsWith("Listo") ? "panel__ok" : "panel__error"} role="status">
        {error}
      </p>
      <div>
        <button type="submit" className="btn btn--oro" disabled={enviando}>
          {enviando ? "Sumando…" : "Sumar"}
        </button>
      </div>
    </form>
  );
}

export function EditarTratamiento({ id, nombre, palabras, slug }: { id: number; nombre: string; palabras: string; slug: string }) {
  const [aviso, accion, enviando] = useActionState(editarTratamiento, null);
  return (
    <form action={accion} className="acciones" style={{ display: "contents" }}>
      <input type="hidden" name="id" value={id} />
      <div className="campo">
        <label htmlFor={`t-${id}-nombre`} className="trat__nombre">
          Nombre <span className="panel__nota">({slug})</span>
        </label>
        <input id={`t-${id}-nombre`} name="nombre" defaultValue={nombre} required maxLength={80} />
      </div>
      <div className="campo">
        <label htmlFor={`t-${id}-palabras`}>Palabras</label>
        <input id={`t-${id}-palabras`} name="palabras" defaultValue={palabras} maxLength={400} />
      </div>
      <div className="acciones" style={{ alignItems: "center" }}>
        <button type="submit" className="btn btn--linea btn--chico" disabled={enviando}>
          Guardar
        </button>
        <span className={aviso === "Guardado." ? "panel__ok" : "panel__error"} role="status">
          {aviso}
        </span>
      </div>
    </form>
  );
}
