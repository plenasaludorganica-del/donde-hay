import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseSesion } from "@/lib/supabase/sesion";

/**
 * A esta dirección vuelven los links de los mails (confirmar la cuenta, crear una contraseña
 * nueva). Cambia el código del link por la sesión y sigue a la página que corresponda.
 */
export async function GET(request: NextRequest) {
  const p = request.nextUrl.searchParams;
  const siguiente = p.get("siguiente");
  const destino = siguiente === "/mi-local/nueva-clave" ? siguiente : "/mi-local";
  const code = p.get("code");
  const tokenHash = p.get("token_hash");
  const tipo = p.get("type") as EmailOtpType | null;

  const db = await supabaseSesion();
  let ok = false;
  if (code) {
    ok = !(await db.auth.exchangeCodeForSession(code)).error;
  } else if (tokenHash && tipo) {
    ok = !(await db.auth.verifyOtp({ type: tipo, token_hash: tokenHash })).error;
  }

  const url = request.nextUrl.clone();
  url.search = "";
  if (ok) {
    url.pathname = destino;
  } else {
    // El link venció, ya se usó o se abrió en otro navegador. Si era para confirmar la cuenta,
    // el mail igual quedó confirmado: alcanza con entrar.
    url.pathname = "/mi-local/ingresar";
    url.searchParams.set("aviso", destino === "/mi-local" ? "confirmada" : "link");
  }
  const r = NextResponse.redirect(url);
  r.headers.set("Cache-Control", "private, no-store");
  return r;
}
