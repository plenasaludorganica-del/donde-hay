import localFont from "next/font/local";

// Fuentes autohospedadas (archivos de Fontsource, licencia SIL OFL).
export const funnelDisplay = localFont({
  src: "./funnel-display-latin-wght-normal.woff2",
  weight: "300 800",
  variable: "--font-funnel-display",
  display: "swap",
});
export const funnelSans = localFont({
  src: "./funnel-sans-latin-wght-normal.woff2",
  weight: "300 800",
  variable: "--font-funnel-sans",
  display: "swap",
});

/** Las del sitio: van en todas las páginas (y se precargan). */
export const fontVariables = [funnelDisplay, funnelSans].map((f) => f.variable).join(" ");

/** Itálica de revista para los acentos de la home: solo se carga ahí. */
export const bodoniItalica = localFont({
  src: "./bodoni-moda-latin-standard-italic.woff2",
  weight: "400 900",
  style: "italic",
  variable: "--font-editorial",
  display: "swap",
});
