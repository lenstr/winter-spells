import * as T from "three";
import { candle } from "../rooms/decor";
import {
  ball,
  bar,
  block,
  curve,
  cylinder,
  group,
  lit,
  panel,
  ring,
  star,
  turn,
} from "../rooms/workshop";
import { owl } from "./walks";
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
  pad,
  parchment,
  peacock,
  rug,
  type Studio,
} from "./furnishDetails";

function letter(root: T.Group, x: number, y: number, z: number) {
  const page = group(root, x, y, z);
  block(page, parchment, 0, 0, 0, 0.54, 0.335, 0.033);
  for (const s of [-1, 1]) {
    bar(page, amber, [0, -0.052, 0.022], [s * 0.26, 0.154, 0.022], 0.01);
  }
  ball(page, crimson, 0, -0.035, 0.026, 0.05, 0.05, 0.019);
  return page;
}

function parcel(root: T.Group, x: number, y: number, z: number) {
  const box = group(root, x, y, z);
  pad(box, amber, 0, 0.304, 0, 0.961, 0.597, 0.751);
  block(box, crimson, 0, 0.308, 0, 0.105, 0.618, 0.764);
  block(box, crimson, 0, 0.307, 0, 0.967, 0.615, 0.107);
  for (const s of [-1, 1]) {
    const loop = ring(box, crimson, s * 0.103, 0.696, 0, 0.103, 0.025);
    loop.rotation.z = s * 0.56;
    loop.scale.y = 0.56;
  }
  return box;
}

export function post(studio: Studio) {
  const { fixed, room, p, motions } = studio;
  lamps(studio, 4.22, 0.48, 6.3);
  const shelf = group(fixed, 3.5, 0, -4.46);
  block(shelf, p.dark, 0, 1.825, -0.25, 4.95, 3.65, 0.246);
  for (let i = 0; i < 7; i++) {
    block(shelf, p.wood, (i - 3) * 0.8, 1.82, 0, 0.087, 3.64, 0.773);
  }
  for (let tier = 0; tier <= 5; tier++) {
    const y = 0.455 + tier * 0.603;
    block(shelf, p.wood, 0, y, 0, 4.95, 0.11, 0.796);
    if (tier === 5) {
      break;
    }
    for (let i = 0; i < 6; i++) {
      const x = (i - 2.5) * 0.8;
      if ((tier + i) % 3 === 0) {
        letter(shelf, x, y + 0.248, 0.231).rotation.z = 0.104 * Math.cos(i);
      } else {
        block(
          shelf,
          (tier + i) % 2 ? p.wood : peacock,
          x,
          y + 0.268,
          0.066,
          0.683,
          0.406,
          0.615,
        );
        block(shelf, p.gold, x, y + 0.279, 0.382, 0.277, 0.138, 0.018);
        block(shelf, p.wax, x, y + 0.284, 0.393, 0.226, 0.079, 0.01);
        ball(shelf, p.brass, x, y + 0.155, 0.411, 0.052);
      }
    }
  }
  for (const y of [0.23, 3.584]) {
    block(shelf, p.wood, 0, y, 0, 5.08, 0.386, 0.842);
    block(shelf, p.gold, 0, y, 0.425, 5.108, 0.045, 0.02);
  }
  ring(shelf, p.gold, 0, 3.82, 0, 0.582, 0.055);
  star(shelf, goldLight, 0, 3.82, 0.146, 0.477);
  for (const side of [-1, 1]) {
    parcel(shelf, side * 1.52, 3.77, 0).rotation.y = side * 0.19;
  }
  rug(studio, -4.24, 2.88, 1.91, peacock);
  const table = desk(studio, -4.3, 2.95, Math.PI, 3.42);
  books(table, p, -1.185, 0, -0.165);
  ink(table, p, 0.734, 0.155);
  // The resident owls use the same poses as the three gallery roosts.
  // Offset each roost before rotating the owl towards the central aisle.
  const perch = group(room, -4.3, 1.07, 2.95);
  perch.rotation.y = 2.04;
  motions.push(owl(group(perch, 0, -1.733, -0.754), 0));
  const second = group(room, -5.7, 1.22, -3.32);
  second.rotation.y = 1.02;
  motions.push(owl(group(second, -1.037, -1.28, -0.754), 1));
  for (const [x, z] of [
    [-5.7, -3.32],
    [5.62, 3.28],
  ]) {
    panel(fixed, p.shade, x, 0.04, z, 2.42, 1.92).rotation.x = -Math.PI / 2;
    parcel(fixed, x, 0, z).rotation.y = 0.426;
    parcel(fixed, x, 0.61, z).rotation.y = -0.335;
    books(fixed, p, x + (x < 0 ? -0.681 : 0.681), 0, z + 0.376);
  }
  for (let i = 0; i < 5; i++) {
    const mail = group(room);
    letter(mail, 0, 0, 0);
    finish(mail);
    motions.push((time, magic) => {
      const a = (i * turn) / 5 + time * 0.5;
      mail.position.set(
        -3.66 + 0.046 * i + magic * (3.46 + Math.cos(a) * 2.5),
        1.116 + i * 0.053 + magic * (2.85 + 0.48 * Math.sin(a * 2)),
        2.854 + magic * (-2.54 + Math.sin(a) * 1.98),
      );
      mail.rotation.set(
        -Math.PI / 2 + magic * 1.26,
        Math.sin(a) * magic,
        0.125 * i + 0.38 * magic * Math.cos(3 * a),
      );
    });
  }
}

function hearth({ fixed, p, room, motions }: Studio) {
  const x = -3.2;
  const z = -4.41;
  const fire = group(fixed, x, 0, z);
  block(fire, p.stone, 0, 0.14, 0.177, 4.34, 0.28, 1.25);
  block(fire, p.dark, 0, 1.48, -0.224, 3.94, 2.48, 0.318);
  block(fire, p.stone, 0, 4.48, -0.21, 3.04, 3.66, 0.62);
  for (const side of [-1, 1]) {
    const post = group(fire, side * 1.594, 0, 0);
    block(post, p.stone, 0, 1.434, 0.14, 0.661, 2.49, 0.838);
    for (const y of [0.416, 2.425]) {
      block(post, p.brass, 0, y, 0.133, 0.749, 0.237, 0.931);
      block(post, p.gold, 0, y + 0.14, 0.133, 0.792, 0.045, 0.953);
    }
    bar(post, p.brass, [0, 0.557, 0.565], [0, 2.33, 0.565], 0.097);
    candle(fire, p, side * 1.71, 2.94, 0.33, 0.443);
    candle(fire, p, side * 1.43, 2.94, 0.41, 0.28);
    bar(
      fire,
      p.dark,
      [-1.04, 0.381, 0.403 + side * 0.22],
      [1.04, 0.48, 0.421 - side * 0.22],
      0.159,
    );
  }
  block(fire, p.wood, 0, 2.759, 0.041, 4.321, 0.334, 1.062);
  block(fire, p.gold, 0, 2.86, 0.577, 4.266, 0.044, 0.035);
  const shield = cylinder(fire, crimson, 0, 4.165, 0.168, 1, 1, 0.099, 40);
  shield.rotation.x = Math.PI / 2;
  ring(fire, p.gold, 0, 4.165, 0.225, 0.973, 0.063);
  star(fire, p.gold, 0, 4.165, 0.239, 0.813);
  const tongues = group(room, x, 0.4, z + 0.233);
  const scarlet = lit(0xff4314, 2.81);
  for (let i = -5; i <= 5; i++) {
    const h = 1.541 - 0.23 * Math.abs(i) + 0.116 * Math.sin(i * 12.23);
    ball(
      tongues,
      scarlet,
      i * 0.167,
      h * 0.41,
      0,
      0.184,
      h * 0.52,
      0.126,
    ).rotation.z = 0.17 * Math.sin(i);
    ball(
      tongues,
      p.light,
      i * 0.179,
      h * 0.232,
      0.084,
      0.142,
      h * 0.369,
      0.143,
    );
  }
  finish(tongues);
  panel(fire, p.glow, 0, 1, 0.686, 4.864, 4.453);
  panel(fire, p.glow, 0, 0.057, 1.652, 5.48, 3.18).rotation.x = -Math.PI / 2;
  motions.push((time) => {
    tongues.scale.y =
      0.94 + 0.089 * Math.sin(time * 8.34) + 0.067 * Math.cos(time * 12.36);
  });
}

export function tea(studio: Studio) {
  const { fixed, p, room, motions } = studio;
  lamps(studio, 4.45, 0.19, 6.3);
  hearth(studio);
  rug(studio, 4.26, 3.12, 1.803, crimson);
  chair(studio, 2.56, 2.93, 1.36, peacock);
  chair(studio, 5.86, 2.74, -1.28, peacock);
  chair(studio, -5.46, -2.57, 2.226, crimson);
  chair(studio, -5.44, 3.75, 2.267, crimson);
  const table = group(fixed, 4.26, 0, 3.23);
  panel(table, p.shade, 0, 0.071, 0, 2.42, 2.42).rotation.x = -Math.PI / 2;
  cylinder(table, p.wood, 0, 0.19, 0, 0.329, 0.74, 0.285);
  cylinder(table, p.wood, 0, 0.52, 0, 0.156, 0.215, 0.61);
  cylinder(table, p.wood, 0, 0.89, 0, 1.07, 0.91, 0.158, 32);
  cylinder(table, crimson, 0, 0.985, 0, 0.93, 0.949, 0.074, 32);
  ring(table, p.gold, 0, 0.978, 0, 1.031, 0.024, true);
  for (const s of [-1, 1]) {
    cylinder(table, parchment, s * 0.687, 1.049, 0, 0.24, 0.195, 0.043, 20);
    cylinder(table, parchment, s * 0.687, 1.152, 0, 0.157, 0.09, 0.167);
    ring(table, p.gold, s * 0.687, 1.238, 0, 0.155, 0.011, true);
    cylinder(table, p.dark, s * 0.687, 1.236, 0, 0.139, 0.138, 0.009);
    ring(table, parchment, s * 0.861, 1.167, 0, 0.062, 0.018);
    cylinder(table, parchment, 0, 1.042, s * 0.645, 0.235, 0.176, 0.032);
    for (let i = 0; i < 3; i++) {
      cylinder(
        table,
        i === 1 ? crimson : amber,
        0,
        1.094 + i * 0.056,
        s * 0.644,
        0.139,
        0.139,
        0.058,
      );
    }
    ball(table, crimson, 0, 1.256, s * 0.645, 0.061);
  }
  const pot = group(room, 4.26, 1.32, 3.23);
  ball(pot, peacock, 0, 0, 0, 0.319, 0.298, 0.311);
  ring(pot, p.gold, 0, 0, 0, 0.314, 0.018, true);
  cylinder(pot, p.gold, 0, 0.261, 0, 0.067, 0.208, 0.076);
  ball(pot, p.gold, 0, 0.335, 0, 0.058);
  curve(
    pot,
    peacock,
    [
      [0.24, -0.059, 0],
      [0.381, 0, 0],
      [0.435, 0.161, 0],
      [0.543, 0.19, 0],
    ],
    0.064,
    12,
  );
  ring(pot, p.gold, -0.332, 0, 0, 0.163, 0.031);
  finish(pot);
  const stream = bar(room, amber, [0, 0, 0], [0, 1, 0], 0.021);
  const lip = new T.Vector3();
  motions.push((_time, magic) => {
    pot.position.set(4.26 + magic * 0.191, 1.32 + 0.642 * magic, 3.23);
    pot.rotation.z = -0.806 * magic;
    lip.set(0.543, 0.19, 0).applyQuaternion(pot.quaternion).add(pot.position);
    stream.visible = magic > 0.67;
    stream.position.set(lip.x, (lip.y + 1.228) / 2, lip.z);
    stream.scale.y = lip.y - 1.228;
  });
}
