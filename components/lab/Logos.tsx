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

/** A + B: el pin-perla de A con el "¿" de B adentro. Sirve para cualquier rubro. */
export function LogoMezcla({ size = 30, word = true }: { size?: number; word?: boolean }) {
  const id = useId();
  return (
    <span className="logo logo--mezcla">
      <svg viewBox="0 0 24 32" width={size * 0.75} height={size} aria-hidden>
        <defs>
          <radialGradient id={`${id}m`} cx="36%" cy="28%" r="80%">
            <stop offset="0" stopColor="#FFFFFF" />
            <stop offset="0.35" stopColor="#F3ECEF" />
            <stop offset="0.72" stopColor="#E2B6BE" />
            <stop offset="1" stopColor="#C9A46A" />
          </radialGradient>
        </defs>
        <path d={PIN} fill={`url(#${id}m)`} />
        <text x="12" y="17.4" textAnchor="middle" fontSize="15" fontWeight="700" fill="#24161F" style={{ fontFamily: "var(--font-funnel-display)" }}>
          ¿
        </text>
      </svg>
      {word && <span className="logo__word">¿Dónde hay?</span>}
    </span>
  );
}
