"use client";

import { useId, useState, useTransition } from "react";
import { sumarseListaEspera } from "@/app/acciones";

type Props = {
  terminos: string[];
  localidadId: number;
  /** "lo que buscás" en prosa, para la confirmación */
  que: string;
  lugar: string;
};

/** Dejá tu WhatsApp y te avisamos. Sin cuentas ni contraseñas. */
export function ListaEspera({ terminos, localidadId, que, lugar }: Props) {
  const id = useId();
  const [nombre, setNombre] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [listo, setListo] = useState(false);
  const [enviando, start] = useTransition();

  if (listo) {
    return (
      <p className="espera__listo" role="status">
        ¡Listo, {nombre.trim().split(" ")[0]}! Apenas haya dónde hacerte {que} en {lugar}, te escribimos por WhatsApp.
      </p>
    );
  }

  return (
    <form
      className="espera"
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        start(async () => {
          const r = await sumarseListaEspera({ nombre, whatsapp, terminos, localidadId });
          if (r.ok) setListo(true);
          else setError(r.error);
        });
      }}
    >
      <div className="espera__campos">
        <label className="campo" htmlFor={`${id}-n`}>
          <span className="campo__label">Tu nombre</span>
          <input
            id={`${id}-n`}
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            autoComplete="given-name"
            maxLength={80}
            required
          />
        </label>
        <label className="campo" htmlFor={`${id}-w`}>
          <span className="campo__label">Tu WhatsApp</span>
          <input
            id={`${id}-w`}
            value={whatsapp}
            onChange={(e) => setWhatsapp(e.target.value)}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="11 5555 5555"
            aria-describedby={`${id}-ayuda`}
            required
          />
        </label>
      </div>
      <p id={`${id}-ayuda`} className="espera__ayuda">
        Solo lo usamos para avisarte. Nada de publicidad.
      </p>
      {error && (
        <p className="aviso" role="alert">
          {error}
        </p>
      )}
      <button type="submit" className="btn btn--claro" disabled={enviando} aria-busy={enviando}>
        {enviando ? "Anotándote…" : "Avisame"}
      </button>
    </form>
  );
}
