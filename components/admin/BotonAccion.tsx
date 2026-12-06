"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";

/** Botón de un formulario con acción de servidor: se deshabilita mientras trabaja. */
export function BotonAccion({
  children,
  className = "btn btn--linea btn--chico",
  confirmar,
  ...resto
}: { children: ReactNode; className?: string; confirmar?: string } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      className={className}
      disabled={pending}
      aria-busy={pending}
      onClick={(e) => {
        if (confirmar && !window.confirm(confirmar)) e.preventDefault();
      }}
      {...resto}
    >
      {children}
    </button>
  );
}
