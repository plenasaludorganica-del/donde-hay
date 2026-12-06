import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// Páginas de Mi local que se ven sin haber entrado.
const LIBRES_LOCAL = ["/mi-local/ingresar", "/mi-local/crear-cuenta", "/mi-local/olvide", "/mi-local/auth"];

/**
 * Solo para /admin y /mi-local: renueva la sesión (cookies de Supabase) y, si no hay
 * sesión, manda al login que corresponde. Qué puede ver cada cuenta lo controlan las
 * páginas y la base (RLS y funciones).
 */
export async function proxy(request: NextRequest) {
  let respuesta = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (lista) => {
          lista.forEach(({ name, value }) => request.cookies.set(name, value));
          respuesta = NextResponse.next({ request });
          lista.forEach(({ name, value, options }) => respuesta.cookies.set(name, value, options));
        },
      },
    },
  );

  const { data } = await supabase.auth.getClaims();
  const logueada = Boolean(data?.claims?.sub);
  const ruta = request.nextUrl.pathname;
  const esLocal = ruta === "/mi-local" || ruta.startsWith("/mi-local/");
  const libre = esLocal ? LIBRES_LOCAL.includes(ruta) : ruta === "/admin/ingresar";

  const ir = (destino: string) => {
    const url = request.nextUrl.clone();
    url.pathname = destino;
    url.search = "";
    const r = NextResponse.redirect(url);
    // que no se pierdan las cookies renovadas
    respuesta.cookies.getAll().forEach((c) => r.cookies.set(c));
    r.headers.set("Cache-Control", "private, no-store");
    return r;
  };

  if (!logueada && !libre) return ir(esLocal ? "/mi-local/ingresar" : "/admin/ingresar");
  // ya entró: el login y el alta de cuenta no le sirven
  if (logueada && (ruta === "/mi-local/ingresar" || ruta === "/mi-local/crear-cuenta")) return ir("/mi-local");

  respuesta.headers.set("X-Robots-Tag", "noindex, nofollow");
  respuesta.headers.set("Cache-Control", "private, no-store");
  return respuesta;
}

export const config = {
  matcher: ["/admin", "/admin/:path*", "/mi-local", "/mi-local/:path*"],
};
