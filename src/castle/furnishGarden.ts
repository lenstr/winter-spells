import * as T from "three";
import {
  ball,
  bar,
  block,
  curve,
  cylinder,
  group,
  mesh,
  painting,
  panel,
  ring,
  rng,
  star,
  surface,
  turn,
} from "../rooms/workshop";
import {
  amber,
  books,
  chair,
  crimson,
  desk,
  finish,
  goldLight,
  ink,
  lamps,
  leafy,
  mint,
  parchment,
  peacock,
  rug,
  type Studio,
} from "./furnishDetails";

function chart() {
  const rand = rng(1725);
  const map = painting(
    768,
    384,
    (ctx) => {
      ctx.fillStyle = "#11385c";
      ctx.fillRect(0, 0, 768, 384);
      for (let i = 0; i < 43; i++) {
        const x = rand() * 768;
        const y = rand() * 384;
        const scale = 7 + rand() ** 3 * 71;
        ctx.beginPath();
        for (let j = 0; j < 39; j++) {
          const a = (j * turn) / 39;
          const r = (0.6 + 0.54 * rand()) * scale;
          ctx.lineTo(x + r * Math.sin(a), y + 0.83 * r * Math.cos(a));
        }
        ctx.closePath();
        ctx.fillStyle = i % 3 ? "#447f75" : "#82a773";
        ctx.strokeStyle = "#ffe09b";
        ctx.lineWidth = 2;
        ctx.fill();
        ctx.stroke();
      }
      ctx.lineWidth = 1;
      ctx.strokeStyle = "#f1ca7994";
      for (let i = 0; i < 16; i++) {
        ctx.strokeRect(i * 48, 0, 48, 384);
        ctx.strokeRect(0, i * 24, 768, 24);
      }
      ctx.beginPath();
      ctx.strokeStyle = "#ffcc5e";
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 5]);
      ctx.moveTo(145, 276);
      ctx.bezierCurveTo(181, 141, 335, 316, 587, 107);
      ctx.stroke();
      ctx.setLineDash([]);
      for (const [x, y] of [
        [145, 276],
        [587, 107],
      ]) {
        ctx.beginPath();
        ctx.arc(x, y, 9, 0, turn);
        ctx.fillStyle = "#ab2c47";
        ctx.fill();
        ctx.stroke();
      }
    },
    "atlas-of-the-valley",
  );
  return new T.MeshBasicMaterial({ map });
}

export function atlas(studio: Studio) {
  const { p, fixed, room, motions } = studio;
  lamps(studio, 3.54, 0.135, 6.5);
  const page = chart();
  const earth = group(fixed, -3.11, 0, -3.5);
  rug(studio, -3.11, -3.5, 1.688, peacock);
  for (const [y, r, h] of [
    [0.149, 1.12, 0.212],
    [0.335, 0.731, 0.16],
    [0.942, 0.413, 0.324],
    [1.146, 0.221, 0.12],
  ]) {
    cylinder(earth, p.brass, 0, y, 0, r * 0.89, r, h, 24);
    ring(earth, p.gold, 0, y + h * 0.45, 0, r * 0.916, 0.023, true, 32);
  }
  cylinder(earth, p.wood, 0, 0.664, 0, 0.233, 0.608, 0.591);
  const frame = group(earth, 0, 2.27, 0);
  frame.rotation.z = -0.397;
  ring(frame, p.gold, 0, 0, 0, 1.212, 0.061, false, 48);
  ring(earth, p.brass, 0, 2.27, 0, 1.342, 0.059, true, 56);
  bar(frame, p.brass, [0, -1.34, 0], [0, 1.44, 0], 0.06);
  star(frame, goldLight, 0, 1.469, 0, 0.218);
  for (let i = 0; i < 16; i++) {
    const a = (turn * i) / 16;
    ball(
      frame,
      p.gold,
      Math.sin(a) * 1.21,
      Math.cos(a) * 1.21,
      0,
      i % 4 ? 0.071 : 0.105,
    );
  }
  const axis = group(room, -3.11, 2.27, -3.5);
  axis.rotation.z = frame.rotation.z;
  const globe = mesh(axis, new T.SphereGeometry(1.055, 40, 28), page, 0, 0, 0);
  let angle = 0;
  let previous = 0;
  motions.push((time, magic) => {
    angle += Math.min(0.1, time - previous) * magic * 4.84;
    globe.rotation.y = angle + time * 0.152;
    previous = time;
  });

  const table = desk(studio, 3.53, -3.31, -Math.PI / 2, 2.83);
  ink(table, p, -0.99, -0.307);
  panel(table, page, 0, 0.024, 0, 1.64, 0.816).rotation.x = -Math.PI / 2;
  for (const side of [-1, 1]) {
    bar(
      table,
      parchment,
      [side * 0.826, 0.065, -0.449],
      [side * 0.826, 0.065, 0.449],
      0.072,
    );
    bar(
      table,
      p.gold,
      [0.3, 0.37, 0],
      [0.299 + side * 0.193, 0.039, 0.242],
      0.021,
    );
  }
  const frameMap = group(fixed, 4.717, 2.954, -3.26);
  frameMap.rotation.y = -Math.PI / 2;
  block(frameMap, p.wood, 0, 0, 0, 4.22, 2.16, 0.121);
  panel(frameMap, page, 0, 0, 0.067, 3.98, 1.99);
  for (const side of [-1, 1]) {
    bar(
      frameMap,
      p.gold,
      [-2.08, side * 1.019, 0.083],
      [2.08, side * 1.019, 0.083],
      0.039,
    );
  }
  const stand = group(fixed, -3.54, 0, 3.86);
  cylinder(stand, p.wood, 0, 0.555, 0, 0.601, 0.721, 1.103);
  for (const y of [0.127, 0.889, 1.072]) {
    ring(stand, p.brass, 0, y, 0, 0.735 - 0.108 * y, 0.045, true, 20);
  }
  for (let i = 0; i < 9; i++) {
    const tube = group(stand, 0, 1.071, 0);
    tube.rotation.y = (i * turn) / 9;
    const h = 0.44 + 0.58 * (0.5 + 0.5 * Math.sin(i * 3.8));
    bar(tube, p.wax, [0.202, 0, 0], [0.664, h, 0], 0.112);
    bar(tube, crimson, [0.323, h * 0.262, 0], [0.362, h * 0.346, 0], 0.115);
    ring(tube, p.brass, 0.664, h, 0, 0.082, 0.015, true).rotation.z =
      -Math.atan2(0.462, h);
  }
  chair(studio, 3.78, 4.12, -2.36, crimson);
  books(fixed, p, 3.072, 0, 3.68);
}

const coral = surface(0xff5175);
const petalShape = new T.SphereGeometry(1, 6, 4);

function blossom(parent: T.Group, color: T.Material, size: number) {
  const petals = group(parent);
  petals.scale.setScalar(size);
  for (let i = 0; i < 7; i++) {
    const bud = group(petals);
    bud.rotation.y = (i * turn) / 7;
    const petal = mesh(bud, petalShape, color, 0.48, 0.1, 0);
    petal.scale.set(0.51, 0.178, 0.26);
    petal.rotation.z = 0.404;
  }
  mesh(petals, petalShape, amber, 0, 0.196, 0).scale.setScalar(0.347);
  return petals;
}

function citrus(studio: Studio, x: number, z: number, scale: number) {
  const { fixed, p } = studio;
  const plant = group(fixed, x, 0, z);
  plant.scale.setScalar(scale);
  panel(plant, p.shade, 0, 0.043, 0, 2.64, 2.64).rotation.x = -Math.PI / 2;
  cylinder(plant, peacock, 0, 0.544, 0, 0.876, 0.549, 1.06);
  cylinder(plant, p.dark, 0, 1.082, 0, 0.824, 0.831, 0.051);
  for (const y of [0.154, 0.902, 1.075]) {
    ring(plant, p.gold, 0, y, 0, 0.576 + y * 0.294, 0.046, true, 20);
  }
  bar(plant, p.wood, [0, 1, 0], [0.075, 2.51, 0], 0.136);
  for (let i = 0; i < 10; i++) {
    const bough = group(plant, 0, 1.889, 0);
    bough.rotation.y = (i * turn) / 10;
    const height = 0.31 + (i % 3) * 0.592;
    const spread = 1.061 - height * 0.409;
    bar(bough, p.wood, [0, 0, 0], [spread, height, 0], 0.058);
    ball(
      bough,
      i % 2 ? p.green : leafy,
      spread,
      height,
      0,
      0.535,
      0.604,
      0.512,
    );
    for (const side of [-1, 1]) {
      ball(
        bough,
        amber,
        spread + 0.432,
        height + side * 0.206,
        0.185 * side,
        0.141,
      );
      ball(
        bough,
        leafy,
        spread + 0.496,
        height + side * 0.206 + 0.136,
        0.185 * side,
        0.142,
        0.046,
        0.074,
      ).rotation.z = 0.656;
    }
    ball(bough, p.green, 0.53, -0.624, 0, 0.501, 0.137, 0.21).rotation.z =
      0.518;
    const flower = blossom(bough, i % 2 ? parchment : coral, 0.217);
    flower.position.set(0.734, -0.475, 0);
    flower.rotation.z = -0.7;
  }
}

export function garden(studio: Studio) {
  const { fixed, p, room, motions } = studio;
  lamps(studio, 2.793, 0.093, 6.5);
  citrus(studio, 3.17, -3.61, 1.11);
  citrus(studio, -3.62, 3.63, 0.793);
  citrus(studio, 3.52, 4.23, 0.85);
  const pool = group(fixed, -3.15, 0, -3.4);
  panel(pool, p.shade, 0, 0.045, 0, 3.53, 3.53).rotation.x = -Math.PI / 2;
  cylinder(pool, p.stone, 0, 0.289, 0, 1.31, 1.15, 0.579, 32);
  cylinder(pool, peacock, 0, 0.577, 0, 1.259, 1.25, 0.033, 32);
  for (const y of [0.113, 0.58]) {
    ring(pool, p.gold, 0, y, 0, 1.164 + y * 0.237, 0.063, true, 32);
  }
  cylinder(pool, p.brass, 0, 1.023, 0, 0.109, 0.273, 0.96);
  cylinder(pool, p.gold, 0, 1.451, 0, 0.51, 0.137, 0.21, 20);
  ball(pool, mint, 0, 1.69, 0, 0.224);
  panel(pool, p.glow, 0, 1.69, 0, 1.54, 1.54);
  for (let i = 0; i < 8; i++) {
    const spray = group(pool);
    spray.rotation.y = (turn * i) / 8;
    curve(
      spray,
      mint,
      [
        [0.137, 1.66, 0],
        [0.669, 1.74, 0],
        [0.89, 1.371, 0],
        [1.027, 0.58, 0],
      ],
      0.024,
      13,
    );
    ring(spray, mint, 1.027, 0.597, 0, 0.159, 0.012, true);
    const petal = group(room);
    blossom(petal, i % 2 ? coral : parchment, 0.26);
    finish(petal);
    motions.push((time, magic) => {
      const a = (i * turn) / 8 + time * 0.34 + magic * 1.34;
      const reach = 0.719 + magic * 0.702;
      petal.position.set(
        -3.15 + reach * Math.sin(a),
        0.63 + magic * (1.9 + 0.574 * Math.sin(a * 3)),
        -3.4 + reach * Math.cos(a),
      );
      petal.rotation.y = a;
      petal.rotation.x = magic * 0.53;
      petal.scale.setScalar(1 + magic * 0.57);
    });
  }
}
