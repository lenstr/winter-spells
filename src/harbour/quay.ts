import * as T from "three";
import { inscription } from "../academic/gallery";
import { markLantern } from "../lanterns";
import {
  ball,
  bar,
  block,
  curve,
  cylinder,
  group,
  mesh,
  panel,
  turn,
} from "../rooms/workshop";
import type { Paint } from "../rail/villageCraft";
import { benches, harbourLights, beaconFoot } from "./quayPlan";
import { bazaar, coralGarden } from "./quayFestival";

export { quayObstacles } from "./quayPlan";

function rearWindows(root: T.Group, p: Paint) {
  const face = new T.Shape([
    new T.Vector2(-3.48, 0),
    new T.Vector2(0, 2.45),
    new T.Vector2(3.48, 0),
  ]);
  const shape = new T.ShapeGeometry(face);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const index = i + (side > 0 ? 1 : 0);
      const height = 8 + 2 * (index % 3);
      const x = 19.72 + 0.35 * Math.cos(i * 3) + 6.06;
      const rear = group(root, x * side, 0, -14.5 + 6.6 * i);
      rear.rotation.y = (side * Math.PI) / 2;
      rear.scale.x = 0.94;
      mesh(rear, shape, p.walls[index % p.walls.length], 0, height, 0);
      block(rear, p.pale, 0, height, 0.07, 7, 0.27, 0.2);
      cylinder(
        rear,
        p.brass,
        0,
        height + 0.99,
        0.07,
        0.67,
        0.67,
        0.16,
        12,
      ).rotation.x = Math.PI / 2;
      cylinder(
        rear,
        p.light,
        0,
        height + 0.99,
        0.17,
        0.49,
        0.49,
        0.12,
        12,
      ).rotation.x = Math.PI / 2;
      for (const sign of [-1, 1]) {
        const offset = sign * 1.74;
        block(rear, p.pale, sign * 3.34, height / 2, 0.04, 0.2, height, 0.15);
        for (const y of [2.4, height - 1.82]) {
          block(rear, p.iron, offset, y, 0.05, 1.52, 2.21, 0.19);
          panel(rear, p.light, offset, y, 0.158, 1.19, 1.9);
          panel(rear, p.wood, offset, y, 0.18, 0.124, 1.96);
          panel(rear, p.wood, offset, y + 0.26, 0.195, 1.19, 0.11);
          block(rear, p.pale, offset, y - 1.19, 0.18, 1.95, 0.2, 0.51);
        }
      }
    }
  }
}

function lamp(parent: T.Group, p: Paint, x: number, z: number) {
  const root = group(parent, x, 0, z);
  cylinder(root, p.stone, 0, 0.26, 0, 0.32, 0.46, 0.52, 8);
  cylinder(root, p.iron, 0, 2.29, 0, 0.1, 0.2, 3.67, 8);
  for (const y of [0.6, 3.78]) {
    cylinder(root, p.brass, 0, y, 0, 0.24, 0.24, 0.22, 8);
  }
  cylinder(root, p.iron, 0, 4.16, 0, 0.48, 0.23, 0.29, 6);
  const bulb = cylinder(root, p.lamp, 0, 4.78, 0, 0.44, 0.35, 0.97, 6);
  cylinder(root, p.iron, 0, 5.49, 0, 0.08, 0.59, 0.56, 6);
  for (let i = 0; i < 4; i++) {
    const post = group(root);
    post.rotation.y = (turn * i) / 4;
    block(post, p.iron, 0, 4.8, 0.38, 0.066, 1.05, 0.066);
  }
  ball(root, p.brass, 0, 5.89, 0, 0.15);
  markLantern(bulb, panel(root, p.halo, 0, 4.77, 0.36, 3.83, 3.83));
}

function railing(
  parent: T.Group,
  p: Paint,
  x1: number,
  z1: number,
  x2: number,
  z2: number,
  bays: number,
) {
  const stepX = (x2 - x1) / bays;
  const stepZ = (z2 - z1) / bays;
  for (let i = 0; i <= bays; i++) {
    const x = x1 + stepX * i;
    const z = z1 + stepZ * i;
    cylinder(parent, p.wood, x, -0.01, z, 0.18, 0.22, 2.08, 8);
    cylinder(parent, p.brass, x, 1.01, z, 0.234, 0.226, 0.2, 8);
    cylinder(parent, p.iron, x, 0.65, z, 0.21, 0.21, 0.1, 8);
    if (i < bays) {
      curve(
        parent,
        p.iron,
        [
          [x, 0.83, z],
          [x + stepX / 2, 0.48, z + stepZ / 2],
          [x + stepX, 0.83, z + stepZ],
        ],
        0.049,
        6,
      );
    }
  }
}

function pier(root: T.Group, p: Paint, x: number, end: number, title: string) {
  const length = -25 - end;
  const count = Math.ceil(length / 0.55);
  const pitch = length / count;
  const timber = [p.wood, p.wood, p.wood, p.walls[1]];
  block(root, p.iron, x, -0.32, end + length / 2, 6, 0.46, length);
  for (let i = 0; i < count; i++) {
    const z = -25 - pitch * (i + 0.5);
    block(
      root,
      timber[i % timber.length],
      x,
      -0.135,
      z,
      6,
      0.25,
      pitch - 0.017,
    );
  }
  for (const side of [-1, 1]) {
    block(
      root,
      p.brass,
      x + side * 2.7,
      0,
      end + length / 2,
      0.087,
      0.046,
      length,
    );
    const post = group(root, x + side * 2.91, 0, -25.39);
    cylinder(post, p.wood, 0, 1.99, 0, 0.16, 0.21, 4.47, 8);
    cylinder(post, p.brass, 0, 4.23, 0, 0.24, 0.23, 0.16, 8);
    markLantern(ball(post, p.lamp, 0, 4.61, 0, 0.25));
    const stop = x < 0 ? -28.92 : side === 1 ? -40 : -47.71;
    railing(
      root,
      p,
      x + side * 2.96,
      -25.9,
      x + side * 2.96,
      stop,
      Math.round((-25.9 - stop) / 3.2),
    );
  }
  block(root, p.wood, x, 4.06, -25.39, 6.1, 0.24, 0.24);
  block(root, p.brass, x, 4.27, -25.39, 4.96, 0.99, 0.24);
  const sign = inscription(title);
  for (const side of [-1, 1]) {
    panel(root, sign, x, 4.27, -25.39 + 0.14 * side, 4.81, 0.86).rotation.y =
      side < 0 ? Math.PI : 0;
  }
}

function* promenade(fixed: T.Group, p: Paint, stones: T.Material) {
  block(fixed, p.stone, 0, -0.62, -6.5, 106, 1.14, 37);
  panel(fixed, stones, 0, -0.009, -6.5, 106, 37).rotation.x = -Math.PI / 2;
  yield;
  rearWindows(fixed, p);
  yield;
  for (const { x, z } of benches) {
    const bench = group(fixed, x, 0, z);
    for (const side of [-1, 1]) {
      block(bench, p.iron, side * 1.35, 0.32, 0, 0.18, 0.69, 1.1);
      block(bench, p.iron, side * 1.35, 1.05, 0.46, 0.15, 1.11, 0.18);
    }
    for (const offset of [-0.31, 0, 0.31]) {
      block(bench, p.wood, 0, 0.72, offset, 3.54, 0.16, 0.296);
    }
    for (const y of [1.06, 1.41]) {
      block(bench, p.wood, 0, y, 0.41, 3.54, 0.29, 0.17);
    }
    panel(bench, p.shadow, 0, 0.018, 0, 5.51, 2.44).rotation.x = -Math.PI / 2;
  }
  for (const { x, z } of harbourLights) {
    lamp(fixed, p, x, z);
  }
  yield;
  // The western promenade continues to the farms at z = -21.
  railing(fixed, p, -53, -17.48, -53, 11.93, 9);
  railing(fixed, p, 53, -24.83, 53, 11.93, 11);
  for (const edge of [-53, 53]) {
    railing(fixed, p, edge, 11.93, Math.sign(edge) * 24, 11.93, 9);
  }
  railing(fixed, p, -52.91, -24.88, -13.21, -24.88, 12);
  railing(fixed, p, -6.76, -24.88, 9.78, -24.88, 5);
  railing(fixed, p, 16.23, -24.88, 52.92, -24.88, 11);
  yield;
  pier(fixed, p, -10, -30, "Маяк");
  pier(fixed, p, 13, -48, "Морская прогулка");
  const { x, z } = beaconFoot;
  cylinder(fixed, p.stone, x, -0.65, z, 6, 6.17, 1.31, 48);
  cylinder(fixed, p.pale, x, -0.124, z, 6.07, 6.07, 0.21, 48);
  for (let i = 2; i <= 10; i++) {
    const a = (turn * i) / 12;
    const u = x + 6.01 * Math.sin(a);
    const v = z + 6.01 * Math.cos(a);
    cylinder(fixed, p.iron, u, 0.47, v, 0.081, 0.12, 1, 7);
    markLantern(ball(fixed, p.lamp, u, 1.06, v, 0.135));
    if (i < 10) {
      const b = (turn * (i + 1)) / 12;
      bar(
        fixed,
        p.brass,
        [u, 0.79, v],
        [x + 6.01 * Math.sin(b), 0.79, z + 6.01 * Math.cos(b)],
        0.044,
      );
    }
  }
}

export function* quay(
  root: T.Group,
  fixed: T.Group,
  p: Paint,
  stones: T.Material,
) {
  yield* promenade(fixed, p, stones);
  yield;
  const pearl = bazaar(root, fixed, p);
  yield;
  const glow = coralGarden(root, fixed, p);
  return (time: number) => {
    pearl(time);
    glow(time);
  };
}
