"use client";

import { useCallback, useMemo, useState } from "react";
import { project } from "@/lib/geo/project";
import { CIUDADES, PROVINCIAS, TRATAMIENTOS, ciudadesPara, listaEnProsa } from "@/lib/lab/data";

export type SearchState = "idle" | "locating" | "found";

function haversine(lat1: number, lng1: number, lat2: number, lng2: number) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

export function useLabSearch() {
  const [selected, setSelected] = useState<string[]>(["depilacion-laser", "unas"]);
  const [provincia, setProvincia] = useState<string>("");
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [state, setState] = useState<SearchState>("idle");
  const [geoError, setGeoError] = useState<string | null>(null);

  const toggle = useCallback((slug: string) => {
    setState((s) => (s === "found" ? "idle" : s));
    setSelected((cur) => (cur.includes(slug) ? cur.filter((s) => s !== slug) : [...cur, slug]));
  }, []);

  const nombres = useMemo(
    () => TRATAMIENTOS.filter((t) => selected.includes(t.slug)).map((t) => t.corto),
    [selected],
  );
  const prosa = nombres.length ? `Elegiste ${listaEnProsa(nombres)}.` : "Elegí uno o varios tratamientos.";

  const lights = useMemo(() => {
    const set = new Set<number>();
    for (const s of selected) for (const i of ciudadesPara(s)) set.add(i);
    return [...set].slice(0, 12).map((i) => {
      const c = CIUDADES[i];
      return project(c.lat, c.lng);
    });
  }, [selected]);

  const prov = PROVINCIAS.find((p) => p.slug === provincia) ?? null;
  const origin = coords ?? (prov ? { lat: prov.lat, lng: prov.lng } : null);
  const target = state === "found" && origin ? project(origin.lat, origin.lng) : null;

  const useMyLocation = useCallback(() => {
    if (!("geolocation" in navigator)) {
      setGeoError("Tu navegador no comparte la ubicación. Elegí tu provincia.");
      return;
    }
    setState("locating");
    setGeoError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;
        let best = PROVINCIAS[0];
        let bestD = Infinity;
        for (const p of PROVINCIAS) {
          const d = haversine(lat, lng, p.lat, p.lng);
          if (d < bestD) {
            bestD = d;
            best = p;
          }
        }
        setCoords({ lat, lng });
        setProvincia(best.slug);
        setState("idle");
      },
      () => {
        setGeoError("No pudimos leer tu ubicación. Elegí tu provincia.");
        setState("idle");
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 600000 },
    );
  }, []);

  const search = useCallback(() => {
    if (!selected.length) return;
    if (!provincia && !coords) {
      // en el laboratorio, sin ubicación vamos a Buenos Aires para mostrar el recorrido
      setProvincia("buenos-aires");
    }
    setState("found");
  }, [selected.length, provincia, coords]);

  const reset = useCallback(() => setState("idle"), []);

  const lugar = coords ? "tu ubicación" : prov ? prov.nombre : "";

  return {
    selected,
    toggle,
    nombres,
    prosa,
    lights,
    provincia,
    setProvincia: (v: string) => {
      setCoords(null);
      setProvincia(v);
    },
    useMyLocation,
    geoError,
    state,
    search,
    reset,
    target,
    lugar,
  };
}

export type LabSearch = ReturnType<typeof useLabSearch>;
