import * as T from "three";
import { candle } from "../rooms/decor";
import {
  ball,
  bar,
  block,
  curve,
  cylinder,
  group,
  panel,
  ring,
  star,
  turn,
} from "../rooms/workshop";
import {
  books,
  chair,
  crimson,
  desk,
  finish,
  goldLight,
  grape,
  lamps,
  mint,
  pad,
  parchment,
  peacock,
  rug,
  type Studio,
} from "./furnishDetails";

function harp({ fixed, p }: Studio) {
  const instrument = group(fixed, -3.49, 0, 2.95);
  instrument.rotation.y = -0.583;
  cylinder(instrument, p.wood, 0, 0.22, 0, 0.64, 0.86, 0.36, 20);
  ring(instrument, p.gold, 0, 0.38, 0, 0.69, 0.044, true, 20);
  bar(instrument, p.gold, [0.468, 0.425, 0], [0.757, 2.97, 0], 0.089);
  bar(instrument, p.wood, [0.251, 0.39, 0], [-0.842, 2.172, 0], 0.176);
  curve(
    instrument,
    p.gold,
    [
      [-0.91, 2.1, 0],
      [-0.224, 2.349, 0],
      [0.152, 2.702, 0],
      [0.75, 2.945, 0],
    ],
    0.122,
  );
  for (let i = 0; i < 14; i++) {
    const t = i / 14;
    const x = -0.722 + t * 1.385;
    const top = 2.153 + t * 0.81 - 0.048 * Math.cos(t * 6.28);
    bar(
      instrument,
      i % 3 ? parchment : goldLight,
      [x, Math.max(0.437, 0.848 - x * 1.6), 0],
      [x, top, 0],
      0.012,
    );
    ball(instrument, p.brass, x, top, 0.116, 0.038);
  }
  star(instrument, goldLight, 0.76, 3.073, 0, 0.216);
}

export function music(studio: Studio) {
  const { p, fixed, room, motions } = studio;
  lamps(studio, 3.385, -1.34, 7.5);
  rug(studio, -3.49, 2.95, 1.418, grape);
  harp(studio);
  chair(studio, 3.53, 3.28, -2.62, grape);
  books(fixed, p, 2.708, 0, 3.88);

  const organ = group(fixed, 0, 0, -4.426);
  panel(organ, p.shade, 0, 0.045, 0.31, 7.72, 2.54).rotation.x = -Math.PI / 2;
  panel(organ, p.shade, 0, 0.043, 1.506, 2.43, 1.62).rotation.x = -Math.PI / 2;
  block(organ, p.wood, 0, 0.512, 0, 5.759, 1.027, 0.899);
  block(organ, p.dark, 0, 1.357, 0.058, 5.68, 0.732, 0.317);
  for (let j = -12; j <= 12; j++) {
    const x = j * 0.214;
    const h = 2.932 + 1.481 * Math.cos(j * 0.51) + 0.779 * Math.cos(j * 0.258);
    cylinder(
      organ,
      j % 3 ? p.gold : p.brass,
      x,
      1.554 + h / 2,
      0,
      0.091,
      0.087,
      h,
      12,
    );
    cylinder(organ, p.brass, x, 1.521 + h, 0, 0.109, 0.102, 0.119, 12);
    block(
      organ,
      p.dark,
      x,
      1.978 + 0.065 * Math.cos(j),
      0.088,
      0.117,
      0.134,
      0.015,
    );
  }
  for (const s of [-1, 1]) {
    const edge = s * 2.886;
    block(organ, p.wood, edge, 2.913, 0, 0.291, 5.756, 0.764);
    bar(organ, p.gold, [edge, 0.292, 0.411], [edge, 5.58, 0.411], 0.044);
    ball(organ, p.gold, edge, 5.88, 0, 0.177);
    for (let i = 0; i < 6; i++) {
      const cabinet = group(
        organ,
        s * (2.283 + 0.168 * (i % 3)),
        1.197 + 0.212 * Math.floor(i / 3),
        0.276,
      );
      ball(cabinet, p.gold, 0, 0, 0, 0.082);
      ball(cabinet, crimson, 0, 0, 0.055, 0.055);
    }
    candle(organ, p, 2.446 * s, 1.692, 0.217, 0.316);
  }
  block(organ, p.brass, 0, 1.625, 0, 5.716, 0.12, 0.913);
  block(organ, p.wood, 0, 0.991, 0.721, 4.422, 0.136, 0.542);
  for (let i = 0; i < 28; i++) {
    const x = (i - 13.5) * 0.141;
    block(organ, parchment, x, 1.072, 0.72, 0.13, 0.067, 0.51);
    if (![2, 6].includes(i % 7)) {
      block(organ, p.iron, x + 0.068, 1.136, 0.616, 0.069, 0.093, 0.317);
    }
  }
  cylinder(organ, p.wood, 0, 0.311, 1.506, 0.238, 0.436, 0.603, 16);
  pad(organ, grape, 0, 0.661, 1.506, 1.419, 0.278, 0.564);
  for (let i = 0; i < 7; i++) {
    const note = group(room, (i - 3) * 0.677, 0, -3.447);
    const color = i % 2 ? mint : goldLight;
    ball(note, color, 0, 0, 0, 0.158, 0.095, 0.064).rotation.z = 0.36;
    bar(note, color, [0.133, 0, 0], [0.133, 0.595, 0], 0.026);
    curve(
      note,
      color,
      [
        [0.134, 0.595, 0],
        [0.325, 0.45, 0],
        [0.374, 0.334, 0],
      ],
      0.042,
      7,
    );
    finish(note);
    motions.push((time, magic) => {
      const phase = i * 0.759 + time * 1.514;
      note.position.y =
        2.36 +
        Math.sin(phase) * 0.199 +
        magic * (1.85 + 1.267 * Math.cos(phase));
      note.position.z = -3.447 + magic * (0.548 + 0.182 * i);
      note.rotation.z = -0.186 + 0.365 * Math.sin(phase);
      note.scale.setScalar(0.673 + magic * 0.67);
    });
  }
}

function gear(
  studio: Studio,
  parent: T.Group,
  x: number,
  y: number,
  z: number,
  r: number,
  teeth: number,
) {
  const wheel = group(parent, x, y, z);
  const metal = teeth % 8 ? studio.p.gold : studio.p.brass;
  ring(wheel, metal, 0, 0, 0, r * 0.826, r * 0.108, false, 32);
  for (let i = 0; i < teeth; i++) {
    const tooth = group(wheel);
    tooth.rotation.z = (turn * i) / teeth;
    block(
      tooth,
      metal,
      0,
      0.934 * r,
      0,
      (r * 3.1) / teeth,
      r * 0.208,
      r * 0.166,
    );
    if (i % (teeth / 4) === 0) {
      block(tooth, metal, 0, 0.449 * r, 0, r * 0.117, r * 0.866, r * 0.133);
    }
  }
  ball(wheel, metal, 0, 0, 0, r * 0.225, r * 0.225, r * 0.214);
  return wheel;
}

export function clocks(studio: Studio) {
  const { fixed, p, room, motions } = studio;
  lamps(studio, 3.222, 1.166, 7.5);
  const casework = group(fixed, 0, 0, -4.426);
  panel(casework, p.shade, 0, 0.043, 0.35, 5.67, 2.1).rotation.x = -Math.PI / 2;
  block(casework, p.wood, 0, 2.73, -0.218, 3.81, 5.452, 0.542);
  block(casework, peacock, 0, 2.472, 0.051, 3.578, 4.614, 0.115);
  for (const side of [-1, 1]) {
    const x = side * 1.71;
    bar(casework, p.brass, [x, 0.23, 0.308], [x, 5.721, 0.308], 0.17);
    for (const y of [0.289, 0.528, 3.307, 5.494, 5.644]) {
      cylinder(casework, p.gold, x, y, 0.308, 0.221, 0.221, 0.091, 12);
    }
    for (const shift of [0, 0.318]) {
      const chain = group(casework, side * (0.955 + shift), 0, 0.249);
      const h = 0.772 + shift * 2.253;
      bar(chain, p.gold, [0, h, 0], [0, 3.383, 0], 0.024);
      cylinder(chain, p.brass, 0, h, 0, 0.116, 0.128, 0.497, 10);
      ring(chain, p.gold, 0, h + 0.192, 0, 0.127, 0.027, true);
    }
  }
  block(casework, p.wood, 0, 0.194, 0, 4.029, 0.386, 1.212);
  const dial = group(casework, 0, 4.652, 0.43);
  cylinder(dial, p.midnight, 0, 0, 0, 1.959, 1.959, 0.368, 48).rotation.x =
    Math.PI / 2;
  for (const r of [1.32, 1.389, 1.82, 1.961]) {
    ring(dial, p.gold, 0, 0, 0.19, r, 0.034);
  }
  for (let i = 0; i < 60; i++) {
    const tick = group(dial, 0, 0, 0.216);
    tick.rotation.z = (i * turn) / 60;
    if (i % 5 === 0) {
      star(tick, goldLight, 0, 1.581, 0, 0.153, 4);
    } else {
      block(tick, p.gold, 0, 1.698, 0, 0.033, 0.157, 0.037);
    }
  }
  const bob = group(room, 0, 3.116, -3.766);
  bar(bob, p.gold, [0, 0, 0], [0, -1.811, 0], 0.059);
  cylinder(bob, p.brass, 0, -1.822, 0, 0.389, 0.379, 0.129, 28).rotation.x =
    Math.PI / 2;
  ring(bob, p.gold, 0, -1.822, 0.059, 0.334, 0.036);
  star(bob, goldLight, 0, -1.822, 0.071, 0.25);
  finish(bob);
  const hour = group(room, 0, 4.652, -3.546);
  const minute = group(room, 0, 4.652, -3.48);
  for (const hand of [hour, minute]) {
    const length = hand === hour ? 0.979 : 1.425;
    bar(hand, p.gold, [0, -0.23, 0], [0, length, 0], 0.052);
    star(hand, p.gold, 0, length, 0, 0.164, 4);
    ball(hand, p.gold, 0, 0, 0, 0.146);
    finish(hand);
  }
  const wheels = [
    gear(studio, room, -0.231, 4.509, -3.69, 0.682, 24),
    gear(studio, room, 0.603, 5.008, -3.69, 0.377, 12),
    gear(studio, room, 0.638, 4.089, -3.69, 0.332, 12),
  ];
  for (const wheel of wheels) {
    finish(wheel);
  }

  rug(studio, 3.41, 2.88, 1.401, peacock);
  const workbench = desk(studio, 3.47, 2.96, -Math.PI / 2, 2.52);
  books(workbench, p, -0.752, 0, 0.032);
  const spare = gear(studio, workbench, 0.11, 0.076, 0.121, 0.39, 16);
  spare.rotation.x = -Math.PI / 2;
  bar(workbench, p.wood, [0.686, 0.04, -0.241], [0.89, 0.04, 0.43], 0.037);
  bar(workbench, p.iron, [0.55, 0.061, -0.196], [0.813, 0.061, -0.29], 0.082);
  chair(studio, -3.54, 3.22, 2.38, crimson);
  const cabinet = group(fixed, 3.95, 0, -2.9);
  cylinder(cabinet, p.wood, 0, 0.456, 0, 0.528, 0.664, 0.891, 12);
  ring(cabinet, p.gold, 0, 0.876, 0, 0.543, 0.054, true);
  for (const sign of [-1, 1]) {
    cylinder(cabinet, p.gold, 0, 1.601 + sign * 0.644, 0, 0.476, 0.476, 0.106);
    bar(
      cabinet,
      p.brass,
      [0.412 * sign, 0.94, 0],
      [0.412 * sign, 2.211, 0],
      0.034,
    );
    cylinder(
      cabinet,
      mint,
      0,
      1.61 + sign * 0.276,
      0,
      sign > 0 ? 0.325 : 0.034,
      sign > 0 ? 0.034 : 0.325,
      0.569,
    );
  }
  let previous = 0;
  let winding = 0;
  motions.push((time, magic) => {
    winding += Math.min(0.1, time - previous) * magic * 3.274;
    previous = time;
    const elapsed = time * 0.138 + winding;
    bob.rotation.z = Math.sin(time * 2.414 + winding) * (0.182 + magic * 0.092);
    minute.rotation.z = -0.711 - elapsed;
    hour.rotation.z = 1.069 - elapsed / 12;
    wheels[0].rotation.z = -elapsed;
    wheels[1].rotation.z = 2 * elapsed + Math.PI / 12;
    wheels[2].rotation.z = 2 * elapsed;
  });
}
