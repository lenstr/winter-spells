import * as T from "three";
import type { Season } from "../calendar";
import { markLantern } from "../lanterns";
import {
  bake,
  ball,
  bar,
  block,
  cylinder,
  group,
  mesh,
  painting,
  panel,
  ring,
  surface,
  turn,
} from "../rooms/workshop";
import type { TownObstacle } from "./townPlan";
import type { Paint } from "./villageCraft";

const lane = -37;
const stalls = [
  { x: -42.1, z: -8.4, title: "Букеты" },
  { x: -31.9, z: -9.4, title: "Лунные зелья" },
  { x: -43.2, z: -19.3, title: "Звёздный мёд" },
  { x: -30.8, z: -19, title: "Пирожные" },
  { x: -42.15, z: -30.5, title: "Подарки" },
  { x: -31.85, z: -30.9, title: "Шляпы" },
];
const carts = [
  { x: -42.3, z: 4.7 },
  { x: -31.2, z: 5.52 },
  { x: -45.4, z: -13.95 },
  { x: -28.5, z: -24.85 },
  { x: -42.6, z: -37.2 },
  { x: -31.4, z: -37.2 },
];
const entry = { x: -27.75, z: -1 };
const pillars = [-1, 1].map((side) => ({
  x: entry.x,
  z: entry.z + side * 3.5,
}));

// Keep all walking clearances in the town planner. These are the physical
// footprints of the furniture, in the same orientation as the rendered meshes.
export const marketObstacles: TownObstacle[] = [
  ...stalls.map(({ x, z }) => ({ x, z, halfX: 1.41, halfZ: 2.4 })),
  ...carts.map(({ x, z }) => ({ x, z, halfX: 1.68, halfZ: 0.91 })),
  ...pillars.map(({ x, z }) => ({ x, z, radius: 0.46 })),
];

// All seven enamel signs use the same atlas and batch into a single draw.
function lettering() {
  const titles = [...stalls.map((stall) => stall.title), "Цветочный рынок"];
  const map = painting(768, 144 * titles.length, (ctx) => {
    ctx.font = "bold 93px Alegreya, Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const title of titles) {
      ctx.fillStyle = "#192040";
      ctx.fillRect(0, 0, 768, 144);
      ctx.strokeStyle = "#f1ca74";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(8, 8, 752, 128, 22);
      ctx.stroke();
      ctx.fillStyle = "#fff1ba";
      ctx.fillText(title, 384, 68, 617);
      for (const x of [44, 724]) {
        ctx.save();
        ctx.translate(x, 72);
        ctx.fill(new Path2D("M0-29L6-6L23 0L6 6L0 29L-6 6L-23 0L-6-6Z"));
        ctx.restore();
      }
      ctx.translate(0, 144);
    }
  });
  const enamel = new T.MeshBasicMaterial({ map });
  return (
    parent: T.Group,
    index: number,
    y: number,
    z: number,
    width: number,
  ) => {
    const sign = new T.PlaneGeometry(width, (width * 144) / 768);
    const uv = sign.getAttribute("uv");
    for (let i = 0; i < uv.count; i++) {
      uv.setY(i, 1 - (index + 1 - uv.getY(i)) / titles.length);
    }
    mesh(parent, sign, enamel, 0, y, z);
  };
}
type Lettering = ReturnType<typeof lettering>;

function flowerShape() {
  const blossom = new T.Shape();
  for (let i = 0; i < 32; i++) {
    const angle = (turn * i) / 32;
    const r = [0.35, 0.93, 1, 0.93][i % 4];
    const x = r * Math.cos(angle);
    const y = r * Math.sin(angle);
    if (i === 0) {
      blossom.moveTo(x, y);
    } else {
      blossom.lineTo(x, y);
    }
  }
  blossom.closePath();
  return new T.ShapeGeometry(blossom);
}

const flower = flowerShape();
const heart = new T.CircleGeometry(0.31, 8);
function daisy(
  parent: T.Group,
  p: Paint,
  hue: T.Material,
  x: number,
  y: number,
  z: number,
  size: number,
) {
  const face = mesh(parent, flower, hue, x, y, z);
  face.scale.setScalar(size);
  face.rotation.z = y + x;
  mesh(parent, heart, p.light, x, y, z + size * 0.06).scale.setScalar(size);
}

function bouquet(
  parent: T.Group,
  p: Paint,
  hue: T.Material,
  x: number,
  y: number,
  z: number,
) {
  const bunch = group(parent, x, y, z);
  cylinder(bunch, p.wood, 0, 0.19, 0, 0.303, 0.218, 0.38, 8);
  cylinder(bunch, p.brass, 0, 0.352, 0, 0.316, 0.306, 0.053, 8);
  for (let i = -1; i <= 1; i++) {
    const stem = group(bunch, 0, 0.349, 0);
    stem.rotation.z = i * 0.49;
    const h = i === 0 ? 0.79 : 0.62;
    bar(stem, p.pine, [0, 0, 0], [0, h, 0], 0.023);
    ball(stem, p.pine, 0.077, 0.2, 0.03, 0.082, 0.187, 0.066).rotation.z =
      -0.67;
    const petal = i === 0 ? p.blossoms : hue;
    daisy(stem, p, petal, 0, h, 0.04, 0.238);
  }
}

function wares(stall: T.Group, p: Paint, index: number) {
  const counter = group(stall, 0, 1.094, 0.93);
  const colours = [p.berry, p.walls[0], p.pine, p.pale, p.slate];
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 0.84;
    const hue = colours[i];
    switch (index) {
      case 0:
        bouquet(counter, p, i % 2 ? p.pale : p.walls[0], x, 0, 0);
        break;
      case 1: {
        const flask = i % 2 ? p.azure : p.light;
        const h = i % 2 ? 0.37 : 0.243;
        ball(counter, flask, x, h, 0, 0.196, h, 0.196);
        cylinder(counter, flask, x, 2 * h, 0, 0.063, 0.098, 0.19, 8);
        cylinder(counter, p.brass, x, 2 * h + 0.12, 0, 0.096, 0.077, 0.094, 8);
        panel(counter, p.halo, x, h, 0.21, 0.93, 0.93);
        break;
      }
      case 2:
        cylinder(counter, p.walls[0], x, 0.262, 0, 0.222, 0.25, 0.523, 10);
        cylinder(counter, p.pale, x, 0.29, 0, 0.244, 0.251, 0.18, 10);
        cylinder(counter, p.berry, x, 0.53, 0, 0.216, 0.26, 0.083, 10);
        daisy(counter, p, p.brass, x, 0.29, 0.254, 0.088);
        break;
      case 3: {
        const tiers = 1 + (i % 3);
        cylinder(counter, p.brass, x, 0.027, 0, 0.373, 0.32, 0.054, 12);
        for (let tier = 0; tier < tiers; tier++) {
          const r = 0.312 - 0.058 * tier;
          const h = 0.144 + 0.196 * tier;
          cylinder(counter, i % 2 ? p.berry : p.wood, x, h, 0, r, r, 0.18, 12);
          cylinder(
            counter,
            p.pale,
            x,
            h + 0.079,
            0,
            r + 0.01,
            r + 0.018,
            0.072,
            12,
          );
        }
        ball(counter, p.berry, x, 0.132 + 0.196 * tiers, 0, 0.082);
        break;
      }
      case 4: {
        const height = 0.423 + (i % 3) * 0.19;
        block(counter, hue, x, height / 2, 0, 0.69, height, 0.61);
        block(counter, p.brass, x, height / 2, 0, 0.08, height + 0.015, 0.621);
        for (const side of [-1, 1]) {
          ring(
            counter,
            p.brass,
            x + side * 0.107,
            height + 0.091,
            0,
            0.112,
            0.026,
            false,
            10,
          ).scale.y = 0.6;
        }
        break;
      }
      case 5:
        cylinder(counter, hue, x, 0.042, 0, 0.398, 0.398, 0.069, 12);
        cylinder(counter, hue, x, 0.405, 0, 0.021, 0.28, 0.68, 12);
        cylinder(counter, p.brass, x, 0.181, 0, 0.228, 0.258, 0.088, 12);
        ball(counter, p.lamp, x, 0.762, 0, 0.053);
    }
  }
}

function canopy(stall: T.Group, p: Paint, hue: T.Material) {
  for (let i = -5; i <= 5; i++) {
    const cloth = i % 2 === 0 ? hue : p.pale;
    const x = i * 0.5;
    for (const side of [-1, 1]) {
      block(
        stall,
        cloth,
        x,
        3.54,
        side * 0.91,
        0.502,
        0.097,
        1.987,
      ).rotation.x = side * 0.38;
      block(stall, cloth, x, 3.008, side * 1.786, 0.502, 0.392, 0.076);
      cylinder(
        stall,
        cloth,
        x,
        2.822,
        side * 1.786,
        0.251,
        0.251,
        0.076,
        12,
      ).rotation.x = turn / 4;
    }
  }
  block(stall, p.brass, 0, 3.958, 0, 5.63, 0.094, 0.113);
  for (const side of [-1, 1]) {
    const x = side * 2.293;
    bar(stall, p.iron, [x, 3.3, 0], [x, 4.676, 0], 0.038);
    markLantern(ball(stall, p.lamp, x, 4.72, 0, 0.093));
    block(stall, hue, x + 0.246, 4.407, 0, 0.49, 0.248, 0.033);
    for (const end of [-1, 1]) {
      bar(stall, p.iron, [x, 3.122, end * 1.7], [x, 3.849, 0], 0.077);
    }
  }
}

function booth(
  root: T.Group,
  p: Paint,
  index: number,
  hue: T.Material,
  label: Lettering,
) {
  const { x, z } = stalls[index];
  const stall = group(root, x, 0, z);
  stall.rotation.y = x < lane ? turn / 4 : -turn / 4;
  panel(stall, p.shadow, 0, 0.032, 0, 8.2, 6.64).rotation.x = -turn / 4;
  block(stall, p.wood, 0, 0.105, 0, 4.81, 0.21, 2.81);
  block(stall, p.iron, 0, 0.55, 0.941, 4.68, 0.9, 0.87);
  block(stall, hue, 0, 0.626, 1.388, 4.42, 0.61, 0.033);
  for (const sign of [-1, 1]) {
    block(stall, p.wood, 0, 0.617 + sign * 0.297, 1.419, 4.41, 0.049, 0.03);
    for (const end of [-1, 1]) {
      const x = sign * 2.298;
      block(stall, p.wood, x, 1.664, end * 1.23, 0.154, 3.316, 0.168);
      block(stall, p.brass, x, 1.215, end * 1.23, 0.177, 0.137, 0.197);
    }
    const bulb = cylinder(
      stall,
      p.lamp,
      sign * 1.943,
      2.495,
      1.476,
      0.141,
      0.097,
      0.34,
      6,
    );
    cylinder(
      stall,
      p.brass,
      sign * 1.943,
      2.715,
      1.476,
      0.067,
      0.176,
      0.121,
      6,
    );
    markLantern(
      bulb,
      panel(stall, p.halo, sign * 1.943, 2.47, 1.62, 1.47, 1.54),
    );
  }
  block(stall, p.wood, 0, 1.025, 0.963, 4.89, 0.138, 0.994);
  block(stall, p.brass, 0, 1.025, 1.462, 4.83, 0.045, 0.028);
  block(stall, p.wood, 0, 1.568, -1.28, 4.57, 2.966, 0.107);
  for (let i = -3; i <= 3; i++) {
    block(stall, p.iron, i * 0.647, 1.6, -1.36, 0.038, 2.835, 0.05);
    block(stall, p.walls[0], i * 0.601, 1.254, -0.915, 0.44, 0.46, 0.395);
    cylinder(
      stall,
      i % 2 ? p.blossoms : p.pale,
      i * 0.614,
      2.068,
      -0.932,
      0.13,
      0.17,
      0.433,
      7,
    );
  }
  for (const y of [0.945, 1.791]) {
    block(stall, p.iron, 0, y, -0.947, 4.604, 0.092, 0.526);
  }
  for (const x of [-1.25, 0, 1.25]) {
    daisy(stall, p, x ? p.brass : p.pale, x, 0.625, 1.418, x ? 0.144 : 0.224);
  }
  canopy(stall, p, hue);
  block(stall, p.brass, 0, 2.716, 1.884, 3.323, 0.664, 0.142);
  label(stall, index, 2.716, 1.961, 3.236);
  wares(stall, p, index);
}

function flowerCart(fixed: T.Group, p: Paint, index: number) {
  const { x, z } = carts[index];
  const cart = group(fixed, x, 0, z);
  if (z > 0) {
    cart.rotation.y = Math.PI;
  }
  panel(cart, p.shadow, 0, 0.038, 0, 5.75, 3.04).rotation.x = -turn / 4;
  for (const x of [-1.061, 1.061]) {
    bar(cart, p.iron, [x, 0.47, -0.75], [x, 0.47, 0.75], 0.07);
    for (const z of [-0.795, 0.795]) {
      ring(cart, p.wood, x, 0.471, z, 0.419, 0.053, false, 14);
      ball(cart, p.brass, x, 0.471, z, 0.112);
      for (let j = 0; j < 4; j++) {
        block(cart, p.iron, x, 0.471, z, 0.805, 0.044, 0.05).rotation.z =
          (j * turn) / 8;
      }
    }
  }
  block(cart, p.wood, 0, 0.819, 0, 3.35, 0.496, 1.443);
  for (const z of [-0.741, 0.741]) {
    block(cart, p.brass, 0, 0.967, z, 3.355, 0.069, 0.038);
    block(cart, p.iron, 0, 0.663, z, 3.355, 0.072, 0.035);
  }
  const front = index % 2 ? p.pale : p.walls[0];
  const back = index % 2 ? p.berry : p.pale;
  for (let i = -2; i <= 2; i++) {
    const bunch = group(cart, i * 0.632, 0.991, 0.283);
    bunch.scale.setScalar(0.9);
    bouquet(bunch, p, i % 2 ? front : back, 0, 0, 0);
    ball(cart, p.pine, i * 0.625, 1.281, -0.291, 0.35, 0.33, 0.36);
    const rear = group(cart, i * 0.625, 1.42, -0.583);
    rear.rotation.y = Math.PI;
    daisy(rear, p, i % 2 ? p.pale : p.blossoms, 0, 0, 0, 0.23);
  }
}

// The lamps sit above the walkable centre. Attach each string to the two
// actual roof crests so the catenary also follows the staggered stalls.
function lanternRow(
  fixed: T.Group,
  p: Paint,
  row: number,
  hue: T.Material,
  label: Lettering,
) {
  const left = stalls[row * 2];
  const right = stalls[row * 2 + 1];
  const height = row === 1 ? 6.58 : 4.68;
  if (row === 1) {
    for (const stand of [left, right]) {
      bar(
        fixed,
        p.iron,
        [stand.x, 4.62, stand.z + 2.293],
        [stand.x, height, stand.z + 2.293],
        0.044,
      );
      markLantern(ball(fixed, p.lamp, stand.x, height, stand.z + 2.293, 0.12));
    }
  }
  function anchor(i: number): [number, number, number] {
    const t = i / 16;
    return [
      T.MathUtils.lerp(left.x, right.x, t),
      height - 2.64 * t * (1 - t),
      T.MathUtils.lerp(left.z, right.z, t) + 2.293,
    ];
  }
  for (let i = 0; i < 16; i++) {
    bar(fixed, p.iron, anchor(i), anchor(i + 1), 0.018);
    const [x, y, z] = anchor(i + 0.5);
    markLantern(ball(fixed, i % 4 ? p.lamp : p.azure, x, y - 0.085, z, 0.083));
    if (i % 2 === 0 && (row !== 1 || Math.abs(i - 8) > 3)) {
      const flag = block(
        fixed,
        i % 4 ? hue : p.pale,
        x,
        y - 0.421,
        z,
        0.33,
        0.33,
        0.023,
      );
      flag.rotation.z = turn / 8;
    }
  }
  if (row === 1) {
    const [x, y, z] = anchor(8);
    const sign = group(fixed, x, y, z);
    for (const side of [-1, 1]) {
      bar(
        sign,
        p.brass,
        [side * 2.08, 0.012, 0],
        [side * 2.08, -0.396, 0],
        0.024,
      );
    }
    block(sign, p.brass, 0, -0.819, 0, 5.27, 1.067, 0.133);
    label(sign, stalls.length, -0.819, 0.071, 5.15);
    const reverse = group(sign);
    reverse.rotation.y = Math.PI;
    label(reverse, stalls.length, -0.819, 0.071, 5.15);
  }
}

function gateway(fixed: T.Group, p: Paint, label: Lettering) {
  for (const post of pillars) {
    const base = group(fixed, post.x, 0, post.z);
    cylinder(base, p.stone, 0, 0.215, 0, 0.397, 0.46, 0.43, 8);
    cylinder(base, p.wood, 0, 2.77, 0, 0.152, 0.24, 4.92, 8);
    for (const height of [0.53, 1.43, 3.218, 4.57, 5.218]) {
      cylinder(base, p.brass, 0, height, 0, 0.278, 0.295, 0.125, 8);
    }
    const bulb = cylinder(base, p.lamp, 0, 5.577, 0, 0.329, 0.214, 0.638, 8);
    cylinder(base, p.iron, 0, 6.08, 0, 0.057, 0.436, 0.381, 8);
    ball(base, p.brass, 0, 6.337, 0, 0.105);
    const halo = panel(base, p.halo, 0.362, 5.61, 0, 2.47, 2.47);
    halo.rotation.y = turn / 4;
    markLantern(bulb, halo);
  }
  const arch = group(fixed, entry.x, 0, entry.z);
  arch.rotation.y = turn / 4;
  block(arch, p.wood, 0, 4.267, 0, 7.364, 0.448, 0.393);
  block(arch, p.brass, 0, 4.478, 0, 7.419, 0.079, 0.418);
  for (const side of [-1, 1]) {
    bar(arch, p.wood, [side * 3.5, 2.86, 0], [side * 2.32, 4.174, 0], 0.126);
    daisy(arch, p, p.blossoms, side * 3.196, 4.244, 0.237, 0.413);
  }
  block(arch, p.brass, 0, 4.33, 0, 5.45, 1.084, 0.453);
  label(arch, stalls.length, 4.33, 0.239, 5.33);
  for (let j = -4; j <= 4; j++) {
    daisy(
      arch,
      p,
      j % 2 ? p.pale : p.blossoms,
      j * 0.578,
      5.04 - 0.016 * j * j,
      0,
      0.341,
    );
  }
}

// Bake only this moving bouquet separately so its strings stay tied to the cart.
function balloons(root: T.Group, p: Paint) {
  const shape = group(root, -42.93, 1.32, 4.79);
  for (let i = 0; i < 7; i++) {
    const angle = (i * turn) / 6;
    const spread = i === 6 ? 0 : 0.98;
    const x = Math.cos(angle) * spread;
    const z = Math.sin(angle) * spread;
    const y = i === 6 ? 5.24 : 3.58 + 0.86 * (i % 2);
    const tint = [
      p.berry,
      p.brass,
      p.pine,
      p.pale,
      p.blossoms,
      p.slate,
      p.berry,
    ][i];
    bar(shape, p.iron, [0, 0, 0], [x, y - 0.476, z], 0.013);
    ball(shape, tint, x, y, z, 0.474, 0.596, 0.474);
    cylinder(shape, tint, x, y - 0.598, z, 0.026, 0.102, 0.144, 7);
    ball(shape, p.pale, x - 0.187, y + 0.233, z - 0.377, 0.058, 0.123, 0.028);
  }
  bake(shape);
  return shape;
}

export function* market(root: T.Group, fixed: T.Group, p: Paint) {
  const label = lettering();
  const violet = surface(0x743c9b);
  const gold = surface(0xeb9029);
  const fabric = [p.berry, p.pine, gold, p.blossoms, p.slate, violet];
  stalls.forEach((_, i) => booth(fixed, p, i, fabric[i], label));
  yield;
  carts.forEach((_, i) => flowerCart(fixed, p, i));
  for (let row = 0; row < 3; row++) {
    lanternRow(fixed, p, row, fabric[row * 2], label);
  }
  gateway(fixed, p, label);
  const bunch = balloons(root, p);
  return (time: number, season: Season) => {
    const breeze = season === "autumn" ? 0.078 : 0.053;
    bunch.rotation.z = Math.sin(time * 1.41) * breeze;
    bunch.rotation.x = Math.sin(time * 1.06 + 0.8) * breeze;
    bunch.rotation.y = Math.cos(time * 0.63) * 0.18;
  };
}
