"use client";

import { useEffect, useRef } from "react";
import type * as L from "leaflet";
import "leaflet/dist/leaflet.css";

type Punto = { lat: number; lng: number };

type Props = {
  /** dónde está el pin; si no hay, no se muestra */
  valor: Punto | null;
  onCambio: (p: Punto) => void;
  /** a dónde mirar cuando todavía no hay pin */
  centro: Punto;
  etiqueta: string;
};

const ICONO_HTML =
  '<svg viewBox="0 0 32 44" width="32" height="44" aria-hidden="true"><path d="M16 1C7.7 1 1 7.6 1 15.8 1 27 16 43 16 43s15-16 15-27.2C31 7.6 24.3 1 16 1Z" fill="#C9A46A" stroke="#24161F" stroke-width="2"/><circle cx="16" cy="16" r="5.5" fill="#24161F"/></svg>';

/**
 * Mapa de OpenStreetMap con un pin que se arrastra (o se mueve tocando el mapa).
 * Leaflet se carga recién cuando el mapa existe, así no pesa en el resto de la página.
 */
export function MapaPin({ valor, onCambio, centro, etiqueta }: Props) {
  const caja = useRef<HTMLDivElement>(null);
  const mapa = useRef<L.Map | null>(null);
  const pin = useRef<L.Marker | null>(null);
  const lib = useRef<typeof L | null>(null);
  const alCambiar = useRef(onCambio);
  useEffect(() => {
    alCambiar.current = onCambio;
  }, [onCambio]);

  // crear el mapa una sola vez
  useEffect(() => {
    let vivo = true;
    import("leaflet").then((mod) => {
      if (!vivo || !caja.current || mapa.current) return;
      const Lf = (mod.default ?? mod) as typeof L;
      lib.current = Lf;
      const reducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const m = Lf.map(caja.current, {
        center: [centro.lat, centro.lng],
        zoom: 14,
        zoomAnimation: !reducido,
        fadeAnimation: !reducido,
        markerZoomAnimation: !reducido,
        scrollWheelZoom: false,
      });
      Lf.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(m);
      m.on("click", (e: L.LeafletMouseEvent) => alCambiar.current({ lat: e.latlng.lat, lng: e.latlng.lng }));
      mapa.current = m;
      // si ya había un pin (edición), ponerlo
      sincronizar();
    });
    return () => {
      vivo = false;
      mapa.current?.remove();
      mapa.current = null;
      pin.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const ultimo = useRef<{ valor: Punto | null; centro: Punto }>({ valor, centro });
  ultimo.current = { valor, centro };

  function sincronizar() {
    const m = mapa.current;
    const Lf = lib.current;
    if (!m || !Lf) return;
    const { valor: v, centro: c } = ultimo.current;
    const reducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!v) {
      pin.current?.remove();
      pin.current = null;
      m.setView([c.lat, c.lng], 13, { animate: !reducido });
      return;
    }
    if (!pin.current) {
      pin.current = Lf.marker([v.lat, v.lng], {
        draggable: true,
        autoPan: true,
        title: etiqueta,
        alt: etiqueta,
        keyboard: true,
        icon: Lf.divIcon({ html: ICONO_HTML, className: "pin-local", iconSize: [32, 44], iconAnchor: [16, 43] }),
      }).addTo(m);
      pin.current.on("dragend", () => {
        const p = pin.current?.getLatLng();
        if (p) alCambiar.current({ lat: p.lat, lng: p.lng });
      });
    } else {
      pin.current.setLatLng([v.lat, v.lng]);
    }
    if (!m.getBounds().pad(-0.15).contains([v.lat, v.lng])) {
      m.setView([v.lat, v.lng], Math.max(m.getZoom(), 15), { animate: !reducido });
    }
  }

  useEffect(() => {
    sincronizar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valor?.lat, valor?.lng, centro.lat, centro.lng]);

  return <div ref={caja} className="mapa-pin" role="application" aria-label={`Mapa: ${etiqueta}`} />;
}
