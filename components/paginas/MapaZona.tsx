import { ARGENTINA_RINGS } from "@/lib/geo/argentina-shape";
import { BOUNDS, project } from "@/lib/geo/project";

// Mapa liviano para las páginas de Google: SVG servido en el HTML, sin JavaScript ni 3D.
// La zona se dibuja como un círculo con anillos de distancia y cada lugar numerado igual
// que su tarjeta; al lado, la silueta del país con el punto de la localidad.

type Punto = { lat: number; lng: number };

const PASOS_KM = [2, 3, 5, 8, 10, 15, 20, 30, 40, 60, 80];
const C = 200;
const RADIO = 168;

function aKm(origen: Punto, p: Punto) {
  const x = (p.lng - origen.lng) * 111.32 * Math.cos((origen.lat * Math.PI) / 180);
  const y = (p.lat - origen.lat) * 110.57;
  return { x, y, d: Math.hypot(x, y) };
}

const PAD = 0.25;
const VB = `${BOUNDS.minX - PAD} ${-BOUNDS.maxY - PAD} ${BOUNDS.maxX - BOUNDS.minX + PAD * 2} ${BOUNDS.maxY - BOUNDS.minY + PAD * 2}`;
const PAIS = ARGENTINA_RINGS.map(
  (ring) => "M" + ring.map(([x, y]) => `${x.toFixed(2)} ${(-y).toFixed(2)}`).join("L") + "Z",
).join("");

export function MapaZona({
  centro,
  nombre,
  puntos,
  unico = false,
}: {
  centro: Punto;
  nombre: string;
  puntos: Punto[];
  /** ficha de un centro: un solo punto dorado en el medio, sin numerar */
  unico?: boolean;
}) {
  const km = puntos.map((p) => aKm(centro, p));
  const lejos = Math.max(1.5, ...km.map((k) => k.d));
  const R = PASOS_KM.find((p) => p >= lejos * 1.15) ?? Math.ceil(lejos * 1.15);
  const escala = RADIO / R;
  const [px, py] = project(centro.lat, centro.lng);

  return (
    <figure className="mapa">
      <svg className="mapa__zona" viewBox="0 0 400 400" role="img" aria-label={`Mapa de la zona de ${nombre} con los lugares numerados`}>
        <defs>
          <radialGradient id="mapa-fondo" cx="50%" cy="50%" r="50%">
            <stop offset="0" stopColor="#fbf7f3" />
            <stop offset="1" stopColor="#efe2d8" />
          </radialGradient>
          <pattern id="mapa-puntos" width="9" height="9" patternUnits="userSpaceOnUse">
            <circle cx="4.5" cy="4.5" r="1" fill="rgba(154,78,98,0.2)" />
          </pattern>
          <radialGradient id="mapa-perla" cx="35%" cy="30%" r="70%">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="0.45" stopColor="#e9e1e6" />
            <stop offset="1" stopColor="#a99aa5" />
          </radialGradient>
        </defs>
        <circle cx={C} cy={C} r={RADIO + 18} fill="url(#mapa-fondo)" />
        <circle cx={C} cy={C} r={RADIO + 18} fill="url(#mapa-puntos)" />
        {[0.5, 1].map((f) => (
          <g key={f}>
            <circle cx={C} cy={C} r={RADIO * f} fill="none" stroke="rgba(43,27,37,0.22)" strokeDasharray="2 5" />
            <text x={C} y={C - RADIO * f - 6} textAnchor="middle" className="mapa__km">
              {(R * f).toLocaleString("es-AR", { maximumFractionDigits: 1 })} km
            </text>
          </g>
        ))}
        {/* la localidad: una perla (en la ficha, el centro en dorado) */}
        <circle cx={C} cy={C} r="18" fill={unico ? "rgba(201,164,106,0.25)" : "rgba(140,197,188,0.18)"} />
        <circle cx={C} cy={C} r={unico ? 10 : 7.5} fill={unico ? "#c9a46a" : "url(#mapa-perla)"} stroke={unico ? "#24161f" : "rgba(43,27,37,0.4)"} strokeWidth={unico ? 2 : 1} />
        <text x={C} y={C + 34} textAnchor="middle" className="mapa__lugar">
          {nombre}
        </text>
        {/* los lugares, numerados como sus tarjetas */}
        {!unico && km.map((k, i) => {
          const x = C + k.x * escala;
          const y = C - k.y * escala;
          return (
            <g key={i} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
              <circle r="13" fill="#c9a46a" stroke="#24161f" strokeWidth="2" />
              <text y="4.6" textAnchor="middle" className="mapa__num">
                {i + 1}
              </text>
            </g>
          );
        })}
      </svg>
      <svg className="mapa__pais" viewBox={VB} role="img" aria-label={`${nombre} en el mapa de la Argentina`}>
        <path d={PAIS} fill="#e2b6be" stroke="rgba(43,27,37,0.35)" strokeWidth="0.03" />
        <circle cx={px} cy={-py} r="0.3" fill="rgba(201,164,106,0.4)" />
        <circle cx={px} cy={-py} r="0.13" fill="#c9a46a" />
      </svg>
    </figure>
  );
}
