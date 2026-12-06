import type { Metadata } from "next";
import { Migas } from "@/components/paginas/Marco";
import { FormCentro } from "@/components/centro/FormCentro";
import { obtenerCatalogo, obtenerProvincias } from "@/lib/datos";
import { OG_BASE } from "@/lib/sitio";
import { enviarAlta } from "./acciones";

const descripcion =
  "Sumá gratis tu centro de estética, salón, barbería, spa, consultorio o local de belleza a Dónde Hay y que te encuentren cerca.";

export const metadata: Metadata = {
  title: "Sumá tu centro gratis",
  description: descripcion,
  alternates: { canonical: "/sumate" },
  openGraph: { ...OG_BASE, title: "Sumá tu centro a Dónde Hay, gratis", description: descripcion, url: "/sumate" },
};

export default async function Sumate() {
  const [catalogo, provincias] = await Promise.all([obtenerCatalogo(), obtenerProvincias()]);

  return (
    <>
      <section className="cabecera">
        <Migas items={[{ nombre: "Inicio", href: "/" }, { nombre: "Sumá tu centro" }]} />
        <p className="cabecera__antetitulo">Gratis</p>
        <h1 className="cabecera__titulo">Sumá tu centro</h1>
        <p className="cabecera__bajada">
          Estéticas, peluquerías, barberías, spas, consultorios de medicina y kinesiología estética, perfumerías y casas de
          insumos. Completá los datos, marcá lo que hacés y te encuentran cuando lo buscan cerca. Lo revisamos y lo
          publicamos.
        </p>
      </section>
      <FormCentro modo="alta" catalogo={catalogo} provincias={provincias} enviar={enviarAlta} />
    </>
  );
}
