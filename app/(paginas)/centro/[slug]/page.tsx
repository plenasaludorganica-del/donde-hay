import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { IconoWhatsApp, Migas } from "@/components/paginas/Marco";
import { MapaZona } from "@/components/paginas/MapaZona";
import { obtenerCentrosPublicados, obtenerFicha } from "@/lib/seo";
import { absoluta, jsonLd, OG_BASE } from "@/lib/sitio";
import { enFrase, linkComoLlegar, linkInstagram, linkWhatsApp, listaEnProsa } from "@/lib/texto";
import type { FichaCentro } from "@/lib/tipos";
import { urlFoto } from "@/lib/fotos";

type Props = PageProps<"/centro/[slug]">;

const DIAS = ["lunes", "martes", "miercoles", "jueves", "viernes", "sabado", "domingo"];
const DIA_NOMBRE: Record<string, string> = {
  lunes: "Lunes",
  martes: "Martes",
  miercoles: "Miércoles",
  jueves: "Jueves",
  viernes: "Viernes",
  sabado: "Sábado",
  domingo: "Domingo",
};

export async function generateStaticParams() {
  const centros = await obtenerCentrosPublicados();
  if (!centros.length) return [{ slug: "-" }];
  return centros.map(({ slug }) => ({ slug }));
}

function resumen(f: FichaCentro) {
  const servicios = f.categorias.filter((c) => c.rubro === "servicios");
  const productos = f.categorias.filter((c) => c.rubro === "productos");
  const partes = [];
  if (servicios.length) partes.push(listaEnProsa(servicios.map((c) => enFrase(c.nombre))));
  if (productos.length) partes.push(listaEnProsa(productos.map((c) => enFrase(c.nombre))));
  return { servicios, productos, que: partes.join(" y ") };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const f = await obtenerFicha(slug);
  if (!f) return {};
  const { que } = resumen(f);
  const descripcion = `${f.nombre} en ${f.localidad.nombre}, ${f.provincia.nombre}: ${que}. Escribile por WhatsApp desde Dónde Hay.`;
  return {
    title: `${f.nombre} en ${f.localidad.nombre}`,
    description: descripcion.slice(0, 300),
    alternates: { canonical: `/centro/${f.slug}` },
    openGraph: { ...OG_BASE, title: f.nombre, description: descripcion, url: `/centro/${f.slug}` },
    // los centros de ejemplo nunca se indexan
    ...(f.es_ejemplo ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function FichaDelCentro({ params }: Props) {
  const { slug } = await params;
  const f = await obtenerFicha(slug);
  if (!f) notFound();

  const { servicios, productos } = resumen(f);
  const mensaje = servicios.length
    ? "Hola! Te encontré en Dónde Hay. ¿Tenés turno?"
    : "Hola! Te encontré en Dónde Hay. Quería hacerte una consulta.";
  const donde = [f.direccion, f.localidad.nombre, f.provincia.nombre].filter(Boolean).join(", ");
  const horarios = DIAS.filter((d) => typeof f.horarios?.[d] === "string" && f.horarios[d].trim());
  const ruta = `/centro/${f.slug}`;

  const schema = [
    {
      "@context": "https://schema.org",
      "@type": servicios.length ? "BeautySalon" : "Store",
      "@id": absoluta(ruta),
      name: f.nombre,
      url: absoluta(ruta),
      telephone: `+${f.whatsapp}`,
      ...(f.descripcion ? { description: f.descripcion } : {}),
      ...(f.fotos.length ? { image: f.fotos.map(urlFoto) } : {}),
      address: {
        "@type": "PostalAddress",
        ...(f.direccion ? { streetAddress: f.direccion } : {}),
        addressLocality: f.localidad.nombre,
        addressRegion: f.provincia.nombre,
        addressCountry: "AR",
      },
      geo: { "@type": "GeoCoordinates", latitude: f.lat, longitude: f.lng },
      ...(f.instagram ? { sameAs: [linkInstagram(f.instagram)] } : {}),
      makesOffer: f.categorias.flatMap((c) =>
        c.opciones.map((o) => ({
          "@type": "Offer",
          itemOffered: { "@type": c.rubro === "servicios" ? "Service" : "Product", name: o.nombre },
        })),
      ),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Inicio", item: absoluta("/") },
        { "@type": "ListItem", position: 2, name: f.nombre, item: absoluta(ruta) },
      ],
    },
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(schema) }} />

      <section className="cabecera cabecera--ficha">
        <Migas items={[{ nombre: "Inicio", href: "/" }, { nombre: f.nombre }]} />
        <p className="cabecera__antetitulo">
          {f.localidad.nombre}, {f.provincia.nombre}
        </p>
        <h1 className="cabecera__titulo">{f.nombre}</h1>
        {f.profesional && <p className="cabecera__bajada">Te atiende {f.profesional}.</p>}
        {(f.destacado || f.verificado || f.es_ejemplo) && (
          <p className="lugar__sellos">
            {f.destacado && <span className="sello sello--destacado">Destacado</span>}
            {f.verificado && <span className="sello">Verificado</span>}
            {f.es_ejemplo && <span className="sello sello--ejemplo">Centro de ejemplo</span>}
          </p>
        )}
        <div className="lugar__acciones">
          <a className="btn btn--wa" href={linkWhatsApp(f.whatsapp, mensaje)} target="_blank" rel="noopener noreferrer">
            <IconoWhatsApp />
            Escribile por WhatsApp
          </a>
          <a className="btn btn--linea" href={linkComoLlegar(f.lat, f.lng)} target="_blank" rel="noopener noreferrer">
            Cómo llegar
          </a>
          {f.instagram && (
            <a className="btn btn--linea" href={linkInstagram(f.instagram)} target="_blank" rel="noopener noreferrer">
              Instagram
            </a>
          )}
        </div>
      </section>

      {f.fotos.length > 0 && (
        <section className="fotos" aria-label="Fotos">
          {f.fotos.map((src, i) => (
            // las fotos las sube cada centro (Storage); se muestran tal cual
            // eslint-disable-next-line @next/next/no-img-element
            <img key={src} src={urlFoto(src)} alt={`${f.nombre}, foto ${i + 1}`} loading={i ? "lazy" : "eager"} />
          ))}
        </section>
      )}

      <section className="zona zona--ficha">
        <div className="zona__lista">
          {f.descripcion && (
            <div className="bloque bloque--pegado">
              <h2 className="titulo-seccion">Sobre {f.nombre}</h2>
              <p className="ficha-texto">{f.descripcion}</p>
            </div>
          )}

          {[
            { titulo: "Qué hace", lista: servicios },
            { titulo: "Qué tiene", lista: productos },
          ]
            .filter((g) => g.lista.length > 0)
            .map((g) => (
              <div key={g.titulo} className="bloque bloque--pegado">
                <h2 className="titulo-seccion">{g.titulo}</h2>
                <div className="rubros">
                  {g.lista.map((c) => (
                    <div key={c.slug} className="rubro">
                      <h3 className="rubro__nombre">
                        <Link href={`/${c.slug}/${f.localidad.slug}`}>
                          {c.nombre} en {f.localidad.nombre}
                        </Link>
                      </h3>
                      <ul className="fichas">
                        {c.opciones.map((o) => (
                          <li key={o.slug}>
                            <Link className="ficha ficha--link" href={`/${o.slug}/${f.localidad.slug}`}>
                              {o.nombre}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            ))}

          {horarios.length > 0 && (
            <div className="bloque bloque--pegado">
              <h2 className="titulo-seccion">Horarios</h2>
              <dl className="horarios">
                {horarios.map((d) => (
                  <div key={d}>
                    <dt>{DIA_NOMBRE[d]}</dt>
                    <dd>{f.horarios[d]}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
        <aside className="zona__mapa">
          <h2 className="titulo-seccion">Dónde está</h2>
          <p className="zona__direccion">{donde}</p>
          <MapaZona centro={f} nombre={f.nombre} puntos={[]} unico />
        </aside>
      </section>

      <section className="llamado">
        <h2 className="llamado__titulo">¿Buscás algo más?</h2>
        <p>Elegí todo lo que necesitás y te mostramos el lugar más cerca que hace todo.</p>
        <Link prefetch={false} className="btn btn--oro" href="/#buscador">
          Ir al buscador
        </Link>
      </section>
    </>
  );
}
