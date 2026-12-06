"use client";

import { useActionState, useRef, useState } from "react";
import { crearHerramienta, editarHerramienta } from "@/app/admin/acciones";
import { comprimirFoto, crearRepartidor, subirFoto } from "@/components/centro/fotos-navegador";
import { urlFoto } from "@/lib/fotos";

type Valores = {
  id: number;
  nombre: string;
  texto: string;
  url: string;
  boton: string | null;
  imagen: string | null;
  orden: number;
};

/** Imagen opcional: se achica en el navegador y se sube antes de guardar. */
function Imagen({ prefijo, inicial }: { prefijo: string; inicial: string | null }) {
  const [ruta, setRuta] = useState(inicial ?? "");
  const [estado, setEstado] = useState<string | null>(null);
  const repartidor = useRef<ReturnType<typeof crearRepartidor> | null>(null);

  async function elegir(archivo: File | undefined) {
    if (!archivo) return;
    setEstado("Subiendo la imagen…");
    try {
      const { blob, ext } = await comprimirFoto(archivo);
      repartidor.current ??= crearRepartidor();
      const nueva = repartidor.current(ext);
      await subirFoto(nueva, blob);
      setRuta(nueva);
      setEstado(null);
    } catch (e) {
      setEstado(e instanceof Error ? e.message : "No se pudo subir la imagen.");
    }
  }

  return (
    <div className="campo campo--ancho">
      <label htmlFor={`${prefijo}-imagen`}>Imagen (opcional: una captura de la app queda bien)</label>
      <input type="hidden" name="imagen" value={ruta} />
      {ruta && (
        <div className="herr-imagen">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={urlFoto(ruta)} alt="" />
          <button type="button" className="btn btn--linea btn--chico" onClick={() => setRuta("")}>
            Sacar imagen
          </button>
        </div>
      )}
      <input
        id={`${prefijo}-imagen`}
        type="file"
        accept="image/*"
        onChange={(e) => {
          elegir(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      {estado && (
        <p className="panel__nota" role="status">
          {estado}
        </p>
      )}
    </div>
  );
}

function Campos({ prefijo, v }: { prefijo: string; v?: Valores }) {
  return (
    <div className="nuevo__campos nuevo__campos--novedad">
      <div className="campo">
        <label htmlFor={`${prefijo}-nombre`}>Nombre de la app</label>
        <input id={`${prefijo}-nombre`} name="nombre" required minLength={2} maxLength={80} defaultValue={v?.nombre} placeholder="Por ejemplo: Turnero" />
      </div>
      <div className="campo">
        <label htmlFor={`${prefijo}-url`}>Link de la app</label>
        <input id={`${prefijo}-url`} name="url" type="url" required maxLength={500} defaultValue={v?.url} placeholder="https://" />
      </div>
      <div className="campo campo--ancho">
        <label htmlFor={`${prefijo}-texto`}>Qué hace, en una o dos frases (hasta 300 letras)</label>
        <textarea id={`${prefijo}-texto`} name="texto" required minLength={3} maxLength={300} rows={3} defaultValue={v?.texto} />
      </div>
      <div className="campo">
        <label htmlFor={`${prefijo}-boton`}>Texto del botón (opcional)</label>
        <input id={`${prefijo}-boton`} name="boton" maxLength={40} defaultValue={v?.boton ?? ""} placeholder="Si lo dejás vacío: Conocer …" />
      </div>
      <div className="campo">
        <label htmlFor={`${prefijo}-orden`}>Orden (las de número más bajo van primero)</label>
        <input id={`${prefijo}-orden`} name="orden" type="number" min={-999} max={999} step={1} defaultValue={v?.orden ?? 0} />
      </div>
      <Imagen prefijo={prefijo} inicial={v?.imagen ?? null} />
    </div>
  );
}

export function NuevaHerramienta() {
  const form = useRef<HTMLFormElement>(null);
  const [clave, setClave] = useState(0);
  const [aviso, accion, enviando] = useActionState(async (prev: string | null, datos: FormData) => {
    const r = await crearHerramienta(prev, datos);
    if (r === null) {
      form.current?.reset();
      setClave((k) => k + 1); // limpia también la imagen
    }
    return r ?? "Listo, ya se muestra.";
  }, null);

  return (
    <form ref={form} action={accion} className="nuevo" aria-labelledby="nueva-herramienta">
      <h2 id="nueva-herramienta" className="panel__subtitulo">
        Sumar una app
      </h2>
      <Campos key={clave} prefijo="nueva-herr" />
      <p className={aviso?.startsWith("Listo") ? "panel__ok" : "panel__error"} role="status">
        {aviso}
      </p>
      <div>
        <button type="submit" className="btn btn--oro" disabled={enviando}>
          {enviando ? "Guardando…" : "Publicar"}
        </button>
      </div>
    </form>
  );
}

export function EditarHerramienta({ v }: { v: Valores }) {
  const [aviso, accion, enviando] = useActionState(editarHerramienta, null);
  return (
    <form action={accion}>
      <input type="hidden" name="id" value={v.id} />
      <Campos prefijo={`herr-${v.id}`} v={v} />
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
