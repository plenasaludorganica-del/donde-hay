import * as THREE from "three";

/** Pin de mapa en 3D (gota con punta), con la punta en el origen y altura 3 unidades. */
export function createPinGeometry(segments = 48) {
  const pts: THREE.Vector2[] = [];
  pts.push(new THREE.Vector2(0, 0));
  // tramo recto de la punta a la tangente con la cabeza
  pts.push(new THREE.Vector2(Math.cos(-Math.PI / 6), 2 + Math.sin(-Math.PI / 6)));
  const steps = 28;
  for (let i = 1; i <= steps; i++) {
    const a = -Math.PI / 6 + (i / steps) * (Math.PI / 2 + Math.PI / 6);
    pts.push(new THREE.Vector2(Math.max(0.0001, Math.cos(a)), 2 + Math.sin(a)));
  }
  const geo = new THREE.LatheGeometry(pts, segments);
  geo.computeVertexNormals();
  return geo;
}

export const easeOutBack = (t: number) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

export const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
