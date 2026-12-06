import type { Metadata } from "next";
import Link from "next/link";
import { FormOlvide } from "@/components/mi-local/FormsCuenta";

export const metadata: Metadata = { title: "Olvidé mi contraseña" };

export default function Olvide() {
  return (
    <section className="cuenta">
      <p className="cabecera__antetitulo">Mi local</p>
      <h1 className="cuenta__titulo">Olvidé mi contraseña</h1>
      <p className="cuenta__bajada">
        Escribí el mail de tu cuenta y te mandamos un link para crear una contraseña nueva. Abrilo desde este mismo celu o
        compu.
      </p>
      <FormOlvide />
      <div className="cuenta__pie">
        <p>
          <Link href="/mi-local/ingresar">Volver a entrar</Link>
        </p>
      </div>
    </section>
  );
}
