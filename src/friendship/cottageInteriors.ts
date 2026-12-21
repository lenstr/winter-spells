import * as T from "three";
import {
  ball,
  bar,
  block,
  curve,
  cylinder,
  group,
  lit,
  panel,
  radial,
  ring,
  star,
  surface,
  turn,
} from "../rooms/workshop";
import { cottageHalfDepth, cottageHalfWidth, tables } from "./cottagePlan";

const navy = surface(0x1d2650);
const oak = surface(0x6c382d);
const maple = surface(0xc87841);
const cloth = surface(0xa63654);
const china = surface(0xffefd7);
const honey = surface(0xf4a43c);
const teal = surface(0x287a8a);
const starlight = lit(0xa7fbff, 1.65);
const caramel = lit(0xffac47, 2.4);
const warm = radial(0xffb05c, 0.39);
const contact = radial(0x170b2a, 0.79, true);
const bookColors = [cloth, honey, navy, teal, maple];

function teapot(parent: T.Group, gold: T.Material) {
  ball(parent, china, 0, 0.245, 0, 0.31, 0.216, 0.297);
  curve(
    parent,
    china,
    [
      [0.15, 0.2, 0],
      [0.39, 0.2, 0],
      [0.49, 0.38, 0],
      [0.55, 0.43, 0],
    ],
    0.064,
    9,
  );
  ring(parent, gold, -0.293, 0.26, 0, 0.159, 0.035);
  ring(parent, gold, 0, 0.21, 0, 0.3, 0.017, true, 16);
  cylinder(parent, teal, 0, 0.45, 0, 0.088, 0.2, 0.064);
  ball(parent, gold, 0, 0.515, 0, 0.062);
  star(parent, gold, 0, 0.31, 0.285, 0.082, 5);
  for (const sign of [-1, 1]) {
    const cup = group(parent, sign * 0.367, 0, 0.465);
    cylinder(cup, teal, 0, 0.015, 0, 0.217, 0.15, 0.03);
    cylinder(cup, china, 0, 0.139, 0, 0.145, 0.093, 0.209);
    cylinder(cup, oak, 0, 0.246, 0, 0.123, 0.124, 0.008);
    ring(cup, gold, sign * 0.148, 0.155, 0, 0.064, 0.019);
  }
}

function pastries(parent: T.Group, gold: T.Material) {
  for (let tier = 0; tier < 2; tier++) {
    const radius = 0.744 - tier * 0.26;
    const plate = group(parent, 0, 0.126 + tier * 0.396, 0);
    cylinder(plate, gold, 0, -0.1, 0, 0.07, 0.108, 0.22, 10);
    cylinder(plate, china, 0, 0, 0, radius, radius - 0.076, 0.074, 20);
    ring(plate, gold, 0, 0.037, 0, radius, 0.022, true, 20);
    const count = tier === 0 ? 8 : 5;
    for (let i = 0; i < count; i++) {
      const slice = group(plate);
      slice.rotation.y = (turn * i) / count;
      const bun = group(slice, 0, 0.16, radius - 0.196);
      ball(bun, honey, 0, 0, 0, 0.18, 0.127, 0.18);
      ball(bun, china, 0, 0.071, 0, 0.164, 0.091, 0.155);
      ball(bun, cloth, 0, 0.157, 0, 0.052);
    }
  }
  cylinder(parent, gold, 0, 0.584, 0, 0.027, 0.033, 0.846);
  star(parent, caramel, 0, 1.034, 0, 0.15, 5);
}

function hearth(parent: T.Group, gold: T.Material) {
  block(parent, oak, 0, 1.85, 0, 2.4, 3.74, 0.58);
  block(parent, maple, 0, 1.856, 0.1, 2.62, 0.19, 0.86);
  block(parent, navy, 0, 0.932, 0.318, 1.58, 1.47, 0.1);
  block(parent, gold, 0, 0.203, 0.329, 1.91, 0.085, 0.38);
  for (const side of [-1, 1]) {
    block(parent, maple, side, 0.87, 0.32, 0.28, 1.79, 0.3);
    block(parent, honey, side, 1.63, 0.32, 0.34, 0.17, 0.35);
  }
  // An ember coral warms the stove under water.
  for (let i = -3; i <= 3; i++) {
    const height = 0.6 + 0.53 * Math.cos(i * 1.5) ** 2;
    const coal = group(parent, i * 0.2, 0.25, 0.43);
    coal.rotation.z = -i * 0.051;
    ball(
      coal,
      i % 2 ? honey : caramel,
      0,
      height / 2,
      0,
      0.12,
      height / 2,
      0.09,
    );
  }
  panel(parent, warm, 0, 0.84, 0.59, 3.85, 2.81);
  ring(parent, gold, 0, 2.81, 0.31, 0.7, 0.086);
  ball(parent, teal, 0, 2.81, 0.31, 0.69, 0.69, 0.13);
  const emblem = group(parent, -0.032, 2.52, 0.44);
  teapot(emblem, gold);
  for (const sign of [-1, 1]) {
    const shelf = group(parent, sign * 2.51, 0, -0.115);
    block(shelf, oak, 0, 1.64, 0, 2.07, 3.26, 0.276);
    for (let level = 0; level < 4; level++) {
      const row = group(shelf, 0, 0.62 + 0.73 * level, 0.244);
      block(row, maple, 0, 0, 0, 2.14, 0.093, 0.422);
      for (let i = -1; i <= 1; i++) {
        const glass = group(row, 0.61 * i, 0.05, 0.043);
        cylinder(
          glass,
          bookColors[(i + level + 2) % 5],
          0,
          0.211,
          0,
          0.201,
          0.194,
          0.42,
          10,
        );
        cylinder(glass, gold, 0, 0.446, 0, 0.157, 0.214, 0.064, 10);
        ball(glass, china, 0, 0.214, 0.186, 0.107, 0.132, 0.025);
      }
    }
  }
}

function telescope(parent: T.Group, gold: T.Material) {
  for (let i = 0; i < 3; i++) {
    const angle = (turn * i) / 3;
    bar(
      parent,
      oak,
      [0.68 * Math.sin(angle), 0, 0.68 * Math.cos(angle)],
      [0, 1.45, 0],
      0.059,
    );
  }
  ball(parent, gold, 0, 1.475, 0, 0.154);
  const tube = group(parent, 0, 1.64, 0);
  tube.rotation.set(0, 0.68, 0.97);
  cylinder(tube, navy, 0, 0, 0, 0.193, 0.142, 1.72, 16);
  cylinder(tube, gold, 0, 0.91, 0, 0.24, 0.226, 0.24);
  cylinder(tube, gold, 0, -0.94, 0, 0.113, 0.113, 0.193);
  ball(tube, starlight, 0, 1.03, 0, 0.216, 0.06, 0.216);
  for (const h of [-0.78, -0.24, 0.26, 0.68]) {
    cylinder(tube, gold, 0, h, 0, 0.2 + h * 0.031, 0.2 + h * 0.031, 0.08);
  }
}

function orrery(parent: T.Group, gold: T.Material) {
  cylinder(parent, gold, 0, 0.12, 0, 0.22, 0.47, 0.21);
  cylinder(parent, gold, 0, 0.53, 0, 0.035, 0.058, 0.69);
  const model = group(parent, 0, 0.88, 0);
  ball(model, caramel, 0, 0, 0, 0.252);
  panel(model, warm, 0, 0, 0.29, 1.48, 1.48);
  for (let i = 0; i < 3; i++) {
    const orbit = group(model);
    orbit.rotation.set(0.69 + i * 0.21, 0.186 * i, 1.15 * i);
    const radius = 0.448 + i * 0.165;
    ring(orbit, gold, 0, 0, 0, radius, 0.019, false, 28);
    ball(orbit, [teal, cloth, starlight][i], radius, 0, 0, 0.107 + i * 0.023);
  }
}

function starChart(parent: T.Group, gold: T.Material) {
  block(parent, navy, 0, 2.52, -0.095, 4.12, 3.75, 0.21);
  for (const r of [0.733, 1.496, 1.613]) {
    ring(parent, gold, 0, 2.54, 0.05, r, 0.024);
  }
  for (let i = 0; i < 27; i++) {
    const a = i * 2.4;
    const r = 0.34 + 1.002 * (i / 27);
    const x = Math.sin(a) * r;
    const y = 2.54 + Math.cos(a) * r;
    star(
      parent,
      i % 3 ? starlight : caramel,
      x,
      y,
      0.062,
      i % 3 ? 0.049 : 0.104,
      4,
    );
  }
  star(parent, gold, 0, 2.54, 0.072, 0.48);
  block(parent, oak, 0, 0.45, 0, 2.46, 0.88, 0.83);
  block(parent, maple, 0, 0.88, 0, 2.57, 0.16, 0.93);
  for (const side of [-1, 1]) {
    const shelf = group(parent, side * 2.91, 0, -0.098);
    block(shelf, oak, 0, 1.862, 0, 1.53, 3.724, 0.35);
    for (let j = 0; j < 5; j++) {
      const row = group(shelf, 0, 0.414 + j * 0.704, 0.204);
      block(row, maple, 0, 0, 0, 1.55, 0.071, 0.42);
      for (let i = 0; i < 7; i++) {
        const x = (i - 3) * 0.188;
        const h = 0.514 + 0.093 * Math.sin(i * 4.72 - j);
        block(
          row,
          bookColors[(i + 2 * j) % 5],
          x,
          0.04 + h / 2,
          0,
          0.168,
          h,
          0.31,
        );
        block(row, gold, x, 0.138, 0.16, 0.132, 0.037, 0.02);
      }
    }
  }
}

export function furnishCottage(home: T.Group, tea: boolean, gold: T.Material) {
  const tile = tea ? cloth : navy;
  for (let i = -8; i <= 8; i++) {
    block(
      home,
      i % 2 ? maple : oak,
      i * 0.465,
      0.007,
      0,
      0.461,
      0.059,
      cottageHalfDepth * 2,
    );
  }
  cylinder(home, tile, 0, 0.044, 0, 2.16, 2.16, 0.014, 48);
  for (const radius of [1.71, 2.018]) {
    ring(home, gold, 0, 0.053, 0, radius, 0.022, true);
  }
  const rug = group(home, 0, 0.058, 0);
  rug.rotation.x = -Math.PI / 2;
  rug.scale.z = 0.025;
  star(rug, honey, 0, 0, 0, 1.58, tea ? 6 : 8);
  const back = group(home, 0, 0, 0.39 - cottageHalfDepth);
  if (tea) {
    hearth(back, gold);
  } else {
    starChart(back, gold);
  }
  for (const [i, table] of tables.entries()) {
    const stand = group(home, table.x, 0, table.z);
    panel(stand, contact, 0, 0.05, 0, 2.79, 2.41).rotation.x = -Math.PI / 2;
    cylinder(stand, oak, 0, 0.11, 0, 0.38, 0.61, 0.18);
    cylinder(stand, maple, 0, 0.54, 0, 0.21, 0.16, 0.83);
    cylinder(stand, oak, 0, 1.006, 0, table.radius, table.radius, 0.115, 24);
    ring(stand, gold, 0, 1.052, 0, table.radius, 0.024, true, 24);
    const display = tea ? [teapot, pastries] : [telescope, orrery];
    display[i](group(stand, 0, 1.068, 0), gold);
  }
  for (const x of [-cottageHalfWidth + 0.29, cottageHalfWidth - 0.29]) {
    for (const z of [-3.46, 0, 3.46]) {
      block(home, oak, x, 2.52, z, 0.23, 5.04, 0.22);
      block(home, gold, x, 3.63, z, 0.25, 0.071, 0.244);
    }
  }
}
