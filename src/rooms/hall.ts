import * as T from "three";
import { bow, garland, lantern, library, pedestal, telescope } from "./decor";
import { flooring, type Palette } from "./materials";
import {
  ball,
  bar,
  block,
  curve,
  cylinder,
  group,
  mesh,
  panel,
  ring,
  star,
  turn,
  type Point,
} from "./workshop";

const radius = 9.4;
const bays = 12;
const halfWidth = radius * Math.tan(Math.PI / bays);
const wallHeight = 8.2;

function arch(parent: T.Group, p: Palette, bells: boolean) {
  const trim = bells ? p.wood : p.stoneTrim;
  const wall = new T.Shape();
  wall.moveTo(-halfWidth, 4.35);
  wall.lineTo(-2.16, 4.35);
  wall.bezierCurveTo(-2.1, 5.87, -1.64, 6.56, 0, 7.64);
  wall.bezierCurveTo(1.64, 6.56, 2.1, 5.87, 2.16, 4.35);
  wall.lineTo(halfWidth, 4.35);
  wall.lineTo(halfWidth, wallHeight);
  wall.lineTo(-halfWidth, wallHeight);
  wall.closePath();
  const infill = new T.ExtrudeGeometry(wall, {
    bevelEnabled: false,
    depth: 0.42,
    curveSegments: 12,
  });
  mesh(parent, infill, bells ? p.wood : p.stone, 0, 0, -0.21);
  for (const sign of [-1, 1]) {
    const path: Point[] = [
      [sign * 2.18, 4.36, 0.28],
      [sign * 2.016, 5.44, 0.28],
      [sign * 1.615, 6.275, 0.28],
      [sign * 0.94, 7.01, 0.28],
      [0, 7.68, 0.28],
    ];
    curve(parent, trim, path, 0.173, 19);
    curve(
      parent,
      p.brass,
      path.map(([x, y, z]) => [x, y + 0.075, z + 0.14]),
      0.036,
      19,
    );
    if (!bells) {
      bar(parent, p.iron, [sign * 1.18, 0.6, 0], [sign * 1.18, 5.49, 0], 0.035);
      curve(
        parent,
        p.iron,
        [
          [sign * 1.18, 5.42, 0],
          [sign * 0.96, 6.01, 0],
          [sign * 0.55, 6.5, 0],
          [0, 6.85, 0],
        ],
        0.06,
      );
      curve(
        parent,
        p.iron,
        [
          [sign * 1.18, 5.42, 0],
          [sign * 1.36, 5.87, 0],
          [sign * 1.85, 6.1, 0],
        ],
        0.06,
      );
      ring(parent, p.brass, sign * 1.272, 6.24, 0, 0.28, 0.046, false, 18);
    }
  }
  block(parent, trim, 0, 8.05, 0.212, halfWidth * 2 + 0.06, 0.26, 0.45);
  block(parent, p.brass, 0, 7.87, 0.39, halfWidth * 2 + 0.05, 0.081, 0.18);
  star(parent, p.gold, 0, 7.691, 0.52, 0.296);
}

function column(parent: T.Group, p: Palette, bells: boolean, idx: number) {
  const col = group(parent, -halfWidth, 0, 0);
  col.rotation.y = Math.PI / bays;
  const trim = bells ? p.wood : p.stoneTrim;
  const shaft = bells ? p.beams : p.stone;
  for (const [h, y, w] of [
    [0.38, 0.19, 1.27],
    [0.98, 0.79, 1.023],
    [0.19, 1.29, 1.18],
    [3.32, 2.95, 0.768],
    [0.454, 4.42, 1.13],
    [3.75, 6.37, 0.9],
  ]) {
    block(col, h > 0.5 ? shaft : trim, 0, y, 0, w, h, w);
  }
  for (const [y, w, delta] of [
    [0.375, 1.26, 0.06],
    [1.38, 1.215, 0.092],
    [1.55, 0.874, 0.1],
    [4.06, 0.96, 0.077],
    [4.187, 1.01, 0.136],
    [4.663, 1.24, 0.079],
  ]) {
    block(col, p.brass, 0, y, 0, w, delta, w);
  }
  for (const s of [-1, 1]) {
    if (!bells) {
      cylinder(
        col,
        p.stoneTrim,
        s * 0.307,
        2.808,
        0.3,
        0.149,
        0.149,
        2.436,
        10,
      );
      cylinder(col, p.brass, s * 0.307, 3.98, 0.3, 0.22, 0.162, 0.217, 10);
    }
  }
  panel(col, p.shade, 0, 0.013, 0.02, 3.04, 3.04).rotation.x = -Math.PI / 2;
  if (idx % 3 === 0 || idx % 3 === 1) {
    block(col, p.iron, 0, 4.94, 0.818, 0.124, 0.116, 1.4);
    bar(col, p.iron, [0, 4.245, 0.51], [0, 4.921, 1.383], 0.066);
    lantern(col, p, 0, 3.31, 1.422, 1.02);
    if (!bells) {
      garland(col, p, [0, 6.31, 0.666], [0, 2.3, 0.674], 0.042, 0.217, true);
      bow(col, p, 0, 4.31, 0.95, 0.61);
    }
  } else {
    block(col, p.midnight, 0, 3.715, 0.638, 1.17, 3.42, 0.076);
    for (const s of [-1, 1]) {
      block(col, p.gold, 0.53 * s, 3.73, 0.69, 0.026, 3.35, 0.02);
      bar(col, p.gold, [0.533 * s, 2.495, 0.695], [0, 2.082, 0.695], 0.023);
      bar(col, p.gold, [0.533 * s, 5.036, 0.695], [0, 5.362, 0.695], 0.023);
    }
    star(col, p.gold, 0, 3.689, 0.704, 0.481);
    for (const s of [-1, 1]) {
      const stem: Point[] = [
        [0, 2.185, 0.708],
        [0.263 * s, 2.389, 0.708],
        [0.429 * s, 2.685, 0.708],
        [0.391 * s, 3.008, 0.708],
      ];
      curve(col, p.brass, stem, 0.011);
      for (const [x, y, angle] of [
        [0.21, 2.405, 0.214],
        [0.313, 2.592, 0.613],
        [0.347, 2.811, 0.72],
      ]) {
        ball(col, p.gold, x * s, y, 0.708, 0.028, 0.119, 0.013).rotation.z =
          angle * s;
      }
    }
    star(col, p.gold, 0, 4.751, 0.704, 0.164, 4);
    star(col, p.gold, 0, 2.673, 0.704, 0.164, 4);
    bar(col, p.brass, [-0.796, 5.46, 0.665], [0.796, 5.46, 0.665], 0.064);
  }
}

function door(parent: T.Group, p: Palette, bells: boolean) {
  const trim = bells ? p.wood : p.stoneTrim;
  block(parent, bells ? p.wood : p.stone, 0, 3.83, 0, 4.4, 7.66, 0.355);
  ring(parent, p.gold, 0, 6.182, 0.273, 0.497, 0.042);
  star(parent, p.gold, 0, 6.182, 0.273, 0.612);
  star(parent, p.light, 0, 6.182, 0.34, 0.372);
  const archway = new T.Shape();
  archway.moveTo(-1.56, 0);
  archway.lineTo(-1.56, 2.86);
  archway.bezierCurveTo(-1.53, 3.63, -1.07, 4.15, 0, 4.76);
  archway.bezierCurveTo(1.07, 4.15, 1.53, 3.63, 1.56, 2.86);
  archway.lineTo(1.56, 0);
  archway.closePath();
  mesh(
    parent,
    new T.ExtrudeGeometry(archway, { depth: 0.09, bevelEnabled: false }),
    p.beams,
    0,
    0,
    0.18,
  );
  for (const s of [-1, 1]) {
    block(parent, trim, s * 1.66, 1.46, 0.293, 0.342, 2.92, 0.46);
    const path: Point[] = [
      [s * 1.65, 2.833, 0.32],
      [s * 1.493, 3.508, 0.32],
      [s * 1.19, 3.98, 0.32],
      [s * 0.58, 4.472, 0.32],
      [0, 4.84, 0.32],
    ];
    curve(parent, trim, path, 0.183);
    curve(
      parent,
      p.brass,
      path.map(([x, y, z]) => [x * 0.91, y - 0.09, z + 0.184]),
      0.032,
    );
    for (let i = 1; i <= 5; i++) {
      const x = i * 0.255 * s;
      const h = 4.693 - Math.abs(x) * 0.918;
      block(parent, p.dark, x, h / 2, 0.275, 0.022, h, 0.037);
    }
    for (const y of [0.63, 2.685]) {
      block(parent, p.iron, 1.075 * s, y, 0.313, 0.937, 0.068, 0.091);
      for (const x of [0.678, 1.291]) {
        ball(parent, p.brass, s * x, y, 0.372, 0.055);
      }
    }
    ring(parent, p.gold, 0.25 * s, 1.533, 0.394, 0.151, 0.037, false, 24);
    ball(parent, p.gold, 0.25 * s, 1.721, 0.356, 0.081);
    block(parent, p.gold, s * 1.466, 1.43, 0.438, 0.056, 2.861, 0.056);
  }
  block(parent, p.light, 0, 2.239, 0.29, 0.022, 4.478, 0.027);
  block(parent, p.light, 0, 0.028, 0.29, 2.88, 0.053, 0.027);
  ring(parent, p.brass, 0, 3.385, 0.325, 0.566, 0.052);
  star(parent, p.gold, 0, 3.385, 0.36, 0.519);
  star(parent, p.light, 0, 3.385, 0.503, 0.337);
  panel(parent, p.glow, 0, 3.385, 0.61, 2.452, 2.452);
  panel(parent, p.glow, 0, 0.011, 0.728, 3.612, 2.182).rotation.x =
    -Math.PI / 2;
  garland(
    parent,
    p,
    [-1.974, 5.408, 0.565],
    [1.974, 5.408, 0.565],
    0.447,
    0.213,
    true,
  );
  bow(parent, p, 0, 4.952, 0.866, 0.719);
}

export function buildHall(parent: T.Group, p: Palette, bells: boolean) {
  const floor = mesh(
    parent,
    new T.CircleGeometry(10, 96),
    flooring(bells),
    0,
    0,
    0,
  );
  floor.rotation.x = -Math.PI / 2;
  const roofMaterial = (bells ? p.dark : p.midnight).clone();
  roofMaterial.side = T.BackSide;
  const roof = new T.CylinderGeometry(1.17, 10.2, 5.236, 12, 1, true);
  mesh(parent, roof, roofMaterial, 0, 10.6, 0).rotation.y = Math.PI / 12;
  cylinder(parent, p.gold, 0, 12.673, 0, 2.716, 2.74, 0.42, 12);
  for (const r of [8.681, 6.212, 3.91]) {
    ring(
      parent,
      p.brass,
      0,
      13.553 - r * 0.583,
      0,
      r,
      0.086,
      true,
      12,
    ).rotation.z = Math.PI / 12;
  }
  for (let i = 0; i < bays; i++) {
    const holder = group(parent);
    holder.rotation.y = (turn * i) / bays;
    const bay = group(holder, 0, 0, -radius);
    column(bay, p, bells, i);
    arch(bay, p, bells);
    bar(
      bay,
      bells ? p.brass : p.gold,
      [-halfWidth, 8.1, 0],
      [0, 12.61, radius],
      0.14,
    );
    for (let j = 0; j < 3; j++) {
      const y = 8.327 + j * 0.868;
      const ornament = star(
        bay,
        j === 0 ? p.gold : p.light,
        0,
        y,
        1.12 + j * 1.711,
        0.25 + j * 0.03,
      );
      ornament.rotation.x = Math.PI * 0.346;
    }
    if (i === 6) {
      door(bay, p, bells);
      continue;
    }
    if (i === 4 || i === 8) {
      library(bay, p, i);
      continue;
    }
    if (!bells) {
      block(bay, p.stone, 0, 0.399, 0, 2 * halfWidth, 0.798, 0.54);
      block(bay, p.stoneTrim, 0, 0.81, 0, 2 * halfWidth + 0.105, 0.15, 0.78);
      block(bay, p.brass, 0, 0.715, 0, 2 * halfWidth, 0.05, 0.63);
      block(bay, p.iron, 0, 4.857, 0, 2 * halfWidth, 0.062, 0.073);
    } else {
      block(bay, p.wood, 0, 0.134, 0, 2 * halfWidth, 0.31, 0.326);
      block(bay, p.wood, 0, 0.96, 0, 2 * halfWidth, 0.181, 0.303);
      block(bay, p.snow, 0, 1.078, 0, 2 * halfWidth, 0.081, 0.292);
      for (let j = -4; j <= 4; j++) {
        const rail = group(bay, j * 0.45, 0, 0);
        block(rail, p.beams, 0, 0.596, 0, 0.107, 0.679, 0.107);
        block(rail, p.brass, 0, 0.668, 0, 0.171, 0.171, 0.171).rotation.z =
          Math.PI / 4;
      }
    }
    if (i === 2 || i === 10 || i === 5 || i === 7) {
      pedestal(bay, p);
    }
    if ((!bells && i === 1) || i === 9) {
      telescope(bay, p);
    }
    if (i !== 0) {
      garland(bay, p, [-2.373, 6.02, 0.59], [2.373, 6.02, 0.59], 0.725, 0.149);
    }
  }
}
