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

/**
 * Solo para el cartel que corre en la portada (decoración). No se precargan: si tardan,
 * el cartel arranca con la letra del sitio y cambia cuando llegan.
 */
const anybody = localFont({
  src: "./anybody-latin-standard-normal.woff2",
  weight: "100 900",
  variable: "--font-anybody",
  display: "swap",
  preload: false,
});
const schibsted = localFont({
  src: "./schibsted-grotesk-latin-wght-normal.woff2",
  weight: "400 900",
  variable: "--font-schibsted",
  display: "swap",
  preload: false,
});
export const fuentesCartel = [anybody, schibsted].map((f) => f.variable).join(" ");
