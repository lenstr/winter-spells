import * as T from "three";
import type { Season } from "../calendar";
import {
  bake,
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
} from "../rooms/workshop";
import {
  carpet,
  coachLamp,
  fittings,
  placard,
  sofa,
  soft,
  tea,
  type Fittings,
} from "./coachDecor";
import { countryside } from "./coachScenery";

function drapery() {
  const geo = new T.PlaneGeometry(1, 1, 24, 10);
  const position = geo.getAttribute("position");
  for (let i = 0; i < position.count; i++) {
    const u = position.getX(i) + 0.5;
    const t = 0.5 - position.getY(i);
    const spread = 0.186 + Math.abs(t - 0.36) ** 1.43 * 1.12;
    const pleat = Math.sin(u * turn * 4);
    position.setXYZ(
      i,
      1.88 - (1 - u) * spread,
      0.87 + t * 2.85 + 0.041 * pleat * (1 - t),
      3.666 + 0.079 * pleat - 0.048 * Math.sin(Math.PI * t),
    );
  }
  geo.computeVertexNormals();
  return geo;
}

function carriageWindow(
  parent: T.Group,
  p: Fittings,
  cloth: T.Material,
  folds: T.BufferGeometry,
) {
  block(parent, p.oak, 0, 0.443, 4.05, 6, 0.9, 0.19);
  block(parent, p.oak, 0, 4.16, 4.05, 6, 1.32, 0.19);
  for (const height of [0.14, 0.73, 3.83, 4.5]) {
    block(parent, p.brass, 0, height, 3.933, 6, 0.035, 0.035);
  }
  for (const sign of [-1, 1]) {
    const edge = group(parent);
    edge.scale.x = sign;
    block(edge, p.oak, 2.52, 2.175, 4.05, 0.96, 2.67, 0.19);
    block(edge, p.trim, 2.08, 2.18, 3.938, 0.145, 2.81, 0.19);
    block(edge, p.brass, 2.01, 2.18, 3.812, 0.056, 2.77, 0.047);
    block(edge, p.trim, 0.81, 2.18, 3.933, 0.08, 2.65, 0.086);
    block(edge, p.brass, 0.81, 2.18, 3.878, 0.017, 2.65, 0.022);
    mesh(edge, folds, cloth, 0, 0, 0);
    bar(edge, p.brass, [1.654, 1.91, 3.48], [1.94, 1.86, 3.48], 0.034);
    bar(edge, p.brass, [1.76, 1.92, 3.47], [1.67, 1.62, 3.48], 0.016);
    cylinder(edge, p.brass, 1.67, 1.58, 3.48, 0.024, 0.072, 0.17, 8);
    coachLamp(edge, p, 2.41, 2.66, 3.6);
  }
  block(parent, p.trim, 0, 3.493, 3.936, 4.16, 0.12, 0.22);
  block(parent, p.trim, 0, 2.967, 3.929, 4.16, 0.075, 0.086);
  block(parent, p.brass, 0, 2.987, 3.89, 4.16, 0.016, 0.025);
  block(parent, p.oak, 0, 0.889, 3.893, 4.3, 0.112, 0.29);
  block(parent, p.brass, 0, 0.885, 3.741, 4.29, 0.04, 0.024);
  bar(parent, p.brass, [-2.2, 3.695, 3.53], [2.2, 3.695, 3.53], 0.044);
  curve(
    parent,
    cloth,
    [
      [-1.85, 3.63, 3.61],
      [-1.23, 3.452, 3.605],
      [0, 3.55, 3.61],
      [1.23, 3.452, 3.605],
      [1.85, 3.63, 3.61],
    ],
    0.128,
  );
  curve(
    parent,
    p.brass,
    [
      [-1.85, 3.56, 3.526],
      [-1.23, 3.351, 3.526],
      [0, 3.449, 3.526],
      [1.23, 3.351, 3.526],
      [1.85, 3.56, 3.526],
    ],
    0.023,
  );
  ring(parent, p.brass, 0, 3.43, 3.411, 0.216, 0.028, false, 24);
  star(parent, p.brass, 0, 3.434, 3.39, 0.184);
}

function cabin(
  root: T.Group,
  p: Fittings,
  folds: T.BufferGeometry,
  index: number,
) {
  const room = group(root, (index - 1) * 6);
  const cover = p.velvet[index];
  carriageWindow(room, p, cover, folds);
  for (const sign of [-1, 1]) {
    sofa(room, p, cover, sign);
    block(room, p.trim, 1.32 * sign, 0.012, 1.777, 0.076, 0.018, 3.99);
    block(room, p.brass, 1.31 * sign, 0.023, 1.777, 0.029, 0.011, 3.99);
    // Shoulder of the arch above the opening. The centre remains clear.
    const corners: Point[] = [
      [2.91 * sign, 2.41, -0.45],
      [2.76 * sign, 3.15, -0.45],
      [2.27 * sign, 3.57, -0.45],
      [1.32 * sign, 3.68, -0.45],
      [0, 3.68, -0.45],
    ];
    curve(room, p.trim, corners, 0.11, 15);
    curve(room, p.brass, corners, 0.029, 15).position.z = -0.114;
    star(room, p.brass, sign * 1.73, 3.925, -0.654, 0.165);
  }
  block(room, cover, 0, 0.013, 1.6, 2.58, 0.019, 3.89);
  for (const z of [-0.16, 2.89]) {
    block(room, p.brass, 0, 0.029, z, 2.33, 0.009, 0.021);
  }
  for (const side of [-1, 1]) {
    block(room, p.brass, 1.16 * side, 0.029, 1.365, 0.021, 0.009, 3.05);
    for (const z of [0.06, 2.67]) {
      star(room, p.brass, side * 0.94, 0.035, z, 0.171, 4).rotation.x =
        -Math.PI / 2;
    }
  }
  tea(room, p);
  block(room, p.oak, 0, 4.249, -0.459, 6, 1.174, 0.251);
  block(room, p.brass, 0, 4.324, -0.597, 6, 0.049, 0.038);
  soft(room, p.trim, 0, 3.862, -0.672, 2.18, 0.658, 0.16);
  const name = placard("Купе " + (index + 1));
  panel(room, name, 0, 3.86, -0.759, 2.097, 0.581).rotation.y = Math.PI;
  panel(room, name, 0, 3.994, 3.901, 2.06, 0.573).rotation.y = Math.PI;
  // Stained ceiling and an opal light over the aisle between the seats.
  block(room, p.blue, 0, 4.774, 1.71, 5.63, 0.09, 3.875);
  for (const radius of [0.6, 1.54]) {
    ring(room, p.brass, 0, 4.678, 1.71, radius, 0.027, true, 36);
  }
  cylinder(room, p.brass, 0, 4.629, 1.71, 0.539, 0.49, 0.11, 20);
  ball(room, p.wick, 0, 4.587, 1.71, 0.442, 0.23, 0.442);
}

function vestibule(root: T.Group, p: Fittings, folds: T.BufferGeometry) {
  for (const sign of [-1, 1]) {
    const wall = group(root, 6 * sign);
    wall.rotation.y = Math.PI;
    carriageWindow(wall, p, p.velvet[2], folds);
    block(root, p.oak, sign * 2.17, 2.4, -4.05, 1.69, 4.8, 0.18);
    block(root, p.trim, sign * 1.35, 2.38, -3.91, 0.21, 4.76, 0.21);
    block(root, p.brass, sign * 1.35, 2.39, -3.79, 0.053, 4.78, 0.055);
    block(root, p.oak, sign * 0.623, 1.854, -4, 1.22, 3.71, 0.108);
    for (const height of [0.83, 2.53]) {
      block(root, p.trim, sign * 0.623, height, -3.914, 0.956, 1.19, 0.043);
      block(root, p.brass, sign * 0.623, height, -3.889, 0.877, 1.094, 0.016);
      block(root, p.blue, sign * 0.623, height, -3.87, 0.811, 1.04, 0.032);
      star(root, p.brass, sign * 0.623, height, -3.843, 0.296);
    }
    curve(
      root,
      p.brass,
      [
        [0.17 * sign, 1.17, -3.9],
        [0.17 * sign, 1.24, -3.742],
        [0.17 * sign, 1.81, -3.742],
        [0.17 * sign, 1.88, -3.9],
      ],
      0.04,
      8,
    );
    coachLamp(root, p, sign * 1.96, 2.75, -3.62);
  }
  block(root, p.trim, 0, 4.15, -4, 2.61, 1.33, 0.15);
  panel(root, placard("Выход"), 0, 3.854, -3.89, 2.06, 0.57);

  const runner = panel(root, carpet(), 0, 0.03, -2.085, 19.65, 2.6);
  runner.rotation.x = -Math.PI / 2;
  for (let i = -3; i <= 3; i++) {
    const x = i * 3;
    const points: Point[] = [
      [x, 3.46, -3.858],
      [x, 4.197, -3.622],
      [x, 4.521, -3.037],
      [x, 4.65, -2.21],
      [x, 4.521, -1.37],
      [x, 4.197, -0.817],
      [x, 3.48, -0.462],
    ];
    curve(root, p.trim, points, 0.118, 18);
    curve(root, p.brass, points, 0.033, 18).position.y = -0.101;
    bar(root, p.brass, [x, 4.532, -2.21], [x, 4.154, -2.21], 0.034);
    coachLamp(root, p, x, 3.83, -2.21);
  }
}

function partition(root: T.Group, p: Fittings, x: number) {
  block(root, p.oak, x, 2.4, 1.77, 0.16, 4.8, 4.51);
  block(root, p.trim, x, 2.3, -0.45, 0.29, 4.6, 0.269);
  block(root, p.brass, x, 2.29, -0.598, 0.057, 4.58, 0.052);
  for (const y of [0.282, 2.36, 3.02, 3.611]) {
    cylinder(root, p.brass, x, y, -0.45, 0.216, 0.216, 0.071, 8);
  }
  for (const y of [0.403, 3.52, 4.503]) {
    block(root, p.trim, x, y, 1.775, 0.271, 0.16, 4.44);
    block(root, p.brass, x, y, 1.775, 0.282, 0.044, 4.463);
  }
}

export function* coach() {
  const root = new T.Group();
  root.name = "Спальный вагон";
  const p = fittings();
  const folds = drapery();
  const interior = group(root);
  yield;
  for (let i = 0; i < 16; i++) {
    block(interior, p.oak, 0, -0.055, i * 0.5 - 3.75, 20, 0.11, 0.493);
  }
  block(interior, p.trim, 0, -0.16, 0, 20, 0.1, 8);
  block(interior, p.oak, 0, 4.876, 0, 20, 0.156, 8);
  for (const x of [-9, -3, 3, 9]) {
    partition(interior, p, x);
  }
  for (const side of [-1, 1]) {
    block(interior, p.oak, side * 9.5, 2.4, 1.77, 1.01, 4.8, 4.49);
    block(interior, p.oak, side * 9.5, 2.4, -3.96, 1.01, 4.8, 0.12);
    block(interior, p.oak, side * 9.94, 2.4, -2.16, 0.12, 4.8, 3.54);
    const end = group(interior, side * 9.87, 2.168, -2.12);
    end.rotation.y = (-side * Math.PI) / 2;
    block(end, p.trim, 0, 0, 0, 2.37, 3.64, 0.111);
    ring(end, p.brass, 0, 0.117, 0.084, 0.766, 0.037, false, 32);
    star(end, p.brass, 0, 0.117, 0.098, 0.623);
    coachLamp(end, p, 0, 1.31, 0.288);
  }
  for (let i = 0; i < 3; i++) {
    yield;
    cabin(interior, p, folds, i);
  }
  yield;
  vestibule(interior, p, folds);
  yield;
  bake(interior);
  folds.dispose();
  yield;
  const update = countryside(root);
  return {
    root,
    update(time: number, motion: number, season: Season) {
      update(time, motion, season);
    },
  };
}
