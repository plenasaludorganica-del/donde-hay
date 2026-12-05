import { useId } from "react";

const PIN = "M12 0C5.37 0 0 5.37 0 12c0 8.6 12 20 12 20s12-11.4 12-20C24 5.37 18.63 0 12 0Z";

/** A · Nácar: pin-perla. El acento de la "ó" es un pin diminuto. */
export function LogoNacar({ size = 30 }: { size?: number }) {
  const id = useId();
  return (
    <span className="logo logo--nacar">
      <svg viewBox="0 0 24 32" width={size * 0.75} height={size} aria-hidden>
        <defs>
          <radialGradient id={`${id}p`} cx="38%" cy="30%" r="75%">
            <stop offset="0" stopColor="#FFFFFF" />
            <stop offset="0.35" stopColor="#F3ECEF" />
            <stop offset="0.7" stopColor="#E2B6BE" />
            <stop offset="1" stopColor="#C9A46A" />
          </radialGradient>
        </defs>
        <path d={PIN} fill={`url(#${id}p)`} />
        <circle cx="12" cy="12" r="4.2" fill="#24161F" />
        <circle cx="8.3" cy="7.6" r="1.6" fill="#fff" opacity="0.85" />
      </svg>
      <span className="logo__word">
        D
        <span className="logo__o">
          o
          <svg className="logo__accent" viewBox="0 0 24 32" aria-hidden>
            <path d={PIN} fill="currentColor" />
          </svg>
        </span>
        nde Hay
      </span>
    </span>
  );
}

/** B · Vidrio: el pin lleva adentro el "¿" de toda pregunta: sirve para cualquier rubro. */
export function LogoVidrio({ size = 30 }: { size?: number }) {
  return (
    <span className="logo logo--vidrio">
      <svg viewBox="0 0 24 32" width={size * 0.75} height={size} aria-hidden>
        <path d={PIN} fill="#12302F" />
        <text
          x="12"
          y="17.2"
          textAnchor="middle"
          fontSize="15"
          fontWeight="700"
          fill="#E9EFEF"
          style={{ fontFamily: "var(--font-funnel-display)" }}
        >
          ¿
        </text>
      </svg>
      <span className="logo__word">¿Dónde hay?</span>
    </span>
  );
}

/** C · Cera: pin que se derrite en una gota, en minúscula ancha. */
export function LogoCera({ size = 30 }: { size?: number }) {
  return (
    <span className="logo logo--cera">
      <svg viewBox="0 0 24 37" width={size * 0.65} height={size} aria-hidden>
        <path
          fillRule="evenodd"
          d="M12 0C5.4 0 0 5.4 0 12c0 6.5 7 13.5 10 17.5.8 1 .9 2 .9 3.2a1.1 1.1 0 0 0 2.2 0c0-1.2.1-2.2.9-3.2C17 25.5 24 18.5 24 12 24 5.4 18.6 0 12 0Zm0 7.4a4.6 4.6 0 1 0 0 9.2 4.6 4.6 0 0 0 0-9.2Z"
          fill="#E9B44C"
        />
        <circle cx="12" cy="35.6" r="1.3" fill="#E9B44C" />
      </svg>
      <span className="logo__word">dónde hay</span>
    </span>
  );
}

/**
 * Pin de perla: una gota de nácar con un hueco suave arriba y un anillo de oro con
 * brillantes cerca de la punta. Va un poco inclinado, como una joya apoyada en el aire.
 */
// gota de perla continua hasta una punta corta y redondeada
const GOTA =
  "M13 1.2C6.8 1.2 2.3 5.9 2.3 11.9c0 6.1 4.7 12 8.5 18.9.8 1.5 1.4 2.4 2.2 2.4s1.4-.9 2.2-2.4c3.8-6.9 8.5-12.8 8.5-18.9C23.7 5.9 19.2 1.2 13 1.2Z";

export function LogoMezcla({ size = 30, word = true }: { size?: number; word?: boolean }) {
  const id = useId();
  const g = (n: string) => `url(#${id}${n})`;
  return (
    <span className="logo logo--mezcla">
      <svg viewBox="0 0 26 34" width={(size * 26) / 34} height={size} aria-hidden>
        <defs>
          {/* nácar plateado, con la luz arriba a la izquierda */}
          <radialGradient id={`${id}cuerpo`} cx="36%" cy="26%" r="82%">
            <stop offset="0" stopColor="#FFFFFF" />
            <stop offset="0.28" stopColor="#F5F4F8" />
            <stop offset="0.6" stopColor="#E1E2EA" />
            <stop offset="0.86" stopColor="#C2C3D0" />
            <stop offset="1" stopColor="#A9A8BA" />
          </radialGradient>
          {/* reflejos tornasolados muy suaves */}
          <linearGradient id={`${id}tornasol`} x1="0.1" y1="0.1" x2="0.9" y2="0.9">
            <stop offset="0.2" stopColor="#CDEBE7" stopOpacity="0" />
            <stop offset="0.5" stopColor="#CDEBE7" stopOpacity="0.38" />
            <stop offset="0.72" stopColor="#F2D6DF" stopOpacity="0.32" />
            <stop offset="1" stopColor="#F2D6DF" stopOpacity="0" />
          </linearGradient>
          {/* hueco poco profundo: más oscuro hacia arriba a la izquierda */}
          <radialGradient id={`${id}hueco`} cx="58%" cy="62%" r="62%" fx="62%" fy="66%">
            <stop offset="0" stopColor="#FBFBFD" />
            <stop offset="0.55" stopColor="#E7E8EF" />
            <stop offset="0.85" stopColor="#C6C7D3" />
            <stop offset="1" stopColor="#D8D9E2" />
          </radialGradient>
          <linearGradient id={`${id}oro`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#F6E3BC" />
            <stop offset="0.5" stopColor="#CDA96E" />
            <stop offset="1" stopColor="#8F6E3F" />
          </linearGradient>
          <filter id={`${id}suave`} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="0.7" />
          </filter>
          <filter id={`${id}leve`} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="0.3" />
          </filter>
          <clipPath id={`${id}gota`}>
            <path d={GOTA} />
          </clipPath>
        </defs>
        <g transform="rotate(14 13 17)">
          <path d={GOTA} fill={g("cuerpo")} />
          <g clipPath={g("gota")}>
            <path d={GOTA} fill={g("tornasol")} />
            {/* sombra suave del costado y brillo largo a la derecha */}
            <ellipse cx="4.2" cy="17" rx="2.4" ry="8" fill="#8F8DA3" opacity="0.28" filter={g("suave")} />
            <ellipse cx="20.6" cy="11" rx="1.1" ry="4.2" fill="#FFFFFF" opacity="0.75" filter={g("suave")} transform="rotate(-12 20.6 11)" />
            <ellipse cx="9" cy="5.4" rx="3" ry="1.4" fill="#FFFFFF" opacity="0.7" filter={g("suave")} transform="rotate(-28 9 5.4)" />
          </g>
          {/* hueco */}
          <circle cx="11.7" cy="10.2" r="4.3" fill={g("hueco")} filter={g("leve")} />
          <path d="M8.9 13.4a4.2 4.2 0 0 0 6.8-3.9" stroke="#FFFFFF" strokeOpacity="0.85" strokeWidth="0.6" fill="none" filter={g("leve")} />
          {/* anillo fino de oro con brillantes, abrazando la gota cerca de la punta */}
          <path d="M9.45 28.75Q13 30 16.55 28.75L16.25 29.7Q13 30.95 9.75 29.7Z" fill={g("oro")} />
          {[0.12, 0.25, 0.375, 0.5, 0.625, 0.75, 0.88].map((t) => (
            <circle key={t} cx={9.72 + 6.56 * t} cy={29.2 + 2.4 * t * (1 - t)} r="0.27" fill="#FFFFFF" />
          ))}
        </g>
      </svg>
      {word && <span className="logo__word">¿Dónde hay?</span>}
    </span>
  );
}
