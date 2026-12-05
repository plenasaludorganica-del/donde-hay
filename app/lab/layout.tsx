import type { Metadata } from "next";
import "./lab.css";

export const metadata: Metadata = {
  title: "Laboratorio visual | Dónde Hay",
  robots: { index: false, follow: false },
};

export default function LabLayout({ children }: LayoutProps<"/lab">) {
  return children;
}
