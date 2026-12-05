import type { Metadata, Viewport } from "next";
import { NOMBRE_SITIO, OG_BASE, SE_INDEXA, SITIO_URL } from "@/lib/sitio";
import { fontVariables } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITIO_URL),
  title: { default: NOMBRE_SITIO, template: `%s | ${NOMBRE_SITIO}` },
  description: "Encontrá el centro de estética más cerca tuyo que hace todo lo que te querés hacer.",
  applicationName: NOMBRE_SITIO,
  openGraph: OG_BASE,
  twitter: { card: "summary_large_image" },
  // sin dominio propio no se indexa (ver lib/sitio.ts)
  robots: SE_INDEXA ? { index: true, follow: true } : { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-AR" className={fontVariables}>
      <body>{children}</body>
    </html>
  );
}
