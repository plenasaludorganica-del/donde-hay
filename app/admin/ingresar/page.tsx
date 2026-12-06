import type { Metadata } from "next";
import { LogoMezcla } from "@/components/lab/Logos";
import { FormIngresar } from "@/components/admin/FormIngresar";

export const metadata: Metadata = { title: "Ingresar" };

export default function Ingresar() {
  return (
    <main id="contenido" className="ingresar">
      <div className="ingresar__caja">
        <LogoMezcla size={30} />
        <h1 className="ingresar__titulo">Panel de Dónde Hay</h1>
        <FormIngresar />
      </div>
    </main>
  );
}
