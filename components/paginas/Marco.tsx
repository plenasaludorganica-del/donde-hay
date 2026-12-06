import Link from "next/link";
import type { ReactNode } from "react";
import { LogoMezcla } from "@/components/lab/Logos";
import { MAIL_CONTACTO } from "@/lib/sitio";

/** Ícono de WhatsApp (el de la marca, en un solo color). */
export function IconoWhatsApp() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden>
      <path
        fill="currentColor"
        d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.7.3-.2.3-.9.9-.9 2.2s.9 2.5 1 2.7c.1.2 1.8 2.8 4.4 3.9 1.6.7 2.3.8 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z"
      />
    </svg>
  );
}

/** Migas de pan visibles (el schema BreadcrumbList va aparte, en la página). */
export function Migas({ items }: { items: Array<{ nombre: string; href?: string }> }) {
  return (
    <nav className="migas" aria-label="Estás en">
      <ol>
        {items.map((i, n) => (
          <li key={n}>
            {/* a la home se entra con carga completa: no hace falta precargar su 3D */}
            {i.href === "/" ? (
              <Link prefetch={false} href="/">{i.nombre}</Link>
            ) : i.href ? (
              <Link href={i.href}>{i.nombre}</Link>
            ) : (
              <span aria-current="page">{i.nombre}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** Encabezado y pie de las páginas livianas (las que llegan desde Google). */
export function Marco({ children }: { children: ReactNode }) {
  return (
    <div className="pagina">
      <a className="saltar" href="#contenido">
        Ir al contenido
      </a>
      <header className="pagina__arriba">
        <Link prefetch={false} href="/" className="pagina__logo" aria-label="Dónde Hay, inicio">
          <LogoMezcla size={28} />
        </Link>
        <Link prefetch={false} href="/#buscador" className="pagina__buscar">
          Buscar otra cosa
        </Link>
      </header>
      <main id="contenido">{children}</main>
      <footer className="pagina__pie">
        <LogoMezcla size={20} />
        <p>Tratamientos, servicios y productos de belleza, cerca tuyo.</p>
        <nav className="pagina__pie-links" aria-label="Para centros">
          <Link href="/sumate">Sumá tu centro</Link>
          <Link href="/mi-local">Mi local</Link>
          <a href={`mailto:${MAIL_CONTACTO}`}>{MAIL_CONTACTO}</a>
        </nav>
      </footer>
    </div>
  );
}
