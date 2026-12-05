import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Migas } from "@/components/paginas/Marco";
import { MapaZona } from "@/components/paginas/MapaZona";
import { TarjetaLugar } from "@/components/paginas/TarjetaLugar";
import { obtenerCombinaciones, obtenerPagina } from "@/lib/seo";
import { textosDe } from "@/lib/seo-textos";
import { absoluta, jsonLd, OG_BASE } from "@/lib/sitio";
import { enFrase, listaEnProsa, mensajeWhatsApp } from "@/lib/texto";
import type { PaginaSeo } from "@/lib/tipos";

type Props = PageProps<"/[termino]/[localidad]">;

/**
 * Solo existen las combinaciones con al menos un centro aprobado en la localidad. Las que
 * aparecen después del build (un centro nuevo) se generan en el primer pedido, completas.
 */
export async function generateStaticParams() {
  const combos = await obtenerCombinaciones();
  // Next pide al menos una; si todavía no hay centros, una que responde 404
  if (!combos.length) return [{ termino: "-", localidad: "-" }];
  return combos.map(({ termino, localidad }) => ({ termino, localidad }));
}

function armar(p: PaginaSeo) {
  const esProducto = p.termino.rubro === "productos";
  const que = enFrase(p.termino.nombre);
  const lugar = p.localidad.nombre;
  const titulo = `${p.termino.nombre} en ${lugar}`;
  const descripcion = esProducto
    ? `Dónde conseguir ${que} en ${lugar}, ${p.provincia.nombre}: los locales más cerca, con WhatsApp para consultar si lo tienen.`
    : `Dónde hacerte ${que} en ${lugar}, ${p.provincia.nombre}: los lugares más cerca, con WhatsApp para pedir turno al toque.`;
  return { esProducto, que, lugar, titulo, descripcion, ruta: `/${p.termino.slug}/${p.localidad.slug}` };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { termino, localidad } = await params;
  const p = await obtenerPagina(termino, localidad);
  if (!p) return {};
  const { titulo, descripcion, ruta } = armar(p);
  return {
    title: titulo,
    description: descripcion,
    alternates: { canonical: ruta },
    openGraph: { ...OG_BASE, title: `¿Dónde hay ${enFrase(p.termino.nombre)} en ${p.localidad.nombre}?`, description: descripcion, url: ruta },
  };
}

export default async function PaginaTratamiento({ params }: Props) {
  const { termino, localidad } = await params;
  const [p, combos] = await Promise.all([obtenerPagina(termino, localidad), obtenerCombinaciones()]);
  if (!p) notFound();

  const { esProducto, que, lugar, titulo, ruta } = armar(p);
  const textos = textosDe(p.termino.slug, p.termino.categoria.slug, que, lugar);
  const mensaje = esProducto ? mensajeWhatsApp([], [que]) : mensajeWhatsApp([que]);
  const existe = new Set(combos.map((c) => `${c.termino}/${c.localidad}`));
  const rutaCategoria = `/${p.termino.categoria.slug}/${p.localidad.slug}`;

  const nombres = listaEnProsa(p.centros.slice(0, 3).map((c) => c.nombre));
  const faq = [
    {
      p: `¿Dónde hay ${que} en ${lugar}?`,
      r: `En ${lugar} y alrededores podés ${esProducto ? "conseguir" : "hacerte"} ${que} en ${nombres}. En cada uno tenés el botón de WhatsApp con el mensaje ya armado.`,
    },
    ...textos.faq,
    {
      p: "¿Puedo buscar varias cosas juntas?",
      r: "Sí. En Dónde Hay elegís todo lo que necesitás y te mostramos el lugar más cerca que hace todo junto, o la mejor combinación de lugares.",
    },
  ];

  const migas = [
    { nombre: "Inicio", href: "/" },
    ...(p.termino.es_categoria ? [] : [{ nombre: `${p.termino.categoria.nombre} en ${lugar}`, href: rutaCategoria }]),
    { nombre: titulo },
  ];

  const schema = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: migas.map((m, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: m.nombre,
        item: absoluta(m.href ?? ruta),
      })),
    },
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: titulo,
      itemListElement: p.centros.map((c, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: c.nombre,
        url: absoluta(`/centro/${c.slug}`),
      })),
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faq.map((f) => ({ "@type": "Question", name: f.p, acceptedAnswer: { "@type": "Answer", text: f.r } })),
    },
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(schema) }} />

      <section className="cabecera">
        <Migas items={migas} />
        <p className="cabecera__antetitulo">
          {lugar}, {p.provincia.nombre}
        </p>
        <h1 className="cabecera__titulo">{titulo}</h1>
        <p className="cabecera__bajada">{textos.intro}</p>
      </section>

      <section className="zona" aria-labelledby="zona-titulo">
        <div className="zona__lista">
          <h2 id="zona-titulo" className="titulo-seccion">
            {esProducto ? "Dónde conseguirlo, del más cerca al más lejos" : "Los lugares más cerca"}
          </h2>
          <ol className="lugares">
            {p.centros.map((c, i) => (
              <li key={c.slug}>
                <TarjetaLugar c={c} n={i + 1} lugar={lugar} mensaje={mensaje} verbo={esProducto ? "Tiene" : "Hace"} />
              </li>
            ))}
          </ol>
        </div>
        <aside className="zona__mapa">
          <MapaZona centro={p.localidad} nombre={lugar} puntos={p.centros} />
        </aside>
      </section>

      {p.termino.es_categoria ? (
        <section className="bloque" aria-labelledby="opciones-titulo">
          <h2 id="opciones-titulo" className="titulo-seccion">
            Qué entra en {enFrase(p.termino.nombre)}
          </h2>
          <ul className="fichas">
            {p.opciones.map((o) => (
              <li key={o.slug}>
                {existe.has(`${o.slug}/${p.localidad.slug}`) ? (
                  <Link className="ficha ficha--link" href={`/${o.slug}/${p.localidad.slug}`}>
                    {o.nombre}
                  </Link>
                ) : (
                  <span className="ficha">{o.nombre}</span>
                )}
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <p className="bloque bloque--corto">
          <Link className="enlace" href={rutaCategoria}>
            Ver todo lo de {enFrase(p.termino.categoria.nombre)} en {lugar}
          </Link>
        </p>
      )}

      <section className="bloque consejo" aria-labelledby="antes-titulo">
        <h2 id="antes-titulo" className="titulo-seccion">
          {esProducto ? "Antes de ir" : "Antes del turno"}
        </h2>
        <p>{textos.antes}</p>
      </section>

      <section className="bloque" aria-labelledby="faq-titulo">
        <h2 id="faq-titulo" className="titulo-seccion">
          Preguntas frecuentes
        </h2>
        <div className="faq">
          {faq.map((f) => (
            <details key={f.p} className="faq__item">
              <summary>{f.p}</summary>
              <p>{f.r}</p>
            </details>
          ))}
        </div>
      </section>

      {(p.cercanas.length > 0 || p.otros.length > 0) && (
        <nav className="bloque vecinos" aria-label="Otras búsquedas">
          {p.cercanas.length > 0 && (
            <div>
              <h2 className="titulo-seccion">Cerca de {lugar} también hay</h2>
              <ul className="enlaces">
                {p.cercanas.map((l) => (
                  <li key={l.slug}>
                    <Link href={`/${p.termino.slug}/${l.slug}`}>
                      {p.termino.nombre} en {l.nombre}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {p.otros.length > 0 && (
            <div>
              <h2 className="titulo-seccion">En {lugar} también podés buscar</h2>
              <ul className="enlaces">
                {p.otros.map((o) => (
                  <li key={o.slug}>
                    <Link href={`/${o.slug}/${p.localidad.slug}`}>{o.nombre}</Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </nav>
      )}

      <section className="llamado">
        <h2 className="llamado__titulo">¿Necesitás más de una cosa?</h2>
        <p>Elegí todo junto en el buscador y te mostramos el lugar más cerca que hace todo.</p>
        <Link prefetch={false} className="btn btn--oro" href="/#buscador">
          Buscar todo junto
        </Link>
      </section>
    </>
  );
}
