import localFont from "next/font/local";

// Fuentes autohospedadas (archivos de Fontsource, licencia SIL OFL).
export const bodoni = localFont({
  src: [
    { path: "./bodoni-moda-latin-standard-normal.woff2", style: "normal", weight: "400 900" },
    { path: "./bodoni-moda-latin-standard-italic.woff2", style: "italic", weight: "400 900" },
  ],
  variable: "--font-bodoni",
  display: "swap",
});
export const hanken = localFont({
  src: "./hanken-grotesk-latin-wght-normal.woff2",
  weight: "100 900",
  variable: "--font-hanken",
  display: "swap",
});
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
export const anybody = localFont({
  src: "./anybody-latin-standard-normal.woff2",
  weight: "100 900",
  variable: "--font-anybody",
  display: "swap",
});
export const schibsted = localFont({
  src: "./schibsted-grotesk-latin-wght-normal.woff2",
  weight: "400 900",
  variable: "--font-schibsted",
  display: "swap",
});

export const fontVariables = [bodoni, hanken, funnelDisplay, funnelSans, anybody, schibsted]
  .map((f) => f.variable)
  .join(" ");
