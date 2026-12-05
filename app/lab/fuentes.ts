import localFont from "next/font/local";

// Fuentes del laboratorio visual: aparte, para que el resto del sitio no las precargue.
export const bodoni = localFont({
  src: [
    { path: "../fonts/bodoni-moda-latin-standard-normal.woff2", style: "normal", weight: "400 900" },
    { path: "../fonts/bodoni-moda-latin-standard-italic.woff2", style: "italic", weight: "400 900" },
  ],
  variable: "--font-bodoni",
  display: "swap",
});
export const hanken = localFont({
  src: "../fonts/hanken-grotesk-latin-wght-normal.woff2",
  weight: "100 900",
  variable: "--font-hanken",
  display: "swap",
});
export const anybody = localFont({
  src: "../fonts/anybody-latin-standard-normal.woff2",
  weight: "100 900",
  variable: "--font-anybody",
  display: "swap",
});
export const schibsted = localFont({
  src: "../fonts/schibsted-grotesk-latin-wght-normal.woff2",
  weight: "400 900",
  variable: "--font-schibsted",
  display: "swap",
});

/** Solo se cargan en /lab. */
export const fontVariablesLab = [bodoni, hanken, anybody, schibsted].map((f) => f.variable).join(" ");
