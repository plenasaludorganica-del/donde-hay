"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const SECCIONES = [
  { href: "/admin", nombre: "Centros" },
  { href: "/admin/estadisticas", nombre: "Búsquedas" },
  { href: "/admin/tratamientos", nombre: "Tratamientos" },
  { href: "/admin/novedades", nombre: "Novedades" },
  { href: "/admin/herramientas", nombre: "Herramientas" },
];

function NavegacionConRuta() {
  const ruta = usePathname();
  const activa = SECCIONES.findLast((s) => ruta === s.href || ruta.startsWith(`${s.href}/`))?.href ?? null;
  return <Lista activa={activa} />;
}

function Lista({ activa }: { activa: string | null }) {
  return (
    <nav className="panel__nav" aria-label="Secciones del panel">
      <ul>
        {SECCIONES.map((s) => (
          <li key={s.href}>
            <Link href={s.href} aria-current={s.href === activa ? "page" : undefined}>
              {s.nombre}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Con `activa` explícita no lee la ruta (sirve de reemplazo mientras carga). */
export function Navegacion({ activa }: { activa?: string | null }) {
  return activa === undefined ? <NavegacionConRuta /> : <Lista activa={activa} />;
}
