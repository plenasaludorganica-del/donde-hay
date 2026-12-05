import type { Metadata } from "next";
import { Marco } from "@/components/paginas/Marco";
import { NoEncontrada } from "@/components/paginas/NoEncontrada";
import "./(paginas)/paginas.css";

export const metadata: Metadata = { title: "No encontramos esta página", robots: { index: false } };

// direcciones que no existen fuera de las páginas de Google
export default function NoEncontradaRaiz() {
  return (
    <Marco>
      <NoEncontrada />
    </Marco>
  );
}
