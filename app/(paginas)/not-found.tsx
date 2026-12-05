import type { Metadata } from "next";
import { NoEncontrada } from "@/components/paginas/NoEncontrada";

export const metadata: Metadata = { title: "No encontramos esta página", robots: { index: false } };

// tratamiento + localidad sin centros, o un centro que no existe (el marco ya lo pone el layout)
export default function NoEncontradaPaginas() {
  return <NoEncontrada />;
}
