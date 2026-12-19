import * as T from "three";
import { paint, randomSequence, starMap } from "./art";

export function winterPath() {
  const rand = randomSequence(3095);
  const texture = paint(1536, (ctx) => {
    ctx.scale(48, 48);
    ctx.translate(16, 12);
    function wash(
      x: number,
      z: number,
      r: number,
      d: number,
      tint: string,
      opacity: number,
    ) {
      ctx.save();
      ctx.translate(x, z);
      ctx.scale(r, d);
      const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      gradient.addColorStop(0, tint);
      gradient.addColorStop(1, tint + "00");
      ctx.fillStyle = gradient;
      ctx.globalAlpha = opacity;
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();
    }
    for (let i = 0; i < 420; i++) {
      const x = rand() * 32 - 16;
      const z = rand() * 32 - 12;
      wash(
        x,
        z,
        0.36 + rand() * 1.8,
        0.24 + rand() * 0.42,
        i % 2 ? "#7b84e3" : "#fff7ff",
        0.05 + rand() * 0.14,
      );
    }
    for (const sign of [-1, 1]) {
      wash(14 * sign, 3, 3.8, 24, "#333070", 0.63);
      wash(7 * sign, 1.35, 5.75, 2.72, "#6761ab", 0.47);
      wash(6 * sign, -9, 4.92, 13, "#463981", 0.71);
      for (const z of [8.5, 14]) {
        wash(6 * sign, z, 3.53, 2.8, "#ffaf5d", 0.42);
        wash(6 * sign, z, 1.25, 1.16, "#413878", 0.66);
      }
      for (let j = 0; j < 84; j++) {
        const z = rand() * 17;
        const x = sign * (3.46 + 0.33 * Math.sin(z * 0.61) + rand() * 0.91);
        wash(x, z, 0.51, 0.38, "#8584c0", 0.22);
        wash(x, z - 0.095, 0.46, 0.32, "#ffffff", 0.48);
      }
    }
    for (let i = 0; i < 70; i++) {
      const z = rand() * 16;
      const x = rand() * 8 - 4;
      wash(x, z, 0.095 + rand() * 0.52, 0.094, "#b5b4db", 0.32);
    }
    wash(7.6, 4.6, 4.2, 3.3, "#ffad52", 0.45);
    wash(0, -0.26, 6, 1.95, "#464288", 0.55);
  });
  const canvas = new T.Mesh(
    new T.PlaneGeometry(32, 32),
    new T.MeshBasicMaterial({
      map: texture,
      transparent: true,
      opacity: 0.91,
      depthWrite: false,
    }),
  );
  canvas.rotation.x = -Math.PI * 0.5;
  canvas.position.set(0, -0.003, 4);
  const positions = new T.BufferAttribute(new Float32Array(1700 * 3), 3);
  const colors = new T.BufferAttribute(new Float32Array(1700 * 3), 3);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", positions);
  geometry.setAttribute("color", colors);
  for (let i = 0; i < positions.count; i++) {
    const x = rand() * 26 - 13;
    const z = rand() * 18;
    positions.setXYZ(i, x, 0.021, z);
  }
  const flakes = new T.Points(
    geometry,
    new T.PointsMaterial({
      map: starMap,
      vertexColors: true,
      transparent: true,
      blending: T.AdditiveBlending,
      size: 0.055,
      depthWrite: false,
    }),
  );
  function update(time: number) {
    for (let i = 0; i < positions.count; i++) {
      const pulse = Math.max(0, Math.cos(time * 2.15 + i * 202.713)) ** 8;
      colors.setXYZ(i, pulse * 1.45, pulse * 1.68, pulse * 2.13);
    }
    colors.needsUpdate = true;
  }
  return { canvas, flakes, update };
}
