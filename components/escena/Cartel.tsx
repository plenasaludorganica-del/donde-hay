import { fuentesCartel } from "@/app/fonts";

// Solo decoración: palabras de belleza que corren de derecha a izquierda en la portada.
const PALABRAS = [
  "Uñas",
  "Pestañas",
  "Perfumes",
  "Masajes",
  "Peluquería",
  "Cejas",
  "Depilación",
  "Maquillaje",
  "Barbería",
  "Spa",
  "Faciales",
  "Manicura",
  "Keratina",
  "Color",
  "Cosmética",
  "Lifting",
  "Láser",
  "Pedicura",
  "Bronceado",
  "Cremas",
];

/**
 * Cinta que corre sola. El texto va dos veces seguido para que la vuelta no se note.
 * Los lectores de pantalla no la leen. Con "reducir movimiento" va mucho más lenta, y siempre
 * se puede pausar (una casilla con CSS, sin JavaScript).
 */
export function Cartel() {
  const fila = (copia: number) => (
    <ul className="cartel__fila" key={copia}>
      {PALABRAS.map((p, i) => (
        <li key={p} className={`cartel__palabra cartel__palabra--${i % 6}`}>
          {p}
        </li>
      ))}
    </ul>
  );
  return (
    <div className={`cartel ${fuentesCartel}`}>
      <div className="cartel__ventana" aria-hidden>
        <div className="cartel__cinta">{[fila(0), fila(1)]}</div>
      </div>
      <label className="cartel__pausa">
        <input type="checkbox" className="cartel__check" aria-label="Pausar el cartel que se mueve" />
        <span className="cartel__pausar" aria-hidden>
          Pausar
        </span>
        <span className="cartel__seguir" aria-hidden>
          Seguir
        </span>
      </label>
    </div>
  );
}
