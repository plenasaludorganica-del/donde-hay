"use client";

import { useId, useState, useTransition } from "react";
import { localidadesDe, lugarCercano } from "@/app/acciones";
import type { Localidad, Provincia } from "@/lib/tipos";

export type Ubic = {
  localidad: Localidad;
  provincia: Provincia;
  /** solo si la persona compartió su ubicación */
  lat?: number;
  lng?: number;
};

type Props = {
  provincias: Provincia[];
  valor: Ubic | null;
  onCambio: (u: Ubic | null) => void;
};

/** "Usar mi ubicación" o provincia → localidad. */
export function Ubicacion({ provincias, valor, onCambio }: Props) {
  const id = useId();
  const [provinciaId, setProvinciaId] = useState<number | null>(valor?.provincia.id ?? null);
  const [localidades, setLocalidades] = useState<Record<number, Localidad[]>>({});
  const [aviso, setAviso] = useState<string | null>(null);
  const [cargando, startCarga] = useTransition();
  const [ubicando, startUbicar] = useTransition();
  const [pidiendoGps, setPidiendoGps] = useState(false);

  const porGps = valor?.lat != null;
  const lista = provinciaId ? localidades[provinciaId] : undefined;

  function elegirProvincia(pid: number | null) {
    setProvinciaId(pid);
    setAviso(null);
    onCambio(null);
    if (!pid || localidades[pid]) return;
    startCarga(async () => {
      const r = await localidadesDe(pid);
      if (r.ok) setLocalidades((prev) => ({ ...prev, [pid]: r.data }));
      else setAviso(r.error);
    });
  }

  function usarMiUbicacion() {
    setAviso(null);
    if (!("geolocation" in navigator)) {
      setAviso("Tu navegador no comparte la ubicación. Elegí tu provincia y localidad.");
      return;
    }
    setPidiendoGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setPidiendoGps(false);
        const { latitude: lat, longitude: lng } = pos.coords;
        startUbicar(async () => {
          const r = await lugarCercano(lat, lng);
          if (!r.ok) {
            setAviso(r.error);
            return;
          }
          setProvinciaId(r.data.provincia.id);
          onCambio({ localidad: r.data, provincia: r.data.provincia, lat, lng });
        });
      },
      (err) => {
        setPidiendoGps(false);
        setAviso(
          err.code === err.PERMISSION_DENIED
            ? "No nos diste permiso para ver tu ubicación. Elegí tu provincia y localidad."
            : "No pudimos ubicarte. Elegí tu provincia y localidad.",
        );
      },
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 10 * 60 * 1000 },
    );
  }

  const ocupado = pidiendoGps || ubicando;

  return (
    <div className="ubi">
      <button type="button" className="btn btn--linea ubi__gps" onClick={usarMiUbicacion} disabled={ocupado} aria-busy={ocupado}>
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden>
          <path d="M12 2.5c-3.9 0-7 3-7 6.9 0 5 7 12.1 7 12.1s7-7.1 7-12.1c0-3.9-3.1-6.9-7-6.9Zm0 9.4a2.6 2.6 0 1 1 0-5.2 2.6 2.6 0 0 1 0 5.2Z" fill="currentColor" />
        </svg>
        {ocupado ? "Buscando dónde estás…" : "Usar mi ubicación"}
      </button>

      {porGps && valor && (
        <p className="ubi__estado" role="status">
          Cerca de <strong>{valor.localidad.nombre}</strong>, {valor.provincia.nombre}.
        </p>
      )}

      <div className="ubi__selects">
        <label className="campo">
          <span className="campo__label">Provincia</span>
          <select
            id={`${id}-prov`}
            value={provinciaId ?? ""}
            onChange={(e) => elegirProvincia(e.target.value ? Number(e.target.value) : null)}
          >
            <option value="">Elegí tu provincia</option>
            {provincias.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nombre}
              </option>
            ))}
          </select>
        </label>
        <label className="campo">
          <span className="campo__label">Localidad o barrio</span>
          <select
            id={`${id}-loc`}
            value={valor && valor.provincia.id === provinciaId ? valor.localidad.id : ""}
            disabled={!provinciaId || (cargando && !lista)}
            aria-busy={cargando}
            onChange={(e) => {
              const lid = Number(e.target.value);
              const loc = lista?.find((l) => l.id === lid);
              const prov = provincias.find((p) => p.id === provinciaId);
              onCambio(loc && prov ? { localidad: loc, provincia: prov } : null);
            }}
          >
            <option value="">{cargando && !lista ? "Cargando…" : "Elegí tu localidad"}</option>
            {/* si vino por GPS y la lista todavía no se cargó, mostramos la localidad igual */}
            {porGps && valor && !lista && <option value={valor.localidad.id}>{valor.localidad.nombre}</option>}
            {lista?.map((l) => (
              <option key={l.id} value={l.id}>
                {l.nombre}
              </option>
            ))}
          </select>
        </label>
      </div>

      {aviso && (
        <p className="aviso" role="alert">
          {aviso}
        </p>
      )}
    </div>
  );
}
