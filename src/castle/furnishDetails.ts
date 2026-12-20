import * as T from "three";
import { block as rounded } from "../art";
import { candle, lantern } from "../rooms/decor";
import { palette, type Palette } from "../rooms/materials";
import {
  bake,
  ball,
  bar,
  block,
  cylinder,
  group,
  lit,
  mesh,
  panel,
  ring,
  star,
  surface,
  turn,
} from "../rooms/workshop";

let shared: Palette | undefined;
export const crimson = surface(0xb13638);
export const peacock = surface(0x146278);
export const parchment = surface(0xffedc6);
export const grape = surface(0x69365e);
export const amber = surface(0xf79c39);
export const goldLight = lit(0xffc15c, 2.4);
export const mint = lit(0x67ffe0, 1.7);
export const leafy = surface(0x5ca14b);

export type Motion = (time: number, magic: number) => void;

export function studio(room: T.Group) {
  const p = (shared ??= palette());
  const fixed = group(room);
  const motions: Motion[] = [];
  return { room, fixed, p, motions };
}

export type Studio = ReturnType<typeof studio>;

// Keep brasswork and wood grain, but batch all the different colours of
// enamel, cloth and paper. Each moving assembly gets its own pivot.
const dye = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.67 });
const enamel = new T.MeshBasicMaterial({ vertexColors: true });

export function finish(root: T.Group) {
  bake(root, undefined, (mat) => {
    if (mat.map || mat.transparent || mat.metalness > 0) {
      return { material: mat };
    }
    const material = mat instanceof T.MeshBasicMaterial ? enamel : dye;
    return { material, tint: mat.color };
  });
}

export function pad(
  parent: T.Group,
  material: T.Material,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) {
  const cushion = mesh(parent, rounded, material, x, y, z);
  cushion.scale.set(w, h, d);
  return cushion;
}

export function rug(
  { fixed, p }: Studio,
  x: number,
  z: number,
  radius: number,
  fabric: T.Material,
) {
  const mat = group(fixed, x, 0.038, z);
  cylinder(mat, fabric, 0, 0, 0, radius, radius, 0.025, 48);
  for (const fraction of [0.74, 0.91, 0.97]) {
    ring(mat, p.gold, 0, 0.013, 0, radius * fraction, 0.013, true);
  }
  for (let i = 0; i < 24; i++) {
    const motif = group(mat);
    motif.rotation.y = (turn * i) / 24;
    block(
      motif,
      p.wax,
      0,
      0.015,
      0.82 * radius,
      0.084 * radius,
      0.008,
      0.084 * radius,
    ).rotation.y = Math.PI / 4;
  }
}

export function lamps(
  { fixed, p }: Studio,
  x: number,
  z: number,
  ceiling: number,
) {
  for (const side of [-1, 1]) {
    const height = ceiling - 2.42;
    bar(
      fixed,
      p.iron,
      [side * x, height + 0.97, z],
      [side * x, ceiling, z],
      0.023,
    );
    lantern(fixed, p, side * x, height, z, 1.04);
  }
}

// Local +Z points towards the reader, and y=0 is the writing surface.
export function desk(
  { fixed, p }: Studio,
  x: number,
  z: number,
  yaw: number,
  width: number,
) {
  const table = group(fixed, x, 1.07, z);
  table.rotation.y = yaw;
  panel(table, p.shade, 0, -1.03, 0, width + 0.6, 2.3).rotation.x =
    -Math.PI / 2;
  block(table, p.wood, 0, -0.072, 0, width, 0.144, 1.24);
  block(table, p.gold, 0, -0.144, 0, width - 0.032, 0.034, 1.21);
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      const leg = group(table, side * (width / 2 - 0.2), 0, end * 0.422);
      cylinder(leg, p.wood, 0, -0.61, 0, 0.12, 0.073, 0.89, 8);
      for (const y of [-0.98, -0.4]) {
        cylinder(leg, p.brass, 0, y, 0, 0.14, 0.15, 0.092, 8);
      }
    }
    const drawer = group(table, (side * width) / 4, -0.304, 0);
    block(drawer, p.dark, 0, 0, 0, width / 2 - 0.2, 0.311, 0.92);
    block(drawer, p.wood, 0, 0, 0.473, width / 2 - 0.276, 0.23, 0.045);
    ball(drawer, p.gold, 0, 0, 0.56, 0.066);
  }
  candle(table, p, 0.384 * width, 0.012, -0.356, 0.37);
  return table;
}

export function chair(
  { fixed, p }: Studio,
  x: number,
  z: number,
  angle: number,
  cloth: T.Material,
) {
  const seat = group(fixed, x, 0, z);
  seat.rotation.y = angle;
  panel(seat, p.shade, 0, 0.064, 0, 2.35, 1.73).rotation.x = -Math.PI / 2;
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      cylinder(
        seat,
        p.dark,
        side * 0.43,
        0.24,
        end * 0.361,
        0.104,
        0.062,
        0.46,
        8,
      );
    }
    pad(seat, cloth, side * 0.574, 0.74, 0, 0.24, 0.63, 1.18);
    ball(seat, p.gold, side * 0.574, 0.916, 0.572, 0.059);
  }
  pad(seat, p.dark, 0, 0.43, 0, 1.17, 0.24, 1.13);
  pad(seat, cloth, 0, 0.644, 0, 1.04, 0.248, 1.066);
  pad(seat, cloth, 0, 1.13, -0.478, 1.154, 1.33, 0.28).rotation.x = -0.124;
  for (let i = 0; i < 3; i++) {
    for (const side of [-1, 1]) {
      ball(
        seat,
        p.gold,
        side * 0.241,
        0.97 + i * 0.287,
        -0.296 - i * 0.035,
        0.034,
      );
    }
  }
  pad(seat, p.wax, 0, 0.934, -0.14, 0.661, 0.394, 0.22).rotation.x = -0.26;
  star(seat, p.brass, 0, 0.941, -0.024, 0.15, 4);
}

export function ink(parent: T.Group, p: Palette, x: number, z: number) {
  const inkwell = group(parent, x, 0, z);
  cylinder(inkwell, p.midnight, 0, 0.086, 0, 0.099, 0.128, 0.17, 10);
  ring(inkwell, p.gold, 0, 0.18, 0, 0.079, 0.02, true);
  bar(inkwell, p.gold, [0, 0.154, 0], [-0.32, 0.94, 0], 0.013);
  for (let i = 0; i < 9; i++) {
    const feather = group(inkwell, -0.125 - 0.021 * i, 0.466 + 0.052 * i, 0);
    feather.rotation.z = 0.38;
    for (const side of [-1, 1]) {
      const width = 0.025 + 0.022 * Math.sin((Math.PI * i) / 8);
      ball(
        feather,
        parchment,
        side * width,
        0,
        0,
        width,
        0.07,
        0.012,
      ).rotation.z = -side * 0.432;
    }
  }
}

export function books(
  parent: T.Group,
  p: Palette,
  x: number,
  y: number,
  z: number,
) {
  for (const [i, cloth] of [crimson, peacock, grape].entries()) {
    const book = group(parent, x, y + 0.073 + i * 0.145, z);
    book.rotation.y = Math.sin(i * 12.98 + 3.46) * 0.43;
    block(book, p.wax, 0, 0, 0, 0.627, 0.11, 0.44);
    block(book, cloth, 0, 0, 0.225, 0.654, 0.142, 0.044);
    for (const side of [-1, 1]) {
      block(book, cloth, 0, side * 0.064, 0, 0.664, 0.017, 0.479);
      block(book, p.gold, side * 0.236, 0, 0.249, 0.025, 0.14, 0.012);
    }
  }
}
