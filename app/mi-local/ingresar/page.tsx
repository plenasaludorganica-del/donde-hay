import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { FormIngresarLocal } from "@/components/mi-local/FormsCuenta";

export const metadata: Metadata = { title: "Entrar" };

const AVISOS: Record<string, string> = {
  confirmada:
    "Si estabas confirmando tu mail, ya podés entrar con tu mail y tu contraseña. Si te dice que falta confirmar, volvé a crear la cuenta con el mismo mail y te llega un link nuevo.",
  link: "Ese link ya venció o ya se usó. Pedí uno nuevo en “Olvidé mi contraseña” y abrilo desde el mismo celu o compu donde lo pediste.",
};

async function AvisoLink({ searchParams }: { searchParams: PageProps<"/mi-local/ingresar">["searchParams"] }) {
  const { aviso } = await searchParams;
  const texto = typeof aviso === "string" ? AVISOS[aviso] : undefined;
  return texto ? (
    <p className="cuenta__aviso" role="status">
      {texto}
    </p>
  ) : null;
}

export default function Ingresar({ searchParams }: PageProps<"/mi-local/ingresar">) {
  return (
    <section className="cuenta">
      <p className="cabecera__antetitulo">Para centros y locales</p>
      <h1 className="cuenta__titulo">Entrá a Mi local</h1>
      <p className="cuenta__bajada">Desde acá cambiás los datos, las fotos, los horarios y lo que hacés en tu centro.</p>
      <Suspense>
        <AvisoLink searchParams={searchParams} />
      </Suspense>
      <FormIngresarLocal />
      <div className="cuenta__pie">
        <p>
          ¿Primera vez? <Link href="/mi-local/crear-cuenta">Creá tu cuenta</Link> con el mismo mail que dejaste al sumar tu
          centro.
        </p>
        <p>
          ¿Todavía no está tu centro? <Link href="/sumate">Sumalo gratis</Link>.
        </p>
      </div>
    </section>
  );
}
