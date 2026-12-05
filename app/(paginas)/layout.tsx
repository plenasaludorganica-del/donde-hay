import type { ReactNode } from "react";
import { Marco } from "@/components/paginas/Marco";
import "./paginas.css";

// Las páginas que llegan desde Google: livianas (sin 3D ni animaciones pesadas) y
// 100 % estáticas, servidas desde el caché.
export const ensureStatic = "navigation";

export default function LayoutPaginas({ children }: { children: ReactNode }) {
  return <Marco>{children}</Marco>;
}
