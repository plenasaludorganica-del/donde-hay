import * as THREE from "three";
import { ARGENTINA_RINGS } from "@/lib/geo/argentina-shape";

export function argentinaShapes() {
  return ARGENTINA_RINGS.map((ring) => new THREE.Shape(ring.map(([x, y]) => new THREE.Vector2(x, y))));
}

/** Máscara y mapa de altura del territorio en un canvas 2D (para relieve por desplazamiento). */
export function argentinaCanvases(width: number, height: number, bounds: { minX: number; minY: number; maxX: number; maxY: number }, pad = 0.4) {
  const w = bounds.maxX - bounds.minX + pad * 2;
  const h = bounds.maxY - bounds.minY + pad * 2;
  const toPx = (x: number, y: number) => [((x - bounds.minX + pad) / w) * width, height - ((y - bounds.minY + pad) / h) * height] as const;

  const path = new Path2D();
  for (const ring of ARGENTINA_RINGS) {
    ring.forEach(([x, y], i) => {
      const [px, py] = toPx(x, y);
      if (i === 0) path.moveTo(px, py);
      else path.lineTo(px, py);
    });
    path.closePath();
  }

  const mask = document.createElement("canvas");
  mask.width = width;
  mask.height = height;
  const m = mask.getContext("2d")!;
  m.fillStyle = "#000";
  m.fillRect(0, 0, width, height);
  m.fillStyle = "#fff";
  m.fill(path);

  const heightCanvas = document.createElement("canvas");
  heightCanvas.width = width;
  heightCanvas.height = height;
  const c = heightCanvas.getContext("2d")!;
  c.fillStyle = "#000";
  c.fillRect(0, 0, width, height);
  // meseta suave con borde redondeado
  c.filter = `blur(${Math.round(width / 70)}px)`;
  c.fillStyle = "#5a5a5a";
  c.fill(path);
  // cordillera: degradé desde el oeste, recortado al territorio
  c.filter = "none";
  c.save();
  c.clip(path);
  const g = c.createLinearGradient(0, 0, width * 0.42, 0);
  g.addColorStop(0, "rgba(255,255,255,0.95)");
  g.addColorStop(0.35, "rgba(255,255,255,0.35)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  c.globalCompositeOperation = "lighter";
  c.filter = `blur(${Math.round(width / 90)}px)`;
  c.fillStyle = g;
  c.fillRect(0, 0, width, height);
  // estrías de relieve
  c.filter = "blur(1.5px)";
  c.globalAlpha = 0.18;
  for (let i = 0; i < 260; i++) {
    const y = (i / 260) * height;
    const x0 = width * (0.08 + 0.06 * Math.sin(i * 0.37));
    c.strokeStyle = "#fff";
    c.lineWidth = 1 + (i % 3);
    c.beginPath();
    c.moveTo(x0, y);
    c.bezierCurveTo(x0 + width * 0.08, y + 6, x0 + width * 0.16, y - 4, x0 + width * 0.24, y + 3);
    c.stroke();
  }
  // ondulaciones de cera: gotas suaves y desparejas
  c.globalAlpha = 0.22;
  c.filter = `blur(${Math.round(width / 60)}px)`;
  let seed = 9;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 260; i++) {
    c.fillStyle = rand() > 0.5 ? "#fff" : "#000";
    c.beginPath();
    c.arc(rand() * width, rand() * height, width * (0.01 + rand() * 0.05), 0, Math.PI * 2);
    c.fill();
  }
  c.restore();

  return { mask, height: heightCanvas, size: { w, h }, pad };
}
