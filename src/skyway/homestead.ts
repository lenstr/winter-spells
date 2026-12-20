import type { Group, Material } from "three";
import {
  ball,
  bar,
  block,
  curve,
  cylinder,
  group,
  ring,
  star,
  surface,
} from "../rooms/workshop";
import type { Farm } from "./farmPlan";

const cedar = surface(0x814333);
const oak = surface(0xc38342);
const cream = surface(0xffefd0);
const honey = surface(0xffba39);
const crust = surface(0xbc5a22);
const plum = surface(0x792651);
const wool = surface(0x3983b5);
const crimson = surface(0xd83346);
const stripes = [crimson, surface(0x9357a9), surface(0x228982), wool];

function awning(stall: Group, cloth: Material) {
  for (const x of [-1.45, 1.45]) {
    block(stall, cedar, x, 2.28, 0, 0.21, 0.86, 0.21);
    block(stall, honey, x, 2.01, 0, 0.24, 0.07, 0.24);
    bar(stall, oak, [x, 1.96, 0], [x, 2.96, -1.02], 0.071);
  }
  block(stall, cedar, 0, 2.62, 0, 3.2, 0.14, 0.21);
  // Only the sloping top takes snow, leaving a striped scalloped edge.
  const roof = cloth.clone();
  roof.userData.snowRoof = true;
  const linen = cream.clone();
  linen.userData.snowRoof = true;
  for (let i = -4; i <= 4; i++) {
    const x = i * 0.354;
    const tint = i % 2 ? cream : cloth;
    block(
      stall,
      i % 2 ? linen : roof,
      x,
      2.88,
      -0.57,
      0.354,
      0.1,
      1.45,
    ).rotation.x = 0.3;
    block(stall, tint, x, 2.58, 0.1, 0.354, 0.18, 0.07);
    cylinder(stall, tint, x, 2.5, 0.1, 0.177, 0.177, 0.065, 10).rotation.x =
      Math.PI / 2;
  }
}

function bunting(stall: Group, side: number, cloth: Material) {
  const end = -side * 7.25;
  block(stall, cedar, end, 2.29, 0, 0.15, 0.79, 0.15);
  ball(stall, honey, end, 2.73, 0, 0.13);
  curve(
    stall,
    oak,
    [
      [-side * 1.45, 2.52, 0],
      [-side * 4.35, 2.08, 0],
      [end, 2.52, 0],
    ],
    0.026,
    10,
  );
  const colours = [cloth, honey, cream];
  for (let i = -3; i <= 3; i++) {
    const x = -side * (4.35 + i * 0.73);
    const distance = Math.abs(i / 4);
    const y = 1.82 + 0.44 * distance * distance * (2 - distance);
    const flag = cylinder(
      stall,
      colours[(i + 3) % 3],
      x,
      y,
      0,
      0.27,
      0,
      0.55,
      4,
    );
    flag.scale.z = 0.09;
    flag.rotation.z = -side * i * 0.07;
  }
}

function dairy(board: Group, cloth: Material) {
  const jug = group(board, 0.84, 0, 0);
  cylinder(jug, cream, 0, 0.25, 0, 0.24, 0.21, 0.5, 10);
  cylinder(jug, cream, 0, 0.59, 0, 0.135, 0.24, 0.18, 10);
  cylinder(jug, cream, 0, 0.73, 0, 0.17, 0.135, 0.1, 10);
  cylinder(jug, cloth, 0, 0.79, 0, 0.18, 0.18, 0.04, 10);
  ring(jug, cream, 0.236, 0.49, 0, 0.156, 0.036);
  cylinder(jug, cloth, 0, 0.33, 0, 0.238, 0.227, 0.18, 10);
  star(jug, cream, 0, 0.33, 0.237, 0.078, 4);
  for (const i of [0, 1]) {
    const x = 0.245 - i * 0.043;
    const y = 0.11 + 0.22 * i;
    cylinder(board, honey, x, y, 0, 0.29, 0.29, 0.22, 12);
    cylinder(board, crust, x, y, 0, 0.3, 0.3, 0.078, 12);
  }
}

function knitting(board: Group, cloth: Material) {
  const basket = group(board, 0.61, 0, 0);
  cylinder(basket, oak, 0, 0.18, 0, 0.46, 0.35, 0.36, 12).scale.z = 0.77;
  for (const y of [0.09, 0.32]) {
    const radius = 0.373 + y * 0.32;
    cylinder(basket, cedar, 0, y, 0, radius, radius, 0.055, 12).scale.z = 0.77;
  }
  const colours = [cream, cloth, honey];
  for (const [i, colour] of colours.entries()) {
    const yarn = group(basket, (i - 1) * 0.26, i === 1 ? 0.61 : 0.425, 0);
    ball(yarn, colour, 0, 0, 0, 0.2);
    for (const a of [-0.38, 0, 0.33]) {
      ring(yarn, colour, 0, 0, 0, 0.194, 0.019, true, 10).rotation.y = a + i;
    }
  }
  for (const side of [-1, 1]) {
    const x = 0.34 * side;
    bar(basket, cedar, [0, 0.1, -0.12], [x, 0.98, -0.12], 0.024);
    ball(basket, crimson, x, 0.98, -0.12, 0.063);
  }
}

function loaves(board: Group) {
  for (const i of [-1, 0, 1]) {
    const roll = group(board, -0.68, i ? 0.139 : 0.362, i * 0.146);
    ball(roll, crust, 0, 0, 0, 0.45, 0.157, 0.167);
    for (const stripe of [-1, 0, 1]) {
      ball(
        roll,
        honey,
        stripe * 0.18,
        stripe ? 0.09 : 0.105,
        0.067,
        0.031,
        0.071,
        0.078,
      ).rotation.z = -0.39;
    }
  }
}

function preserves(board: Group, cloth: Material) {
  for (const [i, filling] of [plum, crimson, honey].entries()) {
    const jar = group(board, -1.015 + i * 0.36, 0, 0);
    cylinder(jar, filling, 0, 0.18, 0, 0.158, 0.138, 0.36, 10);
    cylinder(jar, cream, 0, 0.185, 0, 0.156, 0.148, 0.135, 10);
    cylinder(jar, cloth, 0, 0.374, 0, 0.129, 0.181, 0.12, 8);
    cylinder(jar, honey, 0, 0.391, 0, 0.153, 0.153, 0.03, 8);
  }
}

// Use the first bay of the pasture fence, inside its original footprint.
// The front of the counter faces the path. Everything joins the farm bake.
export function farmStall(pen: Group, farm: Farm, side: number) {
  const stall = group(pen, -side * 13.05, 0, -8.49);
  stall.rotation.y = Math.PI;
  const cloth = stripes[farm.x % stripes.length];
  awning(stall, cloth);
  bunting(stall, side, cloth);
  block(stall, cedar, 0, 0.5, -0.31, 2.75, 1, 0.75);
  for (let i = -4; i <= 4; i++) {
    block(stall, oak, i * 0.283, 0.54, 0.068, 0.269, 0.82, 0.032);
  }
  block(stall, oak, 0, 1, -0.33, 2.76, 0.13, 0.92);
  block(stall, cloth, 0, 0.69, 0.132, 0.85, 0.76, 0.03);
  block(stall, cream, 0, 0.4, 0.149, 0.85, 0.042, 0.01);
  star(stall, honey, 0, 0.719, 0.151, 0.226);
  const board = group(stall, 0, 1.065, -0.31);
  if (farm.stock === "cow") {
    dairy(board, cloth);
  } else {
    knitting(board, cloth);
  }
  if (farm.mill) {
    loaves(board);
  } else {
    preserves(board, cloth);
  }
}
