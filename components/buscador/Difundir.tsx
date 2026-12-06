"use client";

import Link from "next/link";
import { useState } from "react";
import { IconoWhatsApp } from "@/components/paginas/Marco";

/**
 * Cuando en la ciudad de quien busca todavía no se sumó ningún local, le pedimos que mande
 * Dónde Hay a quienes conoce con un emprendimiento ahí: así el sitio crece boca a boca.
 */
export function Difundir({ lugar }: { lugar: string }) {
  const [copiado, setCopiado] = useState(false);
  // los resultados solo se dibujan en el navegador, después de buscar
  const url = `${typeof window === "undefined" ? "" : window.location.origin}/sumate`;
  const mensaje = `Hola! Te paso Dónde Hay: una página donde la gente busca tratamientos, servicios y productos de belleza cerca de su casa. Podés sumar tu emprendimiento gratis acá: ${url}`;

  return (
    <div className="difundir">
      <p className="difundir__texto">
        ¿Conocés a alguien con un emprendimiento de belleza en {lugar}? Mandale esta página: sumarse es gratis, y la
        próxima vez que busques lo vas a encontrar acá.
      </p>
      <div className="difundir__acciones">
        <a className="btn btn--wa" href={`https://wa.me/?text=${encodeURIComponent(mensaje)}`} target="_blank" rel="noopener noreferrer">
          <IconoWhatsApp />
          Mandarla por WhatsApp
        </a>
        <button
          type="button"
          className="btn btn--linea"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(url);
              setCopiado(true);
              setTimeout(() => setCopiado(false), 2500);
            } catch {
              // sin permiso para el portapapeles: el link igual queda a mano en WhatsApp
            }
          }}
        >
          {copiado ? "¡Link copiado!" : "Copiar el link"}
        </button>
      </div>
      <p className="difundir__propio">
        ¿El emprendimiento es tuyo? <Link href="/sumate">Sumalo gratis</Link>.
      </p>
      <p className="sr-only" role="status">
        {copiado ? "Link copiado" : ""}
      </p>
    </div>
  );
}
