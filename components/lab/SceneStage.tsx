"use client";

import { useState, type ComponentType } from "react";
import { MapPoster } from "./MapPoster";
import { useCapability, type Tier } from "./useCapability";

export type SceneComponentProps = {
  tier: Exclude<Tier, "static">;
  lights: Array<[number, number]>;
  target: [number, number] | null;
  onFallback: () => void;
  onReady?: () => void;
};

/**
 * Fondo 3D fijo detrás de toda la página. Primero se pinta la imagen fija del mapa (HTML),
 * y recién después, si el equipo puede, aparece la escena encima con un fundido.
 */
export function SceneStage({
  variant,
  Scene,
  lights,
  target,
  aurora = false,
}: {
  variant: "nacar" | "vidrio" | "cera";
  /** fondo de luces de color en capas, detrás del 3D */
  aurora?: boolean;
  Scene: ComponentType<SceneComponentProps>;
  lights: Array<[number, number]>;
  target: [number, number] | null;
}) {
  const [tier, setTier] = useCapability();
  const [ready, setReady] = useState(false);
  const live = tier === "full" || tier === "lite";

  return (
    <div className={`stage stage--${variant}`} aria-hidden={live ? true : undefined} data-tier={tier ?? "pending"}>
      {aurora && (
        <div className="aurora">
          <span className="aurora__blob aurora__blob--aqua" />
          <span className="aurora__blob aurora__blob--peach" />
          <span className="aurora__blob aurora__blob--rose" />
          <span className="aurora__blob aurora__blob--ice" />
          <span className="aurora__floor" />
        </div>
      )}
      <MapPoster variant={variant} className={`stage__poster ${ready ? "is-hidden" : ""}`} />
      {live && (
        <div className={`stage__canvas ${ready ? "is-ready" : ""}`}>
          <Scene
            tier={tier}
            lights={lights}
            target={target}
            onFallback={() => setTier("static")}
            onReady={() => requestAnimationFrame(() => setReady(true))}
          />
        </div>
      )}
      <div className="stage__grain" />
      <div className="stage__vignette" />
    </div>
  );
}
