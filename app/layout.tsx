import type { Metadata, Viewport } from "next";
import { fontVariables } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "Dónde Hay",
  description: "Encontrá el centro de estética más cerca tuyo que hace todo lo que te querés hacer.",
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
