import type { Metadata } from "next";
import Link from "next/link";
import { FormNuevaClave } from "@/components/mi-local/FormsCuenta";

export const metadata: Metadata = { title: "Contraseña nueva" };

export default function NuevaClave() {
  return (
    <section className="cuenta">
      <p className="cabecera__antetitulo">Mi local</p>
      <h1 className="cuenta__titulo">Elegí tu contraseña nueva</h1>
      <p className="cuenta__bajada">La vas a usar para entrar a Mi local de ahora en más.</p>
      <FormNuevaClave />
      <div className="cuenta__pie">
        <p>
          <Link href="/mi-local">Volver a Mi local</Link>
        </p>
      </div>
    </section>
  );
}
