import * as T from "three";
import { painting, rng, turn } from "./workshop";

// A single field of slowly rising gold dust. The copper rim of the orrery
// and the painted circle on the belfry floor are the two sources.
export function magicDust(root: T.Group, inTower: boolean) {
  const rand = rng(5180);
  const map = painting(64, 64, (ctx) => {
    const radial = ctx.createRadialGradient(32, 32, 1, 32, 32, 31);
    radial.addColorStop(0, "#ffffff");
    radial.addColorStop(0.25, "#fff9c6eb");
    radial.addColorStop(0.31, "#ffde89a6");
    radial.addColorStop(0.54, "#ffdb6c42");
    radial.addColorStop(1, "#ffca5700");
    ctx.fillStyle = radial;
    ctx.fillRect(0, 0, 64, 64);
  });
  const count = 248;
  const seeds = Array.from({ length: count }, () => ({
    phase: rand(),
    angle: rand() * turn,
    speed: 0.084 + rand() * 0.137,
    reach: rand() < 0.69 ? 0.9 + rand() * 0.117 : rand(),
    strength: 0.71 + rand() * 0.83,
  }));
  const coords = new T.BufferAttribute(new Float32Array(count * 3), 3).setUsage(
    T.DynamicDrawUsage,
  );
  const colors = new T.BufferAttribute(new Float32Array(count * 3), 3).setUsage(
    T.DynamicDrawUsage,
  );
  const dust = new T.BufferGeometry();
  dust.setAttribute("position", coords);
  dust.setAttribute("color", colors);
  const field = new T.Points(
    dust,
    new T.PointsMaterial({
      map,
      vertexColors: true,
      transparent: true,
      opacity: 0.93,
      depthWrite: false,
      size: 0.088,
      blending: T.AdditiveBlending,
    }),
  );
  field.frustumCulled = false;
  root.add(field);
  return (time: number) => {
    for (let i = 0; i < count; i++) {
      const seed = seeds[i];
      const rise = (seed.phase + time * seed.speed) % 1;
      const t = seed.angle + time * 0.093;
      const radius = seed.reach * 3.13 + rise * 0.14 * Math.sin(7 * t);
      const y = inTower ? 0.034 + 2.348 * rise ** 3 : 0.746 + 4.815 * rise;
      const z = radius * Math.cos(t) + (inTower ? 1.29 : -3);
      coords.setXYZ(i, radius * Math.sin(t), y, z);
      const strength =
        seed.strength *
        Math.sin(Math.PI * rise) *
        (0.84 + 0.36 * Math.cos(4 * time + seed.angle * 3));
      colors.setXYZ(i, 4.6 * strength, 2.84 * strength, 0.751 * strength);
    }
    coords.needsUpdate = true;
    colors.needsUpdate = true;
  };
}
