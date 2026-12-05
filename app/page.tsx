import { redirect } from "next/navigation";

// La home cinematográfica llega en la fase 3. Mientras tanto, el laboratorio visual.
export default function Home() {
  redirect("/lab");
}
