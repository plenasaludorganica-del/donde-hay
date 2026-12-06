"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { crearCuenta, ingresarLocal, nuevaClave, olvideClave, type Aviso } from "@/app/mi-local/acciones";
import { CLAVE_MIN } from "@/lib/centro-datos";
import "@/components/centro/form-centro.css";

function Mensaje({ aviso }: { aviso: Aviso }) {
  return (
    <p className={aviso?.ok ? "cuenta__ok" : "formc__error"} role={aviso?.ok ? "status" : "alert"}>
      {aviso?.texto}
    </p>
  );
}

function CampoMail() {
  return (
    <div className="formc__campo">
      <label htmlFor="cuenta-email">Tu mail</label>
      <input id="cuenta-email" name="email" type="email" autoComplete="email" autoCapitalize="none" spellCheck={false} required maxLength={254} />
    </div>
  );
}

/** Contraseña con un botón para verla (en el celu es fácil equivocarse). */
export function CampoClave({
  id = "cuenta-clave",
  nueva,
  etiqueta,
  name = "clave",
}: {
  id?: string;
  nueva?: boolean;
  etiqueta?: string;
  name?: string;
}) {
  const [ver, setVer] = useState(false);
  return (
    <div className="formc__campo">
      <label htmlFor={id}>{etiqueta ?? (nueva ? "Creá una contraseña" : "Contraseña")}</label>
      <div className="cuenta__clave">
        <input
          id={id}
          name={name}
          type={ver ? "text" : "password"}
          autoComplete={nueva ? "new-password" : "current-password"}
          minLength={nueva ? CLAVE_MIN : undefined}
          required
          aria-describedby={nueva ? `${id}-ayuda` : undefined}
        />
        <button type="button" className="cuenta__ver" onClick={() => setVer((v) => !v)} aria-pressed={ver}>
          {ver ? "Ocultar" : "Ver"}
        </button>
      </div>
      {nueva && <small id={`${id}-ayuda`}>Al menos {CLAVE_MIN} letras o números.</small>}
    </div>
  );
}

export function FormIngresarLocal() {
  const [aviso, accion, enviando] = useActionState(ingresarLocal, null);
  return (
    <form action={accion} className="formc cuenta__form">
      <CampoMail />
      <CampoClave />
      <Link href="/mi-local/olvide" className="cuenta__link">
        Olvidé mi contraseña
      </Link>
      <Mensaje aviso={aviso} />
      <button type="submit" className="btn btn--oro" disabled={enviando}>
        {enviando ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}

export function FormCrearCuenta() {
  const [aviso, accion, enviando] = useActionState(crearCuenta, null);
  if (aviso?.ok) {
    return (
      <p className="cuenta__ok cuenta__ok--grande" role="status">
        {aviso.texto}
      </p>
    );
  }
  return (
    <form action={accion} className="formc cuenta__form">
      <CampoMail />
      <CampoClave nueva />
      <Mensaje aviso={aviso} />
      <button type="submit" className="btn btn--oro" disabled={enviando}>
        {enviando ? "Creando…" : "Crear mi cuenta"}
      </button>
    </form>
  );
}

export function FormOlvide() {
  const [aviso, accion, enviando] = useActionState(olvideClave, null);
  if (aviso?.ok) {
    return (
      <p className="cuenta__ok cuenta__ok--grande" role="status">
        {aviso.texto}
      </p>
    );
  }
  return (
    <form action={accion} className="formc cuenta__form">
      <CampoMail />
      <Mensaje aviso={aviso} />
      <button type="submit" className="btn btn--oro" disabled={enviando}>
        {enviando ? "Mandando…" : "Mandarme el link"}
      </button>
    </form>
  );
}

export function FormNuevaClave() {
  const [aviso, accion, enviando] = useActionState(nuevaClave, null);
  return (
    <form action={accion} className="formc cuenta__form">
      <CampoClave nueva etiqueta="Tu contraseña nueva" />
      <Mensaje aviso={aviso} />
      <button type="submit" className="btn btn--oro" disabled={enviando}>
        {enviando ? "Guardando…" : "Guardar la contraseña"}
      </button>
    </form>
  );
}
