import type { Metadata } from "next";
import { Marco } from "@/components/paginas/Marco";
import "../(paginas)/paginas.css";
import "./mi-local.css";

export const metadata: Metadata = {
  title: { default: "Mi local", template: "%s | Mi local en Dónde Hay" },
  robots: { index: false, follow: false },
};

export default function LayoutMiLocal({ children }: LayoutProps<"/mi-local">) {
  return <Marco>{children}</Marco>;
}
