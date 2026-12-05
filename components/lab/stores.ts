// Estado mutable compartido entre el DOM y las escenas 3D (se lee en useFrame, sin re-render).
export const scrollStore = { progress: 0, velocity: 0, y: 0 };
export const pointerStore = { x: 0, y: 0, tiltX: 0, tiltY: 0, hasTilt: false };

/** Lenis, si está activo: para que los saltos programáticos usen el mismo scroll suave. */
export const lenisStore: { lenis: { scrollTo: (target: HTMLElement | number, opts?: { offset?: number; duration?: number; immediate?: boolean }) => void } | null } = { lenis: null };
