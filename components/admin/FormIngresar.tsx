"use client";

import { useActionState } from "react";
import { ingresar } from "@/app/admin/acciones";

export function FormIngresar() {
  const [error, accion, enviando] = useActionState(ingresar, null);
  return (
    <form action={accion} className="ingresar__form">
      <div className="campo">
        <label htmlFor="ing-email">Mail</label>
        <input id="ing-email" name="email" type="email" autoComplete="username" required />
      </div>
      <div className="campo">
        <label htmlFor="ing-clave">Contraseña</label>
        <input id="ing-clave" name="clave" type="password" autoComplete="current-password" required />
      </div>
      <p className="panel__error" role="alert">
        {error}
      </p>
      <button type="submit" className="btn btn--oro" disabled={enviando}>
        {enviando ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
