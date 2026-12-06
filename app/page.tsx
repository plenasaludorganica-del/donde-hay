/* eslint-disable @next/next/no-img-element -- las fotos ya van optimizadas a mano en public/fotos */
import type { Metadata } from "next";
import Link from "next/link";
import { Buscador } from "@/components/buscador/Buscador";
import { Atajos, Indice } from "@/components/escena/Atajos";
import { Cartel } from "@/components/escena/Cartel";
import { Cine } from "@/components/escena/Cine";
import { Escenario } from "@/components/escena/Escenario";
import { Novedades } from "@/components/escena/Novedades";
import { Revista, type Nota } from "@/components/escena/Revista";
import { LogoMezcla } from "@/components/lab/Logos";
import { obtenerCatalogo, obtenerHerramientas, obtenerNovedades, obtenerProvincias } from "@/lib/datos";
import { absoluta, jsonLd, MAIL_CONTACTO, NOMBRE_SITIO, OG_BASE } from "@/lib/sitio";
import { listaEnProsa } from "@/lib/texto";
import "./inicio.css";

// lo más buscado, como acceso directo desde la portada
const ATAJOS = [
  "pestanas",
  "unas",
  "depilacion",
  "cejas",
  "faciales",
  "peluqueria",
  "medicina-estetica",
  "perfumeria",
  "insumos-de-unas",
];

const PASOS = [
  {
    titulo: "Elegí todo lo que te querés hacer o comprar.",
    texto: "Sumá varias cosas a la misma búsqueda: servicios, tratamientos y productos.",
  },
  { titulo: "Decinos dónde estás.", texto: "Con tu ubicación, o eligiendo provincia y localidad." },
  {
    titulo: "Escribile por WhatsApp.",
    texto: "El mensaje ya sale armado con lo que elegiste. Solo tenés que pedir turno.",
  },
];

// las notas de la revista: una foto grande por rubro, con su botón para buscarlo cerca
const NOTAS: Nota[] = [
  {
    slug: "perfumeria",
    numero: "01",
    seccion: "Perfumería",
    titulo: "Una fragancia que hable de vos",
    bajada: "Perfumerías y casas de fragancias cerca tuyo, para probar antes de elegir.",
    foto: "/fotos/perfume.webp",
    encuadre: "64% 35%",
    alt: "Mujer perfumándose el cuello",
    boton: "Buscar perfumerías",
  },
  {
    slug: "unas",
    numero: "02",
    seccion: "Uñas",
    titulo: "Manos de revista, a pocas cuadras",
    bajada: "Semipermanente, kapping, esculpidas y nail art, con turno por WhatsApp.",
    foto: "/fotos/unas.webp",
    encuadre: "52% 50%",
    alt: "Manicura pintando las uñas de una clienta",
    boton: "Buscar uñas",
  },
  {
    slug: "faciales",
    numero: "03",
    seccion: "Faciales",
    titulo: "La piel, en buenas manos",
    bajada: "Limpiezas, peelings e hidratación profunda en centros de estética de tu zona.",
    foto: "/fotos/facial.webp",
    encuadre: "46% 50%",
    alt: "Cosmetóloga aplicando una máscara facial",
    boton: "Buscar faciales",
  },
  {
    slug: "masajes",
    numero: "04",
    seccion: "Masajes y spa",
    titulo: "Una hora solo para vos",
    bajada: "Descontracturantes, relajantes y con piedras calientes, cerca de tu casa o del trabajo.",
    foto: "/fotos/masajes.webp",
    encuadre: "55% 50%",
    alt: "Masajista haciendo un masaje de espalda",
    boton: "Buscar masajes",
  },
];

const DESCRIPCION =
  "Tratamientos, servicios y productos de belleza en Argentina. Elegí todo lo que necesitás y te mostramos dónde hay, cerca tuyo, con WhatsApp para pedir turno.";

export const metadata: Metadata = {
  title: { absolute: "Dónde Hay · Belleza cerca tuyo, todo en un mismo lugar" },
  description: DESCRIPCION,
  alternates: { canonical: "/" },
  openGraph: { ...OG_BASE, title: "¿Dónde hay?", description: DESCRIPCION, url: "/" },
};

const SCHEMA = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: NOMBRE_SITIO,
  url: absoluta("/"),
  inLanguage: "es-AR",
  description: DESCRIPCION,
};

export default async function Inicio() {
  const [catalogo, provincias, novedades, herramientas] = await Promise.all([
    obtenerCatalogo(),
    obtenerProvincias(),
    // si las novedades fallan, la portada sale igual sin esa sección
    obtenerNovedades().catch(() => []),
    obtenerHerramientas().catch(() => []),
  ]);
  const categorias = catalogo.flatMap((r) => r.categorias);
  const nombresCategorias = new Map(categorias.map((c) => [c.slug, c.nombre]));
  const atajos = ATAJOS.map((slug) => categorias.find((c) => c.slug === slug))
    .filter((c) => !!c)
    .map((c) => ({ slug: c.slug, nombre: c.nombre }));
  const indice = categorias.map((c) => ({
    slug: c.slug,
    nombre: c.nombre,
    detalle: listaEnProsa([...c.opciones.slice(0, 4).map((o) => o.nombre.toLowerCase()), "más"]),
  }));

  return (
    <Cine>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(SCHEMA) }} />
      <Escenario />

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
          <div className="portada__contenido" data-hero-exit>
            <h1 id="titulo" className="portada__titulo">
              <LogoMezcla size={120} word={false} prioridad />
              <span className="portada__marca">¿Dónde hay?</span>
            </h1>
            <p className="portada__bajada">
              Tratamientos, servicios y productos de belleza. Buscá lo que necesitás y te mostramos dónde hay, cerca
              tuyo.
            </p>
          </div>
          <Cartel />
          <div className="portada__atajos">
            <p className="portada__atajos-titulo">Empezá por acá</p>
            <Atajos items={atajos} />
            <a href="#buscador" className="portada__mas">
              Ver todo lo que podés buscar
            </a>
          </div>
        </section>

        <Novedades novedades={novedades} categorias={nombresCategorias} />

        <section className="manifiesto" aria-label="Qué es Dónde Hay">
          {/* objetos que flotan a distinta velocidad: profundidad de revista */}
          <img className="flota flota--cinta" src="/fotos/cinta.webp" alt="" aria-hidden data-speed="-0.35" />
          <img className="difusa difusa--manifiesto" src="/fotos/perfumes-difusa.webp" alt="" aria-hidden data-speed="0.25" />
          <p className="manifiesto__titulo" data-reveal="lines">
            Láser a la mañana, uñas al mediodía y pestañas antes de cenar. <em>O todo junto</em>, en el mismo lugar y a
            pocas cuadras.
          </p>
          <p className="manifiesto__texto">
            Elegís todo lo que te querés hacer y te mostramos el lugar más cerca que hace todo. Si nadie lo hace todo
            junto, te armamos el combo con los más cercanos. También perfumerías, maquillaje e insumos.
          </p>
        </section>

        <Revista notas={NOTAS} />

        <section id="buscador" className="seccion-buscador" aria-label="Buscador">
          <img className="difusa difusa--buscador-a" src="/fotos/unas-difusa.webp" alt="" aria-hidden data-speed="0.3" />
          <img className="difusa difusa--buscador-b" src="/fotos/masajes-difusa.webp" alt="" aria-hidden data-speed="-0.2" />
          <Buscador catalogo={catalogo} provincias={provincias} />
        </section>

        <section className="pasos" data-steps aria-labelledby="pasos-titulo">
          <img className="flota flota--piedras" src="/fotos/piedras.webp" alt="" aria-hidden />
          <h2 id="pasos-titulo" className="sr-only">
            Cómo funciona
          </h2>
          <ol className="pasos__pila">
            {PASOS.map((p, i) => (
              <li key={p.titulo} className="pasos__item" data-step>
                <span className="pasos__num" aria-hidden>
                  {i + 1}
                </span>
                <h3 className="pasos__titulo">{p.titulo}</h3>
                <p className="pasos__texto">{p.texto}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="indice" aria-labelledby="indice-titulo">
          <img className="flota flota--pregunta" src="/fotos/pregunta.webp" alt="" aria-hidden data-speed="0.45" />
          <img className="difusa difusa--indice" src="/fotos/facial-difusa.webp" alt="" aria-hidden data-speed="0.2" />
          <h2 id="indice-titulo" className="indice__titulo" data-reveal="lines">
            Todo lo que podés buscar
          </h2>
          <p className="indice__bajada">Tocá una categoría y la sumamos a tu búsqueda.</p>
          <Indice items={indice} />
        </section>

        <section id="sumate" className="sumate" aria-labelledby="sumate-titulo" data-scale-in>
          <img className="flota flota--ambar" src="/fotos/ambar.webp" alt="" aria-hidden data-speed="0.6" />
          <div className="sumate__caja">
            <h2 id="sumate-titulo" className="sumate__titulo" data-reveal="lines">
              ¿Tenés un centro, un salón o un local de belleza?
            </h2>
            <p className="sumate__texto">
              Sumalo gratis y que te encuentren cuando buscan lo que hacés, cerca: estéticas, peluquerías, barberías,
              spas, consultorios de medicina y kinesiología estética, perfumerías y casas de insumos.
            </p>
            <Link href="/sumate" className="btn sumate__boton">
              Sumá tu centro
            </Link>
            <p className="sumate__extra">
              ¿Ya está tu centro? <Link href="/mi-local/ingresar">Entrá a Mi local</Link> y cambiá tus datos cuando quieras.
            </p>
            {herramientas.length > 0 && (
              <p className="sumate__extra">
                Recomendados para centros:{" "}
                {herramientas.map((h, i) => (
                  <span key={h.id}>
                    {i > 0 && " · "}
                    <a href={h.url} target="_blank" rel="noopener">
                      {h.nombre}
                      <span className="sr-only"> (se abre en otra pestaña)</span>
                    </a>
                  </span>
                ))}
              </p>
            )}
          </div>
        </section>
      </main>

      <footer className="pie">
        <LogoMezcla size={22} />
        <p>Hecho en Argentina para encontrar dónde hay, cerca tuyo.</p>
        <p>
          Contacto: <a href={`mailto:${MAIL_CONTACTO}`}>{MAIL_CONTACTO}</a>
        </p>
      </footer>
    </Cine>
  );
}
