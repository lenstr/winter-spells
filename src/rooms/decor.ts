import { markLantern } from "../lanterns";
import * as T from "three";
import type { Season } from "../calendar";
import type { Palette } from "./materials";
import {
  ball,
  bar,
  block,
  curve,
  cylinder,
  group,
  lathe,
  mesh,
  panel,
  ring,
  rng,
  star,
  turn,
  type Point,
} from "./workshop";

export function setRoomSeason(root: T.Object3D, season: Season) {
  root.traverse((node) => {
    if (!(node instanceof T.Mesh)) {
      return;
    }
    const colors = node.material.userData?.vineTint;
    if (colors) {
      node.visible = season !== "winter";
      if (node.visible) {
        node.material.color.setHex(colors[season]);
      }
    }
  });
}

export function lantern(
  parent: T.Group,
  p: Palette,
  x: number,
  y: number,
  z: number,
  scale: number,
) {
  const lamp = group(parent, x, y, z);
  lamp.scale.setScalar(scale);
  bar(lamp, p.iron, [0, 0.64, 0], [0, 1.64, 0], 0.023);
  ring(lamp, p.brass, 0, 0.52, 0, 0.104, 0.026, false, 12);
  cylinder(lamp, p.iron, 0, 0.346, 0, 0.068, 0.36, 0.22, 6);
  cylinder(lamp, p.gold, 0, 0.224, 0, 0.36, 0.36, 0.044, 6);
  const bulb = cylinder(lamp, p.light, 0, -0.05, 0, 0.258, 0.184, 0.54, 6);
  for (let i = 0; i < 6; i++) {
    const frame = group(lamp);
    frame.rotation.y = (turn * i) / 6;
    bar(frame, p.iron, [0, 0.24, 0.275], [0, -0.354, 0.201], 0.023);
    bar(frame, p.brass, [0, 0.23, 0.27], [0.174, -0.337, 0.1], 0.011);
    bar(frame, p.brass, [0, -0.338, 0.19], [0.236, 0.232, 0.137], 0.011);
  }
  cylinder(lamp, p.iron, 0, -0.367, 0, 0.26, 0.1, 0.119, 6);
  cylinder(lamp, p.gold, 0, -0.33, 0, 0.26, 0.26, 0.04, 6);
  ball(lamp, p.gold, 0, -0.455, 0, 0.06, 0.086, 0.06);
  const side = panel(lamp, p.glow, 0, 0, 0, 2.8, 2.8);
  side.rotation.y = turn / 4;
  markLantern(
    bulb,
    panel(lamp, p.glow, 0, 0, 0.248, 2.52, 2.52),
    panel(lamp, p.glow, 0, 0, -0.248, 2.52, 2.52),
    side,
  );
}

// Fold the blades along the midrib. They and the blossoms are baked into
// the same two-tone vines, with no extra per-frame transforms.
function leafShape() {
  const shape = new T.SphereGeometry(1, 6, 5);
  const position = shape.getAttribute("position");
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const y = position.getY(i);
    const z = position.getZ(i);
    position.setXYZ(
      i,
      0.46 * x * (1 - 0.37 * y),
      1 + y,
      0.12 * z - 0.16 * Math.abs(x) + 0.17 * y * y,
    );
  }
  shape.computeVertexNormals();
  return shape;
}

const blade = leafShape();
const petal = new T.SphereGeometry(1, 6, 4);

function flower(parent: T.Group, p: Palette, radius: number, full: boolean) {
  const count = full ? 9 : 5;
  for (let i = 0; i < count; i++) {
    const angle = (turn * i) / count;
    const x = Math.sin(angle);
    const y = Math.cos(angle);
    const outer = mesh(
      parent,
      petal,
      p.rim,
      x * 0.55 * radius,
      y * 0.55 * radius,
      0,
    );
    outer.scale.set(
      (full ? 0.232 : 0.363) * radius,
      0.53 * radius,
      0.131 * radius,
    );
    outer.rotation.z = -angle;
    if (full) {
      const inner = mesh(
        parent,
        petal,
        p.petal,
        x * 0.39 * radius,
        y * 0.39 * radius,
        0.1 * radius,
      );
      inner.scale.set(0.13 * radius, 0.36 * radius, 0.12 * radius);
      inner.rotation.set(0.17, 0, -angle, "ZXY");
    }
  }
  ball(parent, p.petal, 0, 0, 0.117 * radius, 0.26 * radius);
}

export function bow(
  parent: T.Group,
  p: Palette,
  x: number,
  y: number,
  z: number,
  size: number,
) {
  const knot = group(parent, x, y, z);
  knot.scale.setScalar(size);
  const blossom = group(knot);
  flower(blossom, p, 0.44, true);
  for (const sign of [-1, 1]) {
    const leaf = mesh(blossom, blade, p.tip, 0, 0, -0.07);
    leaf.rotation.z = 2.192 * sign;
    leaf.scale.setScalar(0.367);
  }
  for (const sign of [-1, 1]) {
    const loop = new T.Shape();
    loop.moveTo(0, 0);
    loop.bezierCurveTo(0.25, 0.11, 0.44, 0.46, 0.55, 0.27);
    loop.bezierCurveTo(0.66, 0.08, 0.68, -0.22, 0.48, -0.18);
    loop.bezierCurveTo(0.3, -0.16, 0.18, -0.04, 0, 0);
    const tail = new T.Shape();
    tail.moveTo(0, -0.01);
    tail.quadraticCurveTo(0.25, -0.29, 0.26, -0.81);
    tail.lineTo(0.36, -0.67);
    tail.lineTo(0.52, -0.76);
    tail.quadraticCurveTo(0.46, -0.23, 0.13, 0.06);
    const shape = group(knot);
    shape.rotation.y = sign === 1 ? 0 : Math.PI;
    for (const outline of [loop, tail]) {
      mesh(
        shape,
        new T.ExtrudeGeometry(outline, {
          depth: 0.065,
          bevelSegments: 2,
          bevelSize: 0.026,
          bevelThickness: 0.035,
          curveSegments: 6,
        }),
        p.festive,
        0,
        0,
        -0.032,
      );
    }
    curve(
      shape,
      p.festive,
      [
        [0, 0, 0.026 * sign],
        [0.25, 0.021, 0.075 * sign],
        [0.53, 0.104, 0.072 * sign],
      ],
      0.037,
      7,
    );
  }
  ball(knot, p.festive, 0, 0, 0.063, 0.136, 0.139, 0.101);
  star(knot, p.gold, 0, 0, 0.163, 0.082);
}

const sprigGeometry = new T.ConeGeometry(1, 1, 6);

export function garland(
  parent: T.Group,
  p: Palette,
  a: Point,
  b: Point,
  sag: number,
  thickness: number,
  ornate = false,
) {
  const start = new T.Vector3(...a);
  const end = new T.Vector3(...b);
  const rand = rng(245);
  const count = Math.floor(start.distanceTo(end) * 8);
  const points: Point[] = [];
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    const pos = start.clone().lerp(end, t);
    pos.y -= sag * Math.sin(Math.PI * t);
    const [x, y, z] = pos.toArray();
    points.push([x, y, z]);
    const heading = Math.atan2(
      start.y - end.y + sag * Math.PI * Math.cos(Math.PI * t),
      end.x - start.x,
    );
    for (const side of [-1, 1]) {
      const leaf = mesh(
        parent,
        blade,
        i % 2 ? p.tip : p.leaf,
        x,
        y,
        z + thickness * 0.64,
      );
      leaf.scale.setScalar(
        thickness * (0.73 + 0.16 * Math.sin(i * 3.73 + side)),
      );
      leaf.rotation.set(
        0.11 * side,
        0.34 * Math.sin(i),
        -heading + side * 0.92 - Math.PI / 2,
        "ZXY",
      );
    }
    if (i % (ornate ? 5 : 8) === 2) {
      const bud = group(
        parent,
        x,
        y + thickness * Math.sin(i),
        z + 1.15 * thickness,
      );
      bud.rotation.z = i * 0.81;
      flower(bud, p, (ornate ? 0.72 : 0.58) * thickness, false);
    }
    for (let k = 0; k < (ornate ? 7 : 3); k++) {
      const branch = mesh(
        parent,
        sprigGeometry,
        k % 2 ? p.spruce : p.pine,
        x + (rand() - 0.5) * thickness,
        y + (rand() - 0.5) * thickness,
        z + rand() * thickness,
      );
      branch.scale.set(
        thickness * 0.45,
        thickness * (1.3 + rand() * 1.25),
        thickness * 0.4,
      );
      branch.rotation.set(rand() - 0.5, rand() * 3, rand() * 6.28);
    }
    if (i % 4 === 0) {
      const offset = thickness * 0.51 * Math.sin(16 * t);
      const color = i % 8 ? p.light : p.bulb;
      markLantern(
        ball(parent, color, x, y + offset, z + 1.55 * thickness, 0.037),
        panel(parent, p.glow, x, y + offset, z + thickness * 1.76, 0.54, 0.54),
      );
    } else if (ornate && i % 5 === 1) {
      for (let k = -1; k <= 1; k++) {
        ball(
          parent,
          p.festive,
          x + 0.086 * k,
          y + 0.096 * Math.abs(k),
          z + thickness * 1.25,
          0.071,
        );
      }
    }
  }
  curve(parent, p.green, points, thickness * 0.66, count);
}

export function candle(
  parent: T.Group,
  p: Palette,
  x: number,
  y: number,
  z: number,
  h: number,
) {
  cylinder(parent, p.gold, x, y + 0.034, z, 0.136, 0.146, 0.068);
  cylinder(parent, p.wax, x, y + h / 2, z, 0.077, 0.079, h);
  ball(parent, p.bulb, x, y + h + 0.076, z, 0.046, 0.116, 0.046);
  panel(parent, p.glow, x, y + h + 0.1, z, 0.72, 0.72);
}

export function library(parent: T.Group, p: Palette, seed: number) {
  const rand = rng(seed);
  const colors = [p.midnight, p.ribbon, p.green, p.brass, p.dark, p.iron];
  block(parent, p.dark, 0, 2.68, 0.02, 4.27, 5.34, 0.27);
  for (const x of [-1.97, 1.97]) {
    block(parent, p.beams, x, 2.66, 0.42, 0.27, 5.35, 0.82);
    for (const y of [0.2, 0.4, 4.85, 5.18]) {
      block(parent, p.brass, x, y, 0.51, 0.32, 0.08, 0.77);
    }
  }
  for (let level = 0; level < 5; level++) {
    const y = 0.25 + level * 0.989;
    block(parent, p.wood, 0, y, 0.45, 4.18, 0.15, 0.82);
    block(parent, p.brass, 0, y, 0.871, 4.236, 0.042, 0.042);
    let x = -1.795;
    while (x < 1.6) {
      const w = 0.122 + rand() * 0.16;
      const h = 0.49 + rand() * 0.3;
      const book = colors[Math.floor(rand() * colors.length)];
      const z = 0.484 + rand() * 0.088;
      block(parent, book, x + w / 2, y + 0.078 + h / 2, z, w, h, 0.417);
      for (const s of [0.16, 0.8]) {
        block(
          parent,
          p.brass,
          x + w / 2,
          y + 0.078 + h * s,
          z + 0.211,
          w * 0.94,
          0.023,
          0.018,
        );
      }
      x += w + 0.025;
    }
  }
  block(parent, p.wood, 0, 5.2, 0.46, 4.33, 0.28, 1);
  garland(parent, p, [-1.95, 5.24, 1], [1.95, 5.24, 1], 0.47, 0.165);
  bow(parent, p, 0, 4.76, 1.27, 0.68);
}

export function telescope(parent: T.Group, p: Palette) {
  const stand = group(parent, 0, 0, 1.17);
  panel(stand, p.shade, 0, 0.015, 0, 2.734, 1.927).rotation.x = -Math.PI / 2;
  for (let i = 0; i < 3; i++) {
    const leg = group(stand);
    leg.rotation.y = (i * turn) / 3;
    bar(leg, p.wood, [0, 1.85, 0], [0, 0, 0.63], 0.064);
    bar(leg, p.brass, [0, 0.72, 0], [0, 0.75, 0.39], 0.029);
    ball(leg, p.brass, 0, 0.12, 0.597, 0.071, 0.136, 0.07);
  }
  ball(stand, p.brass, 0, 1.82, 0, 0.225);
  const barrel = group(stand, 0, 2.035, 0);
  barrel.rotation.order = "YXZ";
  barrel.rotation.set(-1.18, 1.03, 0);
  lathe(barrel, p.brass, [
    [0.085, -1.35],
    [0.085, -1.02],
    [0.114, -1],
    [0.116, -0.76],
    [0.18, -0.71],
    [0.192, 0.36],
    [0.24, 0.39],
    [0.24, 1.145],
  ]);
  cylinder(barrel, p.midnight, 0, -0.1, 0, 0.197, 0.197, 0.949);
  cylinder(barrel, p.midnight, 0, 1.147, 0, 0.226, 0.227, 0.015);
  for (const y of [-0.62, 0.04, 0.4, 0.94, 1.15]) {
    ring(barrel, p.gold, 0, y, 0, y > 0.3 ? 0.248 : 0.201, 0.025, true, 24);
  }
}

export function pedestal(parent: T.Group, p: Palette) {
  const table = group(parent, 0, 0, 0.91);
  panel(table, p.shade, 0, 0.015, 0, 2.964, 2.694).rotation.x = -Math.PI / 2;
  panel(table, p.shade, 0, 0.016, 0, 2.33, 2.33).rotation.x = -Math.PI / 2;
  lathe(
    table,
    p.wood,
    [
      [0.68, 0],
      [0.67, 0.08],
      [0.53, 0.14],
      [0.29, 0.22],
      [0.084, 0.48],
      [0.19, 0.78],
      [0.14, 0.87],
      [0.51, 1.04],
      [0.64, 1.08],
    ],
    24,
  );
  cylinder(table, p.wood, 0, 1.118, 0, 0.78, 0.78, 0.124, 36);
  ring(table, p.brass, 0, 1.118, 0, 0.779, 0.026, true);
  ring(table, p.brass, 0, 0.075, 0, 0.666, 0.03, true);
  const top = 1.18;
  for (let i = 0; i < 3; i++) {
    const volume = group(table, 0.125, top + i * 0.164, 0.205);
    volume.rotation.y = -0.08 + 0.26 * i;
    block(
      volume,
      i === 1 ? p.midnight : p.dark,
      0,
      0.082,
      0,
      0.73,
      0.157,
      0.44,
    );
    block(volume, p.wax, 0, 0.082, -0.021, 0.748, 0.092, 0.396);
    for (const x of [-0.25, 0.25]) {
      block(volume, p.brass, x, 0.082, 0.218, 0.029, 0.156, 0.02);
    }
  }
  for (const [x, z, height] of [
    [-0.49, 0.26, 0.37],
    [-0.41, -0.17, 0.67],
    [0.31, -0.27, 0.41],
  ]) {
    candle(table, p, x, top, z, height);
  }
  const clockwork = group(table, 0.168, top + 0.83, 0.17);
  for (let i = 0; i < 3; i++) {
    const orbit = ring(
      clockwork,
      p.gold,
      0,
      0,
      0,
      0.32 + i * 0.03,
      0.017,
      false,
      32,
    );
    orbit.rotation.y = 0.26 + (turn * i) / 6;
    orbit.rotation.z = (turn * i) / 3;
    orbit.rotation.x = 0.74 * i;
  }
  star(clockwork, p.light, 0, 0, 0, 0.17);
}
