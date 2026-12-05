import Link from "next/link";

const DIRS = [
  {
    href: "/lab/mezcla",
    name: "A + B, Nácar y vidrio (elegida)",
    desc: "La noche de Nácar con la tipografía, el panel tipo app de mapas y el vidrio de Vidrio. El título es la marca: ¿Dónde hay?",
    swatch: "linear-gradient(120deg,#24161F 0 45%,#F3ECEF 45% 62%,#E2B6BE 62% 80%,#C9A46A 80%)",
  },
  {
    href: "/lab/nacar",
    name: "A, Nácar",
    desc: "Revista de belleza de noche. Argentina hecha de partículas de nácar, perlas flotando y luces doradas.",
    swatch: "linear-gradient(120deg,#24161F 0 45%,#E2B6BE 45% 70%,#C9A46A 70%)",
  },
  {
    href: "/lab/vidrio",
    name: "B, Vidrio",
    desc: "Buscador luminoso. La pregunta se escribe sola mientras elegís, con objetos de vidrio que refractan el mapa.",
    swatch: "linear-gradient(120deg,#E9EFEF 0 45%,#8CC5BC 45% 70%,#12302F 70%)",
  },
  {
    href: "/lab/cera",
    name: "C, Cera",
    desc: "Póster de cine. Relieve de Argentina en cera y metal cepillado, con tipografía gigante que se estira.",
    swatch: "linear-gradient(120deg,#2B1B17 0 45%,#E9B44C 45% 70%,#9FB39A 70%)",
  },
];

export default function LabIndex() {
  return (
    <main className="lab-index">
      <h1>Laboratorio visual de Dónde Hay</h1>
      <p>Tres direcciones para elegir. Cada una tiene su paleta, su par tipográfico, su logotipo y un hero con su escena 3D funcionando.</p>
      <ul>
        {DIRS.map((d) => (
          <li key={d.href}>
            <Link href={d.href} prefetch={false}>
              <span className="lab-index__chip" style={{ background: d.swatch }} />
              <span>
                <strong>{d.name}</strong>
                {d.desc}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
