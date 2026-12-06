import type { Metadata } from "next";
import Link from "next/link";
import { FormCrearCuenta } from "@/components/mi-local/FormsCuenta";

export const metadata: Metadata = { title: "Crear tu cuenta" };

export default function CrearCuenta() {
  return (
    <section className="cuenta">
      <p className="cabecera__antetitulo">Para centros y locales</p>
      <h1 className="cuenta__titulo">Creá tu cuenta</h1>
      <p className="cuenta__bajada">
        Usá el mismo mail que dejaste al sumar tu centro: así aparece solo en tu cuenta. Te mandamos un mail para
        confirmarlo.
      </p>
      <FormCrearCuenta />
      <div className="cuenta__pie">
        <p>
          ¿Ya tenés cuenta? <Link href="/mi-local/ingresar">Entrá</Link>.
        </p>
      </div>
    </section>
  );
}
