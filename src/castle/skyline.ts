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

export function skyline() {
  const root = new Group();
  const set = new Scenery();
  for (const [id, room] of Object.entries(chambers)) {
    const hall = id === "hall";
    const base = hall ? 16.52 : 8.23;
    const radius = hall ? 10.83 : 10.4;
    set.frame.makeTranslation(room.x, 0, room.z);
    if (hall) {
      set.put(band, stone, 0, 1.92, 0, 10.42, 4, 10.42);
    }
    set.put(rim, bronze, 0, base - 0.19, 0, radius, 0.33, radius);
    set.put(rim, snow, 0, base + 0.07, 0, radius + 0.06, 0.24, radius + 0.06);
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
    turret(set, 0, base + 5.33, 0, 1.83, hall ? 6.24 : 2.81);
  }
  set.frame.identity();
  for (const s of [-1, 1]) {
    turret(set, s * 15.46, 0, 17.92, 2.13, 13.4);
    turret(set, s * 34.7, 0, -13.02, 2.56, 10.8);
    for (let i = 0; i <= 6; i++) {
      const x = s * (16.9 + i * 3.06);
      set.put(cube, stone, x, 3.52, -12.61, 3.12, 7.05, 1.25);
      set.put(cube, snow, x, 7.1, -12.61, 3.14, 0.21, 1.42);
      set.put(cube, ivory, x, 3.15, -11.92, 0.48, 6.28, 0.51);
      set.put(cube, lamp, x + s * 1.46, 4.52, -11.95, 0.92, 2.1, 0.11);
      set.put(cube, bronze, x + s * 1.46, 4.52, -11.84, 0.07, 2.1, 0.1);
    }
  }
  set.bake(root);
  return root;
}
