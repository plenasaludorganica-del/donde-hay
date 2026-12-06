import { nombresDeTerminos, obtenerListaEspera } from "@/lib/admin-datos";
import { obtenerAdmin, supabaseSesion } from "@/lib/supabase/sesion";

/** Planilla de la lista de espera para abrir en Excel o Google Sheets (separada por punto y coma). */
export async function GET() {
  if (!(await obtenerAdmin())) return new Response("Solo para la admin", { status: 401 });
  const db = await supabaseSesion();
  const [filas, nombres] = await Promise.all([obtenerListaEspera(db, false), nombresDeTerminos(db)]);

  const celda = (v: unknown) => {
    let s = String(v ?? "");
    // evita que Excel interprete fórmulas
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return `"${s.replace(/"/g, '""')}"`;
  };
  const lineas = [
    ["Fecha", "Nombre", "WhatsApp", "Busca", "Localidad", "Provincia", "Avisado"],
    ...filas.map((f) => [
      new Date(f.creado_en).toLocaleString("es-AR", { timeZone: "America/Argentina/Buenos_Aires" }),
      f.nombre,
      f.whatsapp,
      f.terminos.map((t) => nombres.get(t) ?? t).join(", "),
      f.localidades?.nombre ?? "",
      f.provincias?.nombre ?? "",
      f.avisado ? "Sí" : "No",
    ]),
  ].map((l) => l.map(celda).join(";"));

  const hoy = new Date().toISOString().slice(0, 10);
  return new Response("﻿" + lineas.join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="lista-de-espera-${hoy}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
