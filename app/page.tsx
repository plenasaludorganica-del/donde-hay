import Link from "next/link";
import { Buscador } from "@/components/buscador/Buscador";
import { LogoMezcla } from "@/components/lab/Logos";
import { obtenerCatalogo, obtenerProvincias } from "@/lib/datos";
import "./inicio.css";

// La home cinematográfica (3D, scroll) llega en la fase 3: esta es la versión funcional del buscador.
export default async function Inicio() {
  const [catalogo, provincias] = await Promise.all([obtenerCatalogo(), obtenerProvincias()]);

  return (
    <div className="inicio">
      <div className="fondo" aria-hidden>
        <span className="fondo__luz fondo__luz--agua" />
        <span className="fondo__luz fondo__luz--durazno" />
        <span className="fondo__luz fondo__luz--rosa" />
      </div>

      <a className="saltar" href="#buscador">
        Ir al buscador
      </a>

      <header className="arriba">
        <Link href="/" className="arriba__logo" aria-label="Dónde Hay, inicio">
          <LogoMezcla size={30} />
        </Link>
        <a href="#sumate" className="arriba__link">
          Sumá tu centro
        </a>
      </header>

      <main>
        <section className="portada" aria-labelledby="titulo">
          <h1 id="titulo" className="portada__titulo">
            <LogoMezcla size={64} word={false} />
            <span className="portada__marca">¿Dónde hay?</span>
          </h1>
          <p className="portada__bajada">
            Elegí todo lo que te querés hacer, o lo que salís a comprar, y te mostramos el lugar más cerca que lo
            tiene todo: pestañas, uñas, depilación, faciales, peluquería, perfumería, insumos y mucho más.
          </p>
        </section>

        <section id="buscador" className="seccion-buscador" aria-label="Buscador">
          <Buscador catalogo={catalogo} provincias={provincias} />
        </section>

        <section id="sumate" className="sumate" aria-labelledby="sumate-titulo">
          <h2 id="sumate-titulo" className="sumate__titulo">
            ¿Tenés un centro de estética, un salón o un local de belleza?
          </h2>
          <p className="sumate__texto">
            Muy pronto vas a poder sumarlo desde acá, gratis: estéticas, peluquerías, barberías, spas, consultorios de
            medicina y kinesiología estética, perfumerías y casas de insumos.
          </p>
        </section>
      </main>

      <footer className="pie">
        <LogoMezcla size={22} />
        <p>Hecho en Argentina para encontrar dónde hay, cerca tuyo.</p>
      </footer>
    </div>
  );
}
