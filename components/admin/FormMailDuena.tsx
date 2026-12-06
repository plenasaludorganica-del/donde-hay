"use client";

import { useActionState } from "react";
import { guardarMailDuena } from "@/app/admin/acciones";

/** Mail de la persona responsable del centro (con ese mail entra a Mi local). */
export function FormMailDuena({ id, email, vinculada }: { id: string; email: string; vinculada: boolean }) {
  const [aviso, accion, enviando] = useActionState(guardarMailDuena.bind(null, id), null);
  return (
    <form action={accion} className="mail-duena">
      <div className="campo">
        <label htmlFor="mail-duena">Mail de la persona responsable</label>
        <input id="mail-duena" name="email" type="email" defaultValue={email} maxLength={254} autoComplete="off" />
      </div>
      <button type="submit" className="btn btn--linea btn--chico" disabled={enviando}>
        Guardar mail
      </button>
      <p className="panel__nota">
        {aviso ??
          (email
            ? vinculada
              ? "Ya creó su cuenta: edita el centro desde Mi local."
              : "Todavía no entró a Mi local con ese mail."
            : "Sin mail no puede editar el centro por su cuenta.")}
      </p>
    </form>
  );
}
