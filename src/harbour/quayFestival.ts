import * as T from "three";
import { inscription } from "../academic/gallery";
import { markLantern } from "../lanterns";
import {
  bake,
  ball,
  bar,
  block,
  cylinder,
  group,
  mesh,
  panel,
  rng,
  star,
  surface,
  turn,
} from "../rooms/workshop";
import type { Paint } from "../rail/villageCraft";
import { pearlDais, reefs, stalls } from "./quayPlan";

const amber = surface(0xffac47, 0.31, 0.51);
const peach = surface(0xff7357);
peach.side = T.DoubleSide;
const jade = surface(0x20bbab);
const violet = surface(0x9567ce);
const pearl = new T.MeshStandardMaterial({
  color: 0xfff0ea,
  emissive: 0xffbaa1,
  emissiveIntensity: 0.76,
  metalness: 0.24,
  roughness: 0.26,
});

function gateway(
  root: T.Group,
  p: Paint,
  left: number,
  right: number,
  z: number,
  name: string,
) {
  const width = right - left;
  const arch = group(root, (left + right) / 2, 0, z);
  const signs = inscription(name);
  block(arch, p.brass, 0, 5.69, 0, 7.88, 1.51, 0.31);
  for (const side of [-1, 1]) {
    const x = (side * width) / 2;
    cylinder(arch, p.wood, x, 2.77, 0, 0.17, 0.24, 5.7, 8);
    cylinder(arch, p.brass, x, 5.7, 0, 0.29, 0.32, 0.33, 8);
    markLantern(ball(arch, p.lamp, x, 6.12, 0, 0.27));
    bar(arch, p.wood, [x, 5.53, 0], [side * 3.86, 5.68, 0], 0.13);
    bar(
      arch,
      p.brass,
      [x, 4.23, 0],
      [side * (width / 2 - 2.15), 5.58, 0],
      0.099,
    );
    panel(arch, signs, 0, 5.69, 0.168 * side, 7.63, 1.32).rotation.y =
      side < 0 ? Math.PI : 0;
  }
  const height = (x: number) => 4.22 + 5.23 * (x / width) ** 2;
  for (let i = 0; i < 24; i++) {
    const x = (i / 24 - 0.5) * width;
    const next = x + width / 24;
    bar(arch, p.iron, [x, height(x), 0], [next, height(next), 0], 0.028);
    markLantern(
      ball(arch, i % 2 ? p.lamp : p.azure, x, height(x) - 0.115, 0, 0.092),
    );
    if (i % 4 === 2) {
      star(arch, p.lamp, x, height(x) - 0.38, 0, 0.244, 4);
    }
  }
}

// The scallop ridges and the wavy lip share the same radial coordinates.
function scallop() {
  const shape = new T.PlaneGeometry(1, 1, 44, 5);
  const points = shape.getAttribute("position");
  for (let j = 0; j <= 5; j++) {
    const t = 1 - j / 5;
    for (let i = 0; i <= 44; i++) {
      const a = 2.28 * (i / 44 - 0.5);
      const rib = 0.5 - 0.5 * Math.cos((i * Math.PI) / 2);
      const r = 0.06 + t * (0.89 + 0.052 * rib + 0.045 * Math.cos(2 * a));
      points.setXYZ(
        j * 45 + i,
        r * Math.sin(a),
        r * Math.cos(a),
        r * (0.095 * rib - 0.39 + 0.48 * t),
      );
    }
  }
  shape.computeVertexNormals();
  return shape;
}

function display(
  root: T.Group,
  p: Paint,
  shell: T.BufferGeometry,
  x: number,
  color: T.Material,
) {
  const base = group(root, x, 1.22, 0.91);
  const specimen = mesh(base, shell, color, 0, 0, -0.21);
  specimen.scale.setScalar(1.16);
  specimen.rotation.x = -0.26;
  ball(base, pearl, 0, 0.27, 0.046, 0.22);
  cylinder(base, p.brass, 0, 0.03, 0, 0.48, 0.55, 0.12, 10);
  star(base, p.pale, 0.53, 0.08, 0.24, 0.289, 5).rotation.x = -Math.PI / 2;
}

function counter(
  root: T.Group,
  p: Paint,
  shell: T.BufferGeometry,
  cloth: T.Material,
  index: number,
) {
  block(root, p.wood, 0, 0.59, 0, 5.84, 1.18, 2.93);
  block(root, p.brass, 0, 1.19, 0, 6.05, 0.13, 3.21);
  block(root, cloth, 0, 0.72, 1.48, 5.69, 0.85, 0.13);
  for (const s of [-1, 1]) {
    cylinder(root, p.wood, s * 2.83, 2.24, 0.92, 0.099, 0.15, 4.44, 8);
    cylinder(root, p.wood, s * 2.83, 2.45, -1.22, 0.12, 0.15, 4.8, 8);
    markLantern(
      ball(root, p.lamp, s * 2.83, 4.71, 0.92, 0.21),
      panel(root, p.halo, s * 2.83, 4.71, 1.04, 2.3, 2.3),
    );
    for (const x of [1, 2.21]) {
      star(root, p.lamp, s * x, 0.74, 1.558, 0.213, 4);
    }
    bar(root, p.wood, [s * 2.83, 4.21, 0.92], [s * 2.83, 3.37, 1.97], 0.078);
  }
  for (let i = -5; i <= 5; i++) {
    const stripe = i % 2 ? cloth : p.pale;
    const x = i * 0.609;
    block(root, stripe, x, 4.12, -0.89, 0.612, 0.13, 2.12).rotation.x = 0.41;
    block(root, stripe, x, 3.54, 1.09, 0.612, 0.13, 2.27).rotation.x = 0.19;
    block(root, stripe, x, 3.15, 2.14, 0.612, 0.43, 0.12);
    cylinder(root, stripe, x, 2.94, 2.14, 0.304, 0.304, 0.12, 10).rotation.x =
      Math.PI / 2;
  }
  block(root, p.brass, 0, 4.55, -1.89, 6.81, 0.21, 0.23);
  for (let i = 0; i < 3; i++) {
    display(
      root,
      p,
      shell,
      (i - 1) * 1.71,
      [peach, p.pale, amber, jade][(i + index) % 4],
    );
  }
  panel(root, p.shadow, 0, 0.016, 0.3, 9, 5.4).rotation.x = -Math.PI / 2;
}

export function bazaar(root: T.Group, fixed: T.Group, p: Paint) {
  const shell = scallop();
  const fabric = [jade, p.berry, violet, p.tiles[1]];
  for (const [i, { x, z, facing }] of stalls.entries()) {
    const shop = group(fixed, x, 0, z);
    shop.rotation.y = (facing * Math.PI) / 2;
    counter(shop, p, shell, fabric[i], i);
  }
  gateway(fixed, p, -47, -32, -16.1, "Ярмарка ракушек");
  const { x, z, radius } = pearlDais;
  const stage = group(fixed, x, 0, z);
  stage.rotation.y = Math.PI;
  cylinder(stage, p.stone, 0, 0.36, 0, radius - 0.31, radius, 0.73, 32);
  cylinder(stage, p.brass, 0, 0.79, 0, 2.95, 2.95, 0.16, 32);
  cylinder(stage, p.azure, 0, 0.9, 0, 2.78, 2.78, 0.1, 32);
  const cradle = mesh(stage, shell, peach, 0, 0.96, -0.98);
  cradle.scale.setScalar(3.62);
  cradle.rotation.x = 1.36;
  const hinge = ball(stage, amber, 0, 1.08, -1.06, 1.12, 0.42, 0.56);
  hinge.rotation.x = -0.36;
  const lid = mesh(stage, shell, p.pale, 0, 1.17, -1.1);
  lid.scale.setScalar(3.94);
  lid.rotation.x = -0.23;
  const back = mesh(stage, shell, peach, 0, 1.21, -1.16);
  back.scale.setScalar(4.14);
  back.rotation.x = -0.23;
  const gem = group(root, x, 3, z - 0.5);
  mesh(gem, new T.SphereGeometry(0.95, 24, 16), pearl, 0, 0, 0);
  panel(gem, p.halo, 0, 0, 0.36, 5.5, 5.5).rotation.y = Math.PI;
  for (let i = 0; i < 7; i++) {
    const a = (turn * i) / 7;
    star(
      gem,
      p.lamp,
      1.44 * Math.cos(a),
      1.35 * Math.sin(a),
      -0.64,
      i % 2 ? 0.12 : 0.19,
      4,
    );
  }
  bake(gem);
  return (time: number) => {
    gem.position.y = 3 + 0.21 * Math.sin(time * 1.72);
  };
}

function crystal(color: number) {
  return new T.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.66,
    metalness: 0.21,
    roughness: 0.11,
    flatShading: true,
  });
}

function antler(parent: T.Group, p: Paint, color: T.Material) {
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.46;
    const h = 2.26 - Math.abs(x) * 1.12;
    const bend = 0.68 + 0.22 * Math.sin(5 * i);
    const fork = x * 1.41;
    const tip = fork + 0.29;
    bar(parent, color, [0, 0, 0], [x, bend, 0], 0.13);
    bar(parent, color, [x, bend, 0], [fork, h - 0.33, 0.12], 0.09);
    bar(parent, color, [fork, h - 0.33, 0.12], [fork, h, 0.12], 0.083);
    bar(parent, color, [fork, h - 0.41, 0.12], [tip, h - 0.24, -0.13], 0.074);
    bar(parent, color, [tip, h - 0.24, -0.13], [tip, h + 0.12, -0.15], 0.053);
    ball(parent, p.lamp, fork, h, 0.12, 0.088);
    ball(parent, color, tip, h + 0.12, -0.15, 0.067);
  }
}

export function coralGarden(root: T.Group, fixed: T.Group, p: Paint) {
  const stones = [crystal(0x4fe9ee), crystal(0xdc67fb), crystal(0xff7183)];
  const coral = [peach, jade, violet, amber];
  const point = new T.OctahedronGeometry(1);
  const reefRocks = new T.DodecahedronGeometry(1);
  const random = rng(60032);
  const stars = group(root, 38.2, 0, 3.31);
  const glow = group(root);
  for (const [index, { x, z, radius }] of reefs.entries()) {
    const bed = group(fixed, x, 0, z);
    const accent = stones[index % 3];
    const large = index === 4;
    cylinder(bed, p.stone, 0, 0.27, 0, radius - 0.18, radius, 0.54, 24);
    cylinder(bed, p.brass, 0, 0.56, 0, radius - 0.13, radius - 0.13, 0.14, 24);
    cylinder(bed, p.slate, 0, 0.66, 0, radius - 0.26, radius - 0.26, 0.082, 24);
    cylinder(bed, p.azure, 0, 0.73, 0, radius - 0.37, radius - 0.37, 0.084, 24);
    const count = large ? 14 : 8;
    for (let j = 0; j < count; j++) {
      const angle = (j * turn) / count;
      const r = radius * (0.56 + 0.114 * random());
      const stone = mesh(
        bed,
        reefRocks,
        j % 2 ? p.slate : p.walls[0],
        r * Math.sin(angle),
        0.83,
        r * Math.cos(angle),
      );
      const s = (0.55 + 0.16 * random()) * (large ? 1.32 : 1);
      stone.scale.set(s, s * (0.54 + random() * 0.49), s);
      stone.rotation.y = angle;
      if (j % 2 === 0) {
        const bush = group(bed, stone.position.x, 0.95, stone.position.z);
        bush.rotation.y = angle + random() - 0.5;
        bush.scale.setScalar((0.67 + random() * 0.6) * (large ? 1.43 : 1));
        antler(bush, p, coral[(j / 2 + index) % 4]);
      }
    }
    for (let j = 0; j < 7; j++) {
      const angle = (turn * j) / 6;
      const radial = group(bed);
      radial.rotation.y = angle;
      const width = j === 6 ? radius * 0.335 : 0.41;
      const h =
        (j === 6 ? 4.93 : 1.69 + random() * 1.34) * (large ? 1.51 : 0.82);
      const shard = mesh(
        radial,
        point,
        j === 6 ? accent : stones[(j + index) % 3],
        0,
        0.64 + h * 0.41,
        j === 6 ? 0 : radius * 0.29,
      );
      shard.scale.set(width, h * 0.59, width);
      shard.rotation.x = j === 6 ? 0 : 0.49;
    }
    for (let j = 0; j < 14; j++) {
      const a = turn * random();
      const r = radius * random();
      const mote = mesh(
        glow,
        point,
        j % 3 ? p.lamp : p.azure,
        x + r * Math.cos(a),
        1.25 + random() * (large ? 6.7 : 4.2),
        z + r * Math.sin(a),
      );
      mote.scale.set(0.073, 0.151, 0.073);
    }
  }
  gateway(fixed, p, 31.7, 46.4, -15.88, "Сад кораллов");
  for (let i = 0; i < 7; i++) {
    const a = (i * turn) / 7;
    const satellite = mesh(
      stars,
      point,
      stones[i % 3],
      2.65 * Math.cos(a),
      5.41 + 1.18 * Math.sin(a),
      2.65 * Math.sin(a),
    );
    satellite.scale.set(0.28, 0.56, 0.28);
  }
  bake(stars);
  bake(glow);
  return (time: number) => {
    stars.rotation.y = time * 0.46;
    glow.position.y = 0.28 * Math.sin(time * 1.32);
    for (const [i, stone] of stones.entries()) {
      stone.emissiveIntensity = 0.66 + 0.24 * Math.sin(time * 1.41 + i * 2.03);
    }
  };
}
