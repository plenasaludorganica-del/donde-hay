"use server";

import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import type { RespuestaEnvio } from "@/components/centro/FormCentro";
import { MAIL, slugDe, validarCentro, type DatosCentro } from "@/lib/centro-datos";
import { BUCKET_FOTOS, RUTA_FOTO } from "@/lib/fotos";
import { exigirAdmin, supabaseSesion } from "@/lib/supabase/sesion";

// Todas las acciones del panel verifican que sea la admin; la base lo vuelve a controlar (RLS).

const UUID = /^[0-9a-f-]{36}$/;
const ESTADOS = ["pendiente", "aprobado", "rechazado"] as const;
type Estado = (typeof ESTADOS)[number];

/* ------------------------------------------------------------------ sesión */

export async function ingresar(_prev: string | null, form: FormData): Promise<string | null> {
  const email = String(form.get("email") ?? "").trim();
  const clave = String(form.get("clave") ?? "");
  if (!email || !clave) return "Completá el mail y la contraseña.";

  const db = await supabaseSesion();
  const { data, error } = await db.auth.signInWithPassword({ email, password: clave });
  if (error || !data.user) return "El mail o la contraseña no coinciden.";

  const { data: fila } = await db.from("admins").select("user_id").eq("user_id", data.user.id).maybeSingle();
  if (!fila) {
    await db.auth.signOut();
    return "Esta cuenta no tiene permiso para entrar al panel.";
  }
  redirect("/admin");
}

export async function salir() {
  const db = await supabaseSesion();
  await db.auth.signOut();
  redirect("/admin/ingresar");
}

/* ------------------------------------------------------------------ centros */

export async function cambiarEstado(id: string, estado: Estado) {
  if (!UUID.test(id) || !ESTADOS.includes(estado)) return;
  const { db } = await exigirAdmin();
  const { error } = await db.from("centros").update({ estado }).eq("id", id);
  if (error) throw new Error("No se pudo cambiar el estado.");
  updateTag("centros");
}

export async function alternarMarca(id: string, campo: "destacado" | "verificado", valor: boolean) {
  if (!UUID.test(id) || (campo !== "destacado" && campo !== "verificado")) return;
  const { db } = await exigirAdmin();
  const { error } = await db
    .from("centros")
    .update(campo === "destacado" ? { destacado: valor } : { verificado: valor })
    .eq("id", id);
  if (error) throw new Error("No se pudo guardar.");
  updateTag("centros");
}

/** Misma forma que el alta (datos, extra); en el panel no hay consentimiento ni trampa. */
export async function guardarCentro(id: string, input: DatosCentro): Promise<RespuestaEnvio> {
  if (!UUID.test(id)) return { ok: false, error: "Centro inválido." };
  const { db } = await exigirAdmin();
  const v = validarCentro(input);
  if (!v.ok) return v;
  const c = v.datos;

  const [{ data: antes }, { data: loc }, { data: trats }] = await Promise.all([
    db.from("centros").select("fotos").eq("id", id).maybeSingle(),
    db.from("localidades").select("id").eq("id", c.localidadId).eq("provincia_id", input.provinciaId as number).maybeSingle(),
    db.from("tratamientos").select("id, slug").in("slug", c.tratamientos),
  ]);
  if (!antes) return { ok: false, error: "No encontramos el centro." };
  if (!loc) return { ok: false, error: "Elegí la provincia y la localidad.", campo: "localidadId" };
  if (!trats || trats.length !== c.tratamientos.length) {
    return { ok: false, error: "Revisá la lista de tratamientos.", campo: "tratamientos" };
  }

  const { error } = await db
    .from("centros")
    .update({
      nombre: c.nombre,
      profesional: c.profesional,
      whatsapp: c.whatsapp,
      instagram: c.instagram,
      direccion: c.direccion,
      localidad_id: c.localidadId,
      lat: c.lat,
      lng: c.lng,
      horarios: c.horarios,
      fotos: c.fotos,
      descripcion: c.descripcion,
    })
    .eq("id", id);
  if (error) return { ok: false, error: "No se pudo guardar. Revisá los datos." };

  // tratamientos: sacar los que ya no están y sumar los nuevos
  const ids = trats.map((t) => t.id);
  const quitar = await db
    .from("centro_tratamientos")
    .delete()
    .eq("centro_id", id)
    .not("tratamiento_id", "in", `(${ids.join(",")})`);
  const sumar = await db
    .from("centro_tratamientos")
    .upsert(
      ids.map((tratamiento_id) => ({ centro_id: id, tratamiento_id })),
      { onConflict: "centro_id,tratamiento_id", ignoreDuplicates: true },
    );
  if (quitar.error || sumar.error) return { ok: false, error: "Se guardaron los datos pero no los tratamientos. Probá de nuevo." };

  // fotos que sacó: se borran de Storage
  const sacadas = (antes.fotos ?? []).filter((f) => !c.fotos.includes(f) && !/^https?:/.test(f));
  if (sacadas.length) await db.storage.from(BUCKET_FOTOS).remove(sacadas);

  updateTag("centros");
  return { ok: true, mensaje: "Guardado." };
}

export async function borrarCentro(id: string) {
  if (!UUID.test(id)) return;
  const { db } = await exigirAdmin();
  const { data } = await db.from("centros").select("fotos, estado").eq("id", id).maybeSingle();
  if (!data) redirect("/admin");
  const { error } = await db.from("centros").delete().eq("id", id);
  if (error) throw new Error("No se pudo borrar el centro.");
  const fotos = (data.fotos ?? []).filter((f) => !/^https?:/.test(f));
  if (fotos.length) await db.storage.from(BUCKET_FOTOS).remove(fotos);
  updateTag("centros");
  redirect(`/admin?estado=${data.estado}`);
}

/* ------------------------------------------------------------------ tratamientos */

function slugTratamiento(nombre: string) {
  return slugDe(nombre, "x").replace(/-x$/, "");
}

export async function crearTratamiento(_prev: string | null, form: FormData): Promise<string | null> {
  const nombre = String(form.get("nombre") ?? "").replace(/\s+/g, " ").trim();
  const palabras = String(form.get("palabras") ?? "").replace(/\s+/g, " ").trim().slice(0, 400);
  const categoriaId = Number(form.get("categoria"));
  if (nombre.length < 2 || nombre.length > 80) return "Escribí el nombre (de 2 a 80 letras).";
  if (!Number.isInteger(categoriaId) || categoriaId <= 0) return "Elegí la categoría.";

  const { db } = await exigirAdmin();
  const slug = slugTratamiento(nombre);
  const [{ data: existe }, { data: ultimo }] = await Promise.all([
    db.from("tratamientos").select("id").eq("slug", slug).maybeSingle(),
    db.from("tratamientos").select("orden").eq("categoria_id", categoriaId).order("orden", { ascending: false }).limit(1).maybeSingle(),
  ]);
  if (existe) return `Ya hay uno que se llama así (${slug}).`;
  const { data: cat } = await db.from("categorias").select("id").eq("slug", slug).maybeSingle();
  if (cat) return "Ese nombre ya lo usa una categoría.";

  const { error } = await db
    .from("tratamientos")
    .insert({ nombre, slug, palabras, categoria_id: categoriaId, orden: (ultimo?.orden ?? 0) + 1, activo: true });
  if (error) return "No se pudo crear. Probá de nuevo.";
  updateTag("catalogo");
  updateTag("centros");
  return null;
}

export async function editarTratamiento(_prev: string | null, form: FormData): Promise<string | null> {
  const id = Number(form.get("id"));
  const nombre = String(form.get("nombre") ?? "").replace(/\s+/g, " ").trim();
  const palabras = String(form.get("palabras") ?? "").replace(/\s+/g, " ").trim().slice(0, 400);
  if (!Number.isInteger(id)) return "Tratamiento inválido.";
  if (nombre.length < 2 || nombre.length > 80) return "Escribí el nombre (de 2 a 80 letras).";
  const { db } = await exigirAdmin();
  const { error } = await db.from("tratamientos").update({ nombre, palabras }).eq("id", id);
  if (error) return "No se pudo guardar.";
  updateTag("catalogo");
  updateTag("centros");
  return "Guardado.";
}

export async function alternarTratamiento(id: number, activo: boolean) {
  if (!Number.isInteger(id)) return;
  const { db } = await exigirAdmin();
  const { error } = await db.from("tratamientos").update({ activo }).eq("id", id);
  if (error) throw new Error("No se pudo cambiar.");
  updateTag("catalogo");
  updateTag("centros");
}

/* ------------------------------------------------------------------ novedades */

const FECHA_ISO = /^\d{4}-\d{2}-\d{2}$/;

function leerNovedad(form: FormData) {
  const limpio = (k: string, max: number) => String(form.get(k) ?? "").replace(/[ \t]+/g, " ").trim().slice(0, max);
  const titulo = limpio("titulo", 140);
  const texto = String(form.get("texto") ?? "").replace(/\s+/g, " ").trim();
  const fuente = limpio("fuente", 160);
  const url = limpio("fuente_url", 500);
  const buscar = limpio("buscar", 80);
  const fecha = limpio("fecha", 10);
  if (titulo.length < 3) return { error: "Escribí el título." } as const;
  if (texto.length < 3 || texto.length > 700) return { error: "Escribí el texto (hasta 700 letras)." } as const;
  if (url && !/^https:\/\/[^\s]+$/.test(url)) return { error: "El link de la fuente tiene que empezar con https://" } as const;
  if (fecha && !FECHA_ISO.test(fecha)) return { error: "Revisá la fecha." } as const;
  return {
    datos: {
      titulo,
      texto,
      fuente,
      fuente_url: url || null,
      buscar: buscar || null,
      ...(fecha ? { fecha } : {}),
    },
  } as const;
}

export async function crearNovedad(_prev: string | null, form: FormData): Promise<string | null> {
  const r = leerNovedad(form);
  if ("error" in r) return r.error ?? null;
  const { db } = await exigirAdmin();
  const { error } = await db.from("novedades").insert({ ...r.datos, publicada: true });
  if (error) return "No se pudo publicar. Probá de nuevo.";
  updateTag("novedades");
  return null;
}

export async function editarNovedad(_prev: string | null, form: FormData): Promise<string | null> {
  const id = Number(form.get("id"));
  if (!Number.isInteger(id)) return "Novedad inválida.";
  const r = leerNovedad(form);
  if ("error" in r) return r.error ?? null;
  const { db } = await exigirAdmin();
  const { error } = await db.from("novedades").update(r.datos).eq("id", id);
  if (error) return "No se pudo guardar.";
  updateTag("novedades");
  return "Guardado.";
}

export async function alternarNovedad(id: number, publicada: boolean) {
  if (!Number.isInteger(id)) return;
  const { db } = await exigirAdmin();
  const { error } = await db.from("novedades").update({ publicada }).eq("id", id);
  if (error) throw new Error("No se pudo cambiar.");
  updateTag("novedades");
}

export async function borrarNovedad(id: number) {
  if (!Number.isInteger(id)) return;
  const { db } = await exigirAdmin();
  const { error } = await db.from("novedades").delete().eq("id", id);
  if (error) throw new Error("No se pudo borrar.");
  updateTag("novedades");
}

/* ------------------------------------------------------------------ cuenta del centro */

/** El mail de la persona responsable: con ese mail crea su cuenta y edita el centro en Mi local. */
export async function guardarMailDuena(id: string, _prev: string | null, form: FormData): Promise<string | null> {
  if (!UUID.test(id)) return "Centro inválido.";
  const { db } = await exigirAdmin();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (!email) {
    const { error } = await db.from("centro_duenos").delete().eq("centro_id", id);
    return error ? "No se pudo guardar." : "Listo: el centro quedó sin cuenta.";
  }
  if (!MAIL.test(email) || email.length > 254) return "Revisá el mail.";
  const { data: antes } = await db.from("centro_duenos").select("email").eq("centro_id", id).maybeSingle();
  if (antes?.email === email) return "Guardado.";
  // mail nuevo: se desvincula la cuenta anterior hasta que entre la persona del mail nuevo
  const { error } = await db.from("centro_duenos").upsert({ centro_id: id, email, user_id: null }, { onConflict: "centro_id" });
  if (error) return "No se pudo guardar.";
  return "Guardado. Cuando entre a Mi local con ese mail, va a poder editar el centro.";
}

/* ------------------------------------------------------------------ herramientas (apps pagas) */

function leerHerramienta(form: FormData) {
  const limpio = (k: string, max: number) => String(form.get(k) ?? "").replace(/\s+/g, " ").trim().slice(0, max);
  const nombre = limpio("nombre", 80);
  const texto = String(form.get("texto") ?? "").replace(/\s+/g, " ").trim();
  const url = limpio("url", 500);
  const boton = limpio("boton", 40);
  const imagen = limpio("imagen", 120);
  const orden = Number(form.get("orden") ?? 0);
  if (nombre.length < 2) return { error: "Escribí el nombre." } as const;
  if (texto.length < 3 || texto.length > 300) return { error: "Escribí el texto (hasta 300 letras)." } as const;
  if (!/^https:\/\/[^\s]+$/.test(url)) return { error: "El link tiene que empezar con https://" } as const;
  if (boton && boton.length < 2) return { error: "El texto del botón es muy corto." } as const;
  if (imagen && !RUTA_FOTO.test(imagen)) return { error: "Volvé a elegir la imagen." } as const;
  return {
    datos: {
      nombre,
      texto,
      url,
      boton: boton || null,
      imagen: imagen || null,
      orden: Number.isInteger(orden) ? Math.max(-999, Math.min(999, orden)) : 0,
    },
  } as const;
}

export async function crearHerramienta(_prev: string | null, form: FormData): Promise<string | null> {
  const r = leerHerramienta(form);
  if ("error" in r) return r.error ?? null;
  const { db } = await exigirAdmin();
  const { error } = await db.from("herramientas").insert({ ...r.datos, publicada: true });
  if (error) return "No se pudo guardar. Probá de nuevo.";
  updateTag("herramientas");
  return null;
}

export async function editarHerramienta(_prev: string | null, form: FormData): Promise<string | null> {
  const id = Number(form.get("id"));
  if (!Number.isInteger(id)) return "Herramienta inválida.";
  const r = leerHerramienta(form);
  if ("error" in r) return r.error ?? null;
  const { db } = await exigirAdmin();
  const { data: antes } = await db.from("herramientas").select("imagen").eq("id", id).maybeSingle();
  const { error } = await db.from("herramientas").update(r.datos).eq("id", id);
  if (error) return "No se pudo guardar.";
  if (antes?.imagen && antes.imagen !== r.datos.imagen) await db.storage.from(BUCKET_FOTOS).remove([antes.imagen]);
  updateTag("herramientas");
  return "Guardado.";
}

export async function alternarHerramienta(id: number, publicada: boolean) {
  if (!Number.isInteger(id)) return;
  const { db } = await exigirAdmin();
  const { error } = await db.from("herramientas").update({ publicada }).eq("id", id);
  if (error) throw new Error("No se pudo guardar.");
  updateTag("herramientas");
}

export async function borrarHerramienta(id: number) {
  if (!Number.isInteger(id)) return;
  const { db } = await exigirAdmin();
  const { data: antes } = await db.from("herramientas").select("imagen").eq("id", id).maybeSingle();
  const { error } = await db.from("herramientas").delete().eq("id", id);
  if (error) throw new Error("No se pudo borrar.");
  if (antes?.imagen) await db.storage.from(BUCKET_FOTOS).remove([antes.imagen]);
  updateTag("herramientas");
}
