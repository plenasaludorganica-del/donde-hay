"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { localidadesDe } from "@/app/acciones";
import { CLAVE_MIN, DIAS, MAIL, validarCentro, type Campo, type DatosCentro, type Dia } from "@/lib/centro-datos";
import { MAX_FOTOS, urlFoto } from "@/lib/fotos";
import { MAIL_CONTACTO } from "@/lib/sitio";
import { normalizar } from "@/lib/texto";
import type { Localidad, Provincia, Rubro } from "@/lib/tipos";
import { comprimirFoto, crearRepartidor, subirFoto } from "./fotos-navegador";
import { MapaPin } from "./MapaPin";
import "./form-centro.css";

export type RespuestaEnvio = { ok: true; mensaje?: string } | { ok: false; error: string; campo?: Campo };

/** Lo que se manda además de los datos del centro. En el alta: consentimiento, trampa y la cuenta. */
export type ExtraEnvio = { consentimiento: boolean; web: string; email?: string; clave?: string };

type Props = {
  /** alta: /sumate · admin: el panel de la admin · duena: Mi local */
  modo: "alta" | "admin" | "duena";
  catalogo: Rubro[];
  provincias: Provincia[];
  inicial?: DatosCentro;
  localidadesIniciales?: Localidad[];
  enviar: (datos: DatosCentro, extra: ExtraEnvio) => Promise<RespuestaEnvio>;
};

type Foto = { clave: string; ruta?: string; blob?: Blob; ext?: "webp" | "jpg"; vista: string };

const VACIO: DatosCentro = {
  nombre: "",
  profesional: "",
  area: "",
  numero: "",
  instagram: "",
  provinciaId: null,
  localidadId: null,
  direccion: "",
  lat: null,
  lng: null,
  tratamientos: [],
  horarios: {},
  fotos: [],
  descripcion: "",
};

// centro del país, para cuando todavía no eligieron localidad
const ARGENTINA = { lat: -34.6, lng: -64.2 };

export function FormCentro({ modo, catalogo, provincias, inicial, localidadesIniciales, enviar }: Props) {
  const id = useId();
  const campoId = (c: Campo) => `${id}-${c}`;
  const [d, setD] = useState<DatosCentro>(inicial ?? VACIO);
  const [localidades, setLocalidades] = useState<Record<number, Localidad[]>>(
    inicial?.provinciaId && localidadesIniciales ? { [inicial.provinciaId]: localidadesIniciales } : {},
  );
  const [fotos, setFotos] = useState<Foto[]>(() =>
    (inicial?.fotos ?? []).map((ruta) => ({ clave: ruta, ruta, vista: urlFoto(ruta) })),
  );
  const [consentimiento, setConsentimiento] = useState(false);
  const [web, setWeb] = useState(""); // trampa para robots: las personas no la ven
  const [email, setEmail] = useState("");
  const [clave, setClave] = useState("");
  const [verClave, setVerClave] = useState(false);
  const [error, setError] = useState<{ texto: string; campo?: Campo } | null>(null);
  const [aviso, setAviso] = useState<{ texto: string; tipo: "info" | "error" } | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [listo, setListo] = useState<string | null>(null);
  const [cargandoLoc, setCargandoLoc] = useState(false);
  const [ubicando, setUbicando] = useState(false);
  const [preparando, setPreparando] = useState(false);
  const [filtro, setFiltro] = useState("");
  const repartidor = useRef<ReturnType<typeof crearRepartidor> | null>(null);
  const titulo = useRef<HTMLHeadingElement>(null);

  const poner = <K extends keyof DatosCentro>(k: K, v: DatosCentro[K]) => {
    setD((prev) => ({ ...prev, [k]: v }));
    if (error?.campo === k) setError(null);
  };

  const lista = d.provinciaId ? localidades[d.provinciaId] : undefined;
  const localidad = lista?.find((l) => l.id === d.localidadId);
  const provincia = provincias.find((p) => p.id === d.provinciaId);
  const centroMapa =
    localidad?.lat != null && localidad.lng != null
      ? { lat: localidad.lat, lng: localidad.lng }
      : provincia?.lat != null && provincia.lng != null
        ? { lat: provincia.lat, lng: provincia.lng }
        : ARGENTINA;
  const pin = d.lat != null && d.lng != null ? { lat: d.lat, lng: d.lng } : null;

  // liberar las vistas previas de las fotos nuevas
  const vistas = useRef(new Set<string>());
  useEffect(() => {
    const set = vistas.current;
    return () => set.forEach((u) => URL.revokeObjectURL(u));
  }, []);

  function elegirProvincia(valor: string) {
    const pid = Number(valor) || null;
    setD((prev) => ({ ...prev, provinciaId: pid, localidadId: null, lat: null, lng: null }));
    setError(null);
    if (!pid || localidades[pid]) return;
    setCargandoLoc(true);
    localidadesDe(pid)
      .then((r) => {
        if (r.ok) setLocalidades((prev) => ({ ...prev, [pid]: r.data }));
        else setAviso({ texto: r.error, tipo: "error" });
      })
      .finally(() => setCargandoLoc(false));
  }

  function elegirLocalidad(valor: string) {
    const lid = Number(valor) || null;
    const l = lista?.find((x) => x.id === lid);
    // el pin arranca en el centro de la localidad; después lo acomodan
    setD((prev) => ({ ...prev, localidadId: lid, lat: l?.lat ?? null, lng: l?.lng ?? null }));
    setError(null);
    if (l) setAviso({ texto: `Pusimos el pin en el centro de ${l.nombre}. Movelo hasta la puerta del local.`, tipo: "info" });
  }

  async function ubicarDireccion() {
    if (!localidad || !provincia) {
      setAviso({ texto: "Primero elegí la provincia y la localidad.", tipo: "error" });
      return;
    }
    if (d.direccion.trim().length < 3) {
      setAviso({ texto: "Escribí la dirección (calle y número) y probá de nuevo.", tipo: "error" });
      return;
    }
    setUbicando(true);
    setAviso(null);
    try {
      const q = `${d.direccion}, ${localidad.nombre}, ${provincia.nombre}, Argentina`;
      const r = await fetch(
        `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=ar&accept-language=es&q=${encodeURIComponent(q)}`,
      );
      const res = (await r.json()) as Array<{ lat: string; lon: string }>;
      if (!res[0]) {
        setAviso({ texto: "No encontramos esa dirección en el mapa. Mové el pin a mano hasta el local.", tipo: "error" });
        return;
      }
      setD((prev) => ({ ...prev, lat: Number(res[0].lat), lng: Number(res[0].lon) }));
      setAviso({ texto: "Listo, la encontramos. Revisá que el pin esté justo en el local.", tipo: "info" });
    } catch {
      setAviso({ texto: "No pudimos buscar la dirección. Mové el pin a mano hasta el local.", tipo: "error" });
    } finally {
      setUbicando(false);
    }
  }

  function usarUbicacion() {
    if (!("geolocation" in navigator)) {
      setAviso({ texto: "Tu navegador no comparte la ubicación. Mové el pin a mano.", tipo: "error" });
      return;
    }
    setUbicando(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUbicando(false);
        setD((prev) => ({ ...prev, lat: pos.coords.latitude, lng: pos.coords.longitude }));
        setAviso({ texto: "Pusimos el pin donde estás. Revisá que sea el local.", tipo: "info" });
      },
      () => {
        setUbicando(false);
        setAviso({ texto: "No pudimos ver tu ubicación. Mové el pin a mano hasta el local.", tipo: "error" });
      },
      { enableHighAccuracy: true, timeout: 15000 },
    );
  }

  /* ---------- tratamientos ---------- */
  const elegidos = useMemo(() => new Set(d.tratamientos), [d.tratamientos]);
  const nombres = useMemo(() => {
    const m = new Map<string, string>();
    catalogo.forEach((r) => r.categorias.forEach((c) => c.opciones.forEach((o) => m.set(o.slug, o.nombre))));
    return m;
  }, [catalogo]);
  const q = normalizar(filtro);
  const visibles = useMemo(
    () =>
      catalogo
        .map((r) => ({
          ...r,
          categorias: r.categorias
            .map((c) => ({
              ...c,
              opciones: q
                ? c.opciones.filter((o) => normalizar(`${o.nombre} ${o.palabras} ${c.nombre}`).includes(q))
                : c.opciones,
            }))
            .filter((c) => c.opciones.length > 0),
        }))
        .filter((r) => r.categorias.length > 0),
    [catalogo, q],
  );

  function alternar(slug: string) {
    poner("tratamientos", elegidos.has(slug) ? d.tratamientos.filter((t) => t !== slug) : [...d.tratamientos, slug]);
  }

  /* ---------- horarios ---------- */
  function ponerHorario(dia: Dia, valor: string) {
    poner("horarios", { ...d.horarios, [dia]: valor });
  }
  function repetirLunes() {
    const l = d.horarios.lunes ?? "";
    poner("horarios", { ...d.horarios, martes: l, miercoles: l, jueves: l, viernes: l });
  }

  /* ---------- fotos ---------- */
  async function sumarFotos(archivos: FileList | null) {
    if (!archivos?.length) return;
    const lugar = MAX_FOTOS - fotos.length;
    const tomar = Array.from(archivos).slice(0, Math.max(0, lugar));
    if (archivos.length > lugar) setAviso({ texto: `Podés subir hasta ${MAX_FOTOS} fotos.`, tipo: "error" });
    setPreparando(true);
    const nuevas: Foto[] = [];
    for (const a of tomar) {
      try {
        const { blob, ext } = await comprimirFoto(a);
        const vista = URL.createObjectURL(blob);
        vistas.current.add(vista);
        nuevas.push({ clave: `${Date.now()}-${Math.random()}`, blob, ext, vista });
      } catch (e) {
        setAviso({ texto: e instanceof Error ? e.message : "No pudimos abrir una de las fotos.", tipo: "error" });
      }
    }
    setFotos((prev) => [...prev, ...nuevas].slice(0, MAX_FOTOS));
    setPreparando(false);
    if (error?.campo === "fotos") setError(null);
  }

  function sacarFoto(clave: string) {
    setFotos((prev) => prev.filter((f) => f.clave !== clave));
  }
  function principal(clave: string) {
    setFotos((prev) => {
      const f = prev.find((x) => x.clave === clave);
      return f ? [f, ...prev.filter((x) => x.clave !== clave)] : prev;
    });
  }

  /* ---------- enviar ---------- */
  function marcarError(texto: string, campo?: Campo) {
    setError({ texto, campo });
    const destino: Partial<Record<Campo, string>> = { lat: "direccion", numero: "area", horarios: "horarios" };
    const el = campo && document.getElementById(campoId((destino[campo] as Campo) ?? campo));
    if (el) {
      el.focus({ preventScroll: true });
      el.scrollIntoView({ block: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    }
  }

  async function alEnviar(e: React.FormEvent) {
    e.preventDefault();
    if (enviando || preparando) return;
    setError(null);
    const previa = validarCentro({ ...d, fotos: [] });
    if (!previa.ok) return marcarError(previa.error, previa.campo);
    if (modo === "alta" && !MAIL.test(email.trim())) {
      return marcarError("Dejanos tu mail: con ese mail entrás después a Mi local.", "email");
    }
    if (modo === "alta" && clave.length < CLAVE_MIN) {
      return marcarError(`Creá una contraseña de al menos ${CLAVE_MIN} letras o números.`, "clave");
    }
    if (modo === "alta" && !consentimiento) {
      return marcarError("Para publicar el centro necesitamos que aceptes que mostremos estos datos.", "consentimiento");
    }

    setEnviando(true);
    try {
      repartidor.current ??= crearRepartidor();
      const subidas: Foto[] = [];
      for (const f of fotos) {
        if (f.ruta || !f.blob || !f.ext) {
          subidas.push(f);
          continue;
        }
        const ruta = repartidor.current(f.ext);
        await subirFoto(ruta, f.blob);
        subidas.push({ ...f, ruta });
      }
      setFotos(subidas);
      const r = await enviar(
        { ...d, fotos: subidas.map((f) => f.ruta!) },
        modo === "alta" ? { consentimiento, web, email: email.trim(), clave } : { consentimiento, web },
      );
      if (!r.ok) return marcarError(r.error, r.campo);
      if (modo === "alta") {
        setListo(r.mensaje ?? "");
        requestAnimationFrame(() => titulo.current?.focus());
      } else {
        setAviso({ texto: r.mensaje ?? "Guardado.", tipo: "info" });
      }
    } catch (err) {
      marcarError(err instanceof Error ? err.message : "No pudimos enviar el formulario. Probá de nuevo.");
    } finally {
      setEnviando(false);
    }
  }

  if (listo !== null) {
    return (
      <div className="formc-listo">
        <h2 ref={titulo} tabIndex={-1} className="formc-listo__titulo">
          ¡Listo! Recibimos {d.nombre}.
        </h2>
        <p>
          Lo revisamos y, cuando esté aprobado, aparece en Dónde Hay para que te encuentren cerca. Si hace falta algo,
          te escribimos al WhatsApp que dejaste.
        </p>
        {listo && <p className="formc-listo__cuenta">{listo}</p>}
      </div>
    );
  }

  const inv = (c: Campo) => (error?.campo === c ? { "aria-invalid": true as const, "aria-describedby": `${id}-error` } : {});

  return (
    <form className="formc" onSubmit={alEnviar} noValidate>
      {/* -------------------------------------------------- datos */}
      <fieldset className="formc__grupo">
        <legend className="formc__titulo">El centro</legend>
        <div className="formc__fila">
          <div className="formc__campo">
            <label htmlFor={campoId("nombre")}>Nombre del centro, salón o local</label>
            <input
              id={campoId("nombre")}
              value={d.nombre}
              onChange={(e) => poner("nombre", e.target.value)}
              maxLength={120}
              autoComplete="organization"
              required
              {...inv("nombre")}
            />
          </div>
          <div className="formc__campo">
            <label htmlFor={campoId("profesional")}>
              Profesional a cargo <em>(opcional)</em>
            </label>
            <input
              id={campoId("profesional")}
              value={d.profesional}
              onChange={(e) => poner("profesional", e.target.value)}
              maxLength={120}
              autoComplete="name"
              {...inv("profesional")}
            />
          </div>
        </div>

        <div className="formc__fila">
          <div className="formc__campo" role="group" aria-labelledby={`${id}-wa`}>
            <span id={`${id}-wa`}>WhatsApp del centro</span>
            <div className="formc__tel">
              <span className="formc__prefijo" aria-hidden>
                +54 9
              </span>
              <input
                id={campoId("area")}
                aria-label="Código de área, sin el 0"
                placeholder="351"
                inputMode="numeric"
                autoComplete="tel-area-code"
                value={d.area}
                onChange={(e) => poner("area", e.target.value)}
                maxLength={6}
                className="formc__area"
                {...inv("area")}
              />
              <input
                id={campoId("numero")}
                aria-label="Número, sin el 15"
                placeholder="5551234"
                inputMode="numeric"
                autoComplete="tel-local"
                value={d.numero}
                onChange={(e) => poner("numero", e.target.value)}
                maxLength={14}
                {...inv("area")}
              />
            </div>
            <small>Código de área sin el 0 y número sin el 15. Es el número al que te van a escribir para pedir turno.</small>
          </div>
          <div className="formc__campo">
            <label htmlFor={campoId("instagram")}>
              Instagram <em>(opcional)</em>
            </label>
            <input
              id={campoId("instagram")}
              value={d.instagram}
              onChange={(e) => poner("instagram", e.target.value)}
              placeholder="@tucentro"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              maxLength={80}
              {...inv("instagram")}
            />
          </div>
        </div>
      </fieldset>

      {/* -------------------------------------------------- ubicación */}
      <fieldset className="formc__grupo">
        <legend className="formc__titulo">Dónde está</legend>
        <div className="formc__fila">
          <div className="formc__campo">
            <label htmlFor={campoId("provinciaId")}>Provincia</label>
            <select
              id={campoId("provinciaId")}
              value={d.provinciaId ?? ""}
              onChange={(e) => elegirProvincia(e.target.value)}
              {...inv("provinciaId")}
            >
              <option value="">Elegí</option>
              {provincias.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nombre}
                </option>
              ))}
            </select>
          </div>
          <div className="formc__campo">
            <label htmlFor={campoId("localidadId")}>Localidad</label>
            <select
              id={campoId("localidadId")}
              value={d.localidadId ?? ""}
              onChange={(e) => elegirLocalidad(e.target.value)}
              disabled={!lista}
              aria-busy={cargandoLoc}
              {...inv("localidadId")}
            >
              <option value="">{cargandoLoc ? "Cargando…" : d.provinciaId ? "Elegí" : "Primero la provincia"}</option>
              {lista?.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.nombre}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="formc__campo">
          <label htmlFor={campoId("direccion")}>Dirección</label>
          <input
            id={campoId("direccion")}
            value={d.direccion}
            onChange={(e) => poner("direccion", e.target.value)}
            placeholder="Calle, número y, si hace falta, piso o local"
            autoComplete="street-address"
            maxLength={200}
            {...inv("direccion")}
            {...(error?.campo === "lat" ? { "aria-invalid": true, "aria-describedby": `${id}-error` } : {})}
          />
        </div>

        <div className="formc__mapa">
          <div className="formc__mapa-botones">
            <button type="button" className="formc__boton" onClick={ubicarDireccion} disabled={ubicando}>
              Buscar la dirección en el mapa
            </button>
            <button type="button" className="formc__boton formc__boton--suave" onClick={usarUbicacion} disabled={ubicando}>
              Estoy en el local: usar mi ubicación
            </button>
          </div>
          <MapaPin
            valor={pin}
            centro={centroMapa}
            etiqueta={d.nombre ? `Ubicación de ${d.nombre}` : "Ubicación del local"}
            onCambio={(p) => {
              setD((prev) => ({ ...prev, lat: p.lat, lng: p.lng }));
              if (error?.campo === "lat") setError(null);
            }}
          />
          <p className="formc__ayuda">
            {pin
              ? "Arrastrá el pin o tocá el mapa para dejarlo justo en la puerta del local."
              : "Elegí la localidad y después acomodá el pin en el mapa."}
          </p>
          <p className={`formc__aviso${aviso?.tipo === "error" ? " formc__aviso--error" : ""}`} role="status" aria-live="polite">
            {aviso?.texto}
          </p>
        </div>
      </fieldset>

      {/* -------------------------------------------------- tratamientos */}
      <fieldset className="formc__grupo">
        <legend className="formc__titulo">Qué hacés o qué vendés</legend>
        <p className="formc__ayuda">Marcá todo lo que hacen en el centro o tienen a la venta. Así te encuentran cuando lo buscan.</p>
        <div className="formc__campo">
          <label htmlFor={campoId("tratamientos")}>Buscar en la lista</label>
          <input
            id={campoId("tratamientos")}
            type="search"
            value={filtro}
            onChange={(e) => setFiltro(e.target.value)}
            placeholder="Por ejemplo: uñas, depilación, keratina"
            {...inv("tratamientos")}
          />
        </div>

        {d.tratamientos.length > 0 && (
          <div className="formc__elegidos">
            <span className="formc__elegidos-titulo">Elegiste:</span>
            <ul>
              {d.tratamientos.map((t) => (
                <li key={t}>
                  <button type="button" onClick={() => alternar(t)} aria-label={`Sacar ${nombres.get(t) ?? t}`}>
                    {nombres.get(t) ?? t} <span aria-hidden>×</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="formc__catalogo">
          {visibles.map((r) => (
            <div key={r.slug} className="formc__rubro">
              <h3 className="formc__rubro-nombre">{r.nombre}</h3>
              {r.categorias.map((c) => {
                const marcadas = c.opciones.filter((o) => elegidos.has(o.slug)).length;
                return (
                  <details key={c.slug} className="formc__cat" open={Boolean(q)}>
                    <summary>
                      {c.nombre}
                      {marcadas > 0 && <span className="formc__marca">{marcadas} elegido{marcadas > 1 ? "s" : ""}</span>}
                    </summary>
                    <ul className="formc__opciones">
                      {c.opciones.map((o) => (
                        <li key={o.slug}>
                          <label className="formc__check">
                            <input type="checkbox" checked={elegidos.has(o.slug)} onChange={() => alternar(o.slug)} />
                            <span>{o.nombre}</span>
                          </label>
                        </li>
                      ))}
                    </ul>
                  </details>
                );
              })}
            </div>
          ))}
          {visibles.length === 0 && <p className="formc__ayuda">No encontramos nada con esa palabra. Probá con otra.</p>}
        </div>
      </fieldset>

      {/* -------------------------------------------------- horarios */}
      <fieldset className="formc__grupo">
        <legend className="formc__titulo">
          Horarios <em>(opcional)</em>
        </legend>
        <div className="formc__horarios">
          {DIAS.map(([dia, nombre], i) => (
            <div key={dia} className="formc__horario">
              <label htmlFor={i === 0 ? campoId("horarios") : `${id}-h-${dia}`}>{nombre}</label>
              <input
                id={i === 0 ? campoId("horarios") : `${id}-h-${dia}`}
                value={d.horarios[dia] ?? ""}
                onChange={(e) => ponerHorario(dia, e.target.value)}
                placeholder={dia === "domingo" ? "Cerrado" : "9 a 19"}
                maxLength={60}
              />
            </div>
          ))}
        </div>
        <button type="button" className="formc__boton formc__boton--suave" onClick={repetirLunes} disabled={!d.horarios.lunes}>
          Repetir el horario del lunes hasta el viernes
        </button>
      </fieldset>

      {/* -------------------------------------------------- fotos y descripción */}
      <fieldset className="formc__grupo">
        <legend className="formc__titulo">
          Fotos y descripción <em>(opcional)</em>
        </legend>
        <p className="formc__ayuda">
          Hasta {MAX_FOTOS} fotos del local o de tus trabajos. La primera es la que se ve en los resultados.
        </p>
        {fotos.length > 0 && (
          <ul className="formc__fotos">
            {fotos.map((f, i) => (
              <li key={f.clave} className="formc__foto">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={f.vista} alt={`Foto ${i + 1}`} />
                <div className="formc__foto-acciones">
                  {i > 0 ? (
                    <button type="button" onClick={() => principal(f.clave)}>
                      Poner primera
                    </button>
                  ) : (
                    <span className="formc__foto-principal">Principal</span>
                  )}
                  <button type="button" onClick={() => sacarFoto(f.clave)} aria-label={`Sacar la foto ${i + 1}`}>
                    Sacar
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
        {fotos.length < MAX_FOTOS && (
          <label className="formc__subir" htmlFor={campoId("fotos")}>
            <input
              id={campoId("fotos")}
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => {
                sumarFotos(e.target.files);
                e.target.value = "";
              }}
              {...inv("fotos")}
            />
            <span>{preparando ? "Preparando las fotos…" : fotos.length ? "Sumar otra foto" : "Elegir fotos"}</span>
          </label>
        )}

        <div className="formc__campo">
          <label htmlFor={campoId("descripcion")}>Contá cómo es el centro</label>
          <textarea
            id={campoId("descripcion")}
            value={d.descripcion}
            onChange={(e) => poner("descripcion", e.target.value)}
            rows={5}
            maxLength={1200}
            placeholder="Qué te diferencia, con qué marcas trabajás, si atendés con turno, si hay estacionamiento…"
            {...inv("descripcion")}
          />
          <small>{d.descripcion.length} de 1200</small>
        </div>
      </fieldset>

      {/* -------------------------------------------------- cuenta (solo en el alta) */}
      {modo === "alta" && (
        <fieldset className="formc__grupo">
          <legend className="formc__titulo">Tu cuenta para Mi local</legend>
          <p className="formc__ayuda">
            Con tu mail y esta contraseña entrás a Mi local para cambiar los datos, las fotos y los horarios cuando quieras.
          </p>
          <div className="formc__fila">
            <div className="formc__campo">
              <label htmlFor={campoId("email")}>Tu mail</label>
              <input
                id={campoId("email")}
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error?.campo === "email") setError(null);
                }}
                autoComplete="email"
                autoCapitalize="none"
                spellCheck={false}
                maxLength={254}
                {...inv("email")}
              />
            </div>
            <div className="formc__campo">
              <label htmlFor={campoId("clave")}>Creá una contraseña</label>
              <div className="formc__clave">
                <input
                  id={campoId("clave")}
                  type={verClave ? "text" : "password"}
                  value={clave}
                  onChange={(e) => {
                    setClave(e.target.value);
                    if (error?.campo === "clave") setError(null);
                  }}
                  autoComplete="new-password"
                  aria-describedby={`${id}-clave-ayuda`}
                  {...inv("clave")}
                />
                <button type="button" className="formc__ver" onClick={() => setVerClave((v) => !v)} aria-pressed={verClave}>
                  {verClave ? "Ocultar" : "Ver"}
                </button>
              </div>
              <small id={`${id}-clave-ayuda`}>Al menos {CLAVE_MIN} letras o números.</small>
            </div>
          </div>
        </fieldset>
      )}

      {/* -------------------------------------------------- envío */}
      <div className="formc__final">
        {modo === "alta" && (
          <>
            {/* para robots: si la completan, el envío se ignora */}
            <div className="formc__trampa" aria-hidden>
              <label>
                Sitio web
                <input tabIndex={-1} autoComplete="off" value={web} onChange={(e) => setWeb(e.target.value)} />
              </label>
            </div>
            <label className="formc__check formc__consentimiento" htmlFor={campoId("consentimiento")}>
              <input
                id={campoId("consentimiento")}
                type="checkbox"
                checked={consentimiento}
                onChange={(e) => {
                  setConsentimiento(e.target.checked);
                  if (error?.campo === "consentimiento") setError(null);
                }}
                {...inv("consentimiento")}
              />
              <span>
                Soy responsable del centro y acepto que Dónde Hay publique estos datos (nombre, profesional, WhatsApp,
                Instagram, dirección, horarios, fotos y descripción) para que la gente lo encuentre. Puedo pedir que los
                corrijan o los saquen cuando quiera (desde Mi local o escribiendo a {MAIL_CONTACTO}), como indica la Ley
                25.326 de Protección de Datos Personales.
              </span>
            </label>
          </>
        )}

        <p id={`${id}-error`} className="formc__error" role="alert">
          {error?.texto}
        </p>

        <button type="submit" className="btn btn--oro formc__enviar" disabled={enviando || preparando} aria-busy={enviando}>
          {enviando ? (modo === "alta" ? "Enviando…" : "Guardando…") : modo === "alta" ? "Sumar mi centro" : "Guardar cambios"}
        </button>
        {modo === "alta" && <p className="formc__ayuda">Es gratis. Revisamos cada centro antes de publicarlo.</p>}
      </div>
    </form>
  );
}
