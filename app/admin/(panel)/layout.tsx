import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { LogoMezcla } from "@/components/lab/Logos";
import { Navegacion } from "@/components/admin/Navegacion";
import { salir } from "../acciones";

export default function LayoutPanel({ children }: { children: ReactNode }) {
  return (
    <>
      <header className="panel__arriba">
        <Link prefetch={false} href="/" className="panel__logo" aria-label="Ir al sitio">
          <LogoMezcla size={24} />
        </Link>
        <Suspense fallback={<Navegacion activa={null} />}>
          <Navegacion />
        </Suspense>
        <form action={salir}>
          <button type="submit" className="panel__salir">
            Salir
          </button>
        </form>
      </header>
      <main id="contenido" className="panel__cuerpo">
        {children}
      </main>
    </>
  );
}
