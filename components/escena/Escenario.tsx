"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { MapPoster } from "@/components/lab/MapPoster";
import { useCapability } from "@/components/lab/useCapability";

// el 3D se descarga aparte, después del primer pintado
const EscenaInicio = dynamic(() => import("./EscenaInicio"), { ssr: false });
// el globo del viaje al buscar: se baja recién cuando el 3D ya está andando
const Globo = dynamic(() => import("./Globo"), { ssr: false });

/**
 * Fondo fijo de la home. Primero se pinta la imagen fija del mapa (y queda así en equipos
 * sin 3D o de gama muy baja); si el equipo puede, el 3D aparece encima con un fundido.
 */
export function Escenario() {
  const [tier, setTier] = useCapability();
  const [listo, setListo] = useState(false);
  const vivo = tier === "full" || tier === "lite";

  return (
    <>
      <div className="escena" aria-hidden data-tier={tier ?? "pendiente"}>
        <div className="escena__aurora">
          <span className="escena__luz escena__luz--agua" />
          <span className="escena__luz escena__luz--durazno" />
          <span className="escena__luz escena__luz--rosa" />
          <span className="escena__luz escena__luz--hielo" />
        </div>
        <MapPoster variant="nacar" className={`escena__poster${listo ? " is-hidden" : ""}`} />
        {vivo && (
          <div className={`escena__canvas${listo ? " is-ready" : ""}`}>
            <EscenaInicio
              tier={tier}
              onFallback={() => {
                // si el equipo no da, primero la versión liviana; recién después la imagen fija
                if (tier === "full") {
                  setTier("lite");
                  return;
                }
                setListo(false);
                setTier("static");
              }}
              onReady={() => requestAnimationFrame(() => setListo(true))}
            />
          </div>
        )}
        <div className="escena__grano" />
        <div className="escena__vineta" />
        <div className="escena__velo" />
      </div>
      {/* va afuera de la escena: tiene que quedar por encima de la página */}
      {vivo && listo && <Globo />}
    </>
  );
}
