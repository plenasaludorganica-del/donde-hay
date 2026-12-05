import type { Metadata } from "next";
import { fontVariablesLab } from "./fuentes";
import "./lab.css";

export const metadata: Metadata = {
  title: "Laboratorio visual",
  robots: { index: false, follow: false },
};

export default function LabLayout({ children }: LayoutProps<"/lab">) {
  return <div className={fontVariablesLab}>{children}</div>;
}
