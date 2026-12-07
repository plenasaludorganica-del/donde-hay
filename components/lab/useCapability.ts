"use client";

import { useEffect, useState } from "react";

export type Tier = "full" | "lite" | "static";

type NavigatorExtras = Navigator & {
  deviceMemory?: number;
  connection?: { saveData?: boolean; effectiveType?: string };
};

function detect(): Tier {
  const params = new URLSearchParams(window.location.search);
  const forced = params.get("tier");
  if (forced === "full" || forced === "lite" || forced === "static") return forced;

  // "reducir movimiento" no apaga el 3D: la escena lo respeta moviéndose menos y más despacio
  const nav = navigator as NavigatorExtras;
  if (nav.connection?.saveData) return "static";
  if (nav.connection?.effectiveType && /(^|-)2g$/.test(nav.connection.effectiveType)) return "static";

  const canvas = document.createElement("canvas");
  const gl = (canvas.getContext("webgl2") || canvas.getContext("webgl")) as WebGLRenderingContext | null;
  if (!gl) return "static";
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const renderer = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
  gl.getExtension("WEBGL_lose_context")?.loseContext();
  if (/swiftshader|llvmpipe|software|basic render/i.test(renderer)) return "static";

  const mem = nav.deviceMemory ?? 4;
  const cores = nav.hardwareConcurrency ?? 4;
  if (mem <= 2 || cores <= 2) return "static";
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  if (coarse || mem <= 4 || cores <= 4) return "lite";
  return "full";
}

/** Decide si el equipo puede con el 3D completo, una versión liviana o solo la imagen fija. */
export function useCapability() {
  const [tier, setTier] = useState<Tier | null>(null);
  useEffect(() => {
    // se decide después del primer pintado para no bloquear el LCP
    const id = requestAnimationFrame(() => setTier(detect()));
    return () => cancelAnimationFrame(id);
  }, []);
  return [tier, setTier] as const;
}
