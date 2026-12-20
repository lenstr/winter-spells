import { CylinderGeometry, Group } from "three";
import {
  Scenery,
  bronze,
  candle,
  cube,
  gold,
  ivory,
  lamp,
  masonry,
  rod,
  snow,
  standard,
  star,
  tau,
  vec,
} from "../art";
import { chambers } from "../land";
import type { Details } from "./details";
import { cupola } from "./roofs";
import { paint } from "./stonework";

const slate = standard(0x293870, 0.54, 0.2);
const slateTiles = masonry(6, 3, 0x6979aa);
const stone = masonry(6, 2.1, 0xc0adbd);
const rim = new CylinderGeometry(1, 1, 1, 36, 1, true);
const band = new CylinderGeometry(1, 1, 1, 36);
const spire = new CylinderGeometry(0.07, 1, 1, 24);
const top = new CylinderGeometry(0.14, 1, 1, 12, 1, true);
const frost = new CylinderGeometry(0.54, 1, 1, 12, 1, true);

function turret(
  set: Scenery,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
) {
  set.put(band, stone, x, y + h / 2, z, r, h, r);
  set.put(band, bronze, x, y + h - 0.64, z, r * 1.04, 0.13, r * 1.04);
  set.put(band, ivory, x, y + h - 0.23, z, r * 1.17, 0.34, r * 1.17);
  set.put(band, snow, x, y + h, z, r * 1.21, 0.15, r * 1.21);
  for (let i = 0; i < 8; i++) {
    const a = (tau * i) / 8;
    const dx = Math.sin(a) * r;
    const dz = Math.cos(a) * r;
    set.put(
      cube,
      bronze,
      x + dx,
      y + h - 1.6,
      z + dz,
      0.41 * r,
      1.22,
      0.12,
      0,
      a,
    );
    set.put(
      cube,
      lamp,
      x + dx * 1.034,
      y + h - 1.61,
      z + dz * 1.034,
      0.29 * r,
      0.96,
      0.108,
      0,
      a,
    );
  }
  set.put(
    spire,
    slateTiles,
    x,
    y + h + 1.77 * r,
    z,
    1.22 * r,
    3.54 * r,
    1.22 * r,
  );
  set.put(spire, snow, x, y + h + 2.9 * r, z, 0.53 * r, 1.46 * r, 0.53 * r);
  set.put(rod, gold, x, y + h + 3.99 * r, z, 0.043, 1.84 * r, 0.043);
  set.put(star, candle, x, y + h + 4.4 * r, z, 0.31 * r, 0.45 * r, 0.13);
}

// Full room interiors are culled behind the courtyard galleries. These
// load-bearing piers and arches must remain in the exterior silhouette.
export function rotundas(d: Details) {
  const { m, p } = d;
  for (const room of [chambers.stars, chambers.bells]) {
    const observatory = room === chambers.stars;
    const stone = observatory ? p.pale : p.wall;
    m.local(room.x, 0, room.z, 0, () => {
      m.taper(p.shadow, -0.43, -0.028, 10.43, 10.31, 12, 0.67, 1, true);
      m.taper(stone, 7.63, 8.17, 10.1, 10.39, 12);
      for (let i = 0; i < 12; i++) {
        const angle = (i * Math.PI) / 6;
        m.local(0, 0, 0, angle, () => {
          m.local(0, 0, 9.78, 0, () => {
            d.vault(stone, 4.18, 3.04, 0.33, 4.41, 0, 0.24, 5);
            d.vault(p.gold, 4.21, 3.05, 0.071, 4.42, 0.24, 0.054, 5);
            d.sparkle(0, 7.56, 0.34, 0.26, true);
          });
        });
        m.local(0, 0, 0, angle + Math.PI / 12, () => {
          m.block(stone, 0, 4.01, 10.062, 0.91, 8.21, 0.85, 0.68, 0.98);
          m.block(p.shadow, 0, 0.59, 10.088, 1.28, 1.29, 1.06, 0.73, 1);
          m.block(p.moulding, 0, 4.32, 10.046, 1.27, 0.34, 1.12);
          m.block(p.gold, 0, 4.08, 10.046, 1.14, 0.092, 1.02);
        });
      }
      if (observatory) {
        const copper = paint(p.roof.material, 0x275272, p.roof.tile);
        m.local(0, 8.21, 0, 0, () => cupola(d, 10.4, 6.11, copper));
      }
    });
  }
}

export function skyline() {
  const root = new Group();
  const set = new Scenery();
  for (const room of [chambers.stars, chambers.bells]) {
    const base = 8.23;
    const radius = 10.4;
    set.frame.makeTranslation(room.x, 0, room.z);
    set.put(rim, bronze, 0, base - 0.19, 0, radius, 0.33, radius);
    set.put(rim, snow, 0, base + 0.07, 0, radius + 0.06, 0.24, radius + 0.06);
    if (room === chambers.stars) {
      turret(set, 0, base + 5.86, 0, 1.83, 2.81);
      continue;
    }
    set.put(
      top,
      slate,
      0,
      base + 3.14,
      0,
      radius,
      6.32,
      radius,
      0,
      Math.PI / 12,
    );
    set.put(
      frost,
      snow,
      0,
      base + 4.84,
      0,
      radius * 0.56,
      2.02,
      radius * 0.56,
      0,
      Math.PI / 12,
    );
    for (let i = 0; i < 12; i++) {
      const a = (i * tau) / 12 + Math.PI / 12;
      const dx = Math.sin(a),
        dz = Math.cos(a);
      set.beam(
        vec(1.43 * dx, base + 6.32, 1.43 * dz),
        vec(radius * dx, base + 0.13, radius * dz),
        0.081,
        gold,
      );
      set.put(
        cube,
        slate,
        8.52 * dx,
        base + 0.81,
        8.52 * dz,
        1.44,
        1.76,
        1.28,
        0,
        a,
      );
      set.put(
        cube,
        lamp,
        9.21 * dx,
        base + 0.83,
        9.21 * dz,
        0.81,
        1.15,
        0.14,
        0,
        a,
      );
      set.put(
        cube,
        bronze,
        9.32 * dx,
        base + 0.83,
        9.32 * dz,
        0.07,
        1.15,
        0.08,
        0,
        a,
      );
      set.put(spire, snow, 8.51 * dx, base + 2.24, 8.51 * dz, 1.17, 1.23, 1.17);
    }
    turret(set, 0, base + 5.33, 0, 1.83, 2.81);
  }
  // Terminate the two occupied courtyard arcades at the south gate.
  set.frame.identity();
  for (const side of [-1, 1]) {
    turret(set, side * 15.46, 0, 17.92, 2.13, 13.4);
  }
  set.bake(root);
  return root;
}
