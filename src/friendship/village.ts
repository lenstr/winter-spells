import * as T from "three";
import { rings } from "../character/model";
import {
  bake,
  ball,
  bar,
  block,
  curve,
  cylinder,
  group,
  lathe,
  lit,
  mesh,
  panel,
  radial,
  ring,
  star,
  surface,
  turn,
  type Point,
} from "../rooms/workshop";
import { sides, type Obstacle } from "./kingdomPlan";

const pearl = surface(0xffefd7);
const mint = surface(0x82e0d9);
const blush = surface(0xffb6ae);
const lapis = surface(0x202c68);
const jade = surface(0x079389);
const berry = surface(0xb21d58);
const iris = surface(0x7138bc);
const blue = surface(0x1758bb);
const kelp = surface(0x0fbf92);
const gleam = radial(0xff9a52, 0.49);
const gold = surface(0xffc054, 0.32, 0.28);
gold.emissive.setHex(0x72330c);
const amber = lit(0xffa846, 3.1);
const azure = lit(0x57ffe7, 2.3);
const rose = lit(0xff88a2, 2.1);

const houses = [
  {
    x: -15,
    z: 9.9,
    yaw: 0.78,
    scale: 1,
    style: "conch",
    tile: berry,
    wall: pearl,
  },
  {
    x: -21.8,
    z: 4,
    yaw: 1.57,
    scale: 0.89,
    style: "lotus",
    tile: jade,
    wall: blush,
  },
  {
    x: -14.6,
    z: -1.5,
    yaw: -0.17,
    scale: 0.94,
    style: "bell",
    tile: blue,
    wall: mint,
  },
  {
    x: -19.1,
    z: -9.4,
    yaw: 0.63,
    scale: 1.12,
    style: "lotus",
    tile: iris,
    wall: pearl,
  },
  {
    x: 15.5,
    z: 10.1,
    yaw: -0.82,
    scale: 0.94,
    style: "lotus",
    tile: iris,
    wall: mint,
  },
  {
    x: 21.9,
    z: 3.9,
    yaw: -1.72,
    scale: 1.08,
    style: "bell",
    tile: berry,
    wall: pearl,
  },
  {
    x: 15,
    z: -2.6,
    yaw: 0.12,
    scale: 1.03,
    style: "conch",
    tile: jade,
    wall: blush,
  },
  {
    x: 21,
    z: -9.7,
    yaw: -0.76,
    scale: 0.89,
    style: "bell",
    tile: blue,
    wall: pearl,
  },
] as const;

type House = (typeof houses)[number];
const wallRadius = 1.71;
const eaves = -1.29;
const sill = -6.17;

// Keep the shopfronts out of the two direct swims to the outer gardens.
// Include the window boxes in the clearance, but leave the steps swimmable.
export const villageBlocks: Obstacle[] = houses.map(({ x, z, scale }) => ({
  x,
  z,
  radius: (wallRadius + 0.31) * scale,
}));

function foundation(home: T.Group, tile: T.Material) {
  lathe(
    home,
    lapis,
    [
      [2.28, -10.58],
      [1.71, -9.74],
      [1.42, -7.52],
      [2.11, -6.88],
      [2.24, sill],
    ],
    24,
  );
  cylinder(home, tile, 0, sill - 0.25, 0, 2.33, 2.27, 0.4, 24);
  cylinder(home, pearl, 0, sill - 0.06, 0, 2.32, 2.36, 0.14, 24);
  ring(home, gold, 0, sill - 0.42, 0, 2.29, 0.053, true, 24);
  for (let i = 0; i < 10; i++) {
    const buttress = group(home);
    buttress.rotation.y = (turn * i) / 10;
    ball(buttress, tile, 0, -8.34, 1.48, 0.36, 1.88, 0.26);
    ball(buttress, azure, 0, -7.36, 1.81, 0.082, 0.22, 0.075);
  }
  for (let i = 0; i < 3; i++) {
    const y = sill - 0.12 - 0.23 * i;
    const z = 2.03 + 0.26 * i;
    cylinder(home, pearl, 0, y, z, 0.94, 0.84, 0.23, 16);
    cylinder(home, gold, 0, y + 0.068, z, 0.942, 0.942, 0.043, 16);
  }
}

function finial(parent: T.Group, style: House["style"]) {
  cylinder(parent, gold, 0, 0, 0, 0.042, 0.079, 0.58, 8);
  ball(parent, gold, 0, 0.065, 0, 0.157);
  const jewel = group(parent, 0, 0.497, 0);
  if (style === "conch") {
    ball(jewel, gold, -0.08, 0, 0, 0.46, 0.26, 0.106);
    for (const sign of sides) {
      ball(jewel, gold, 0.45, 0.112 * sign, 0, 0.106, 0.272, 0.056).rotation.z =
        -0.75 * sign;
      ball(jewel, azure, -0.29, 0.05, 0.094 * sign, 0.065);
    }
  } else if (style === "lotus") {
    ball(jewel, amber, 0, 0.07, 0, 0.307);
    for (let i = 0; i < 6; i++) {
      const petal = group(jewel);
      petal.rotation.y = (turn * i) / 6;
      ball(petal, gold, 0, -0.068, 0.314, 0.154, 0.339, 0.081).rotation.x =
        0.95;
    }
  } else {
    star(jewel, amber, 0, 0, 0, 0.44);
    ring(jewel, gold, 0, 0, 0, 0.388, 0.048, false, 16);
  }
}

// Twist each seam with the shell itself. The bell roof flares out, the
// lotus has a rounded shoulder, and the conch curls away from its base.
function shellRoof(home: T.Group, { style, tile }: House) {
  const roof = group(home, 0, eaves, 0);
  const conch = style === "conch";
  const lotus = style === "lotus";
  const height = conch ? 3.26 : lotus ? 2.31 : 2.74;
  const ribs = lotus ? 12 : 9;
  const twist = conch ? 2.71 : lotus ? 0 : 0.46;
  function sample(angle: number, t: number): Point {
    const fold = Math.cos(angle * ribs);
    const flare = lotus
      ? Math.sqrt(1 - t ** 2)
      : (1 - t) ** (conch ? 0.97 : 1.84);
    const radius = 0.032 + flare * (2.276 + 0.101 * fold);
    const offset = conch ? 0.96 * t ** 3 : 0;
    const y = t * height - 0.105 * fold * (1 - t) ** 4;
    return [
      offset + radius * Math.sin(angle + t * twist),
      y,
      radius * Math.cos(angle + t * twist),
    ];
  }
  const cap = rings(15, ribs * 6, (angle, row) => sample(angle, row / 14));
  mesh(roof, cap, tile, 0, 0, 0);
  const underside = rings(2, ribs * 6, (angle, row) => {
    if (row === 0) {
      return [1.83 * Math.sin(angle), -0.268, 1.83 * Math.cos(angle)];
    }
    return sample(angle, 0);
  });
  mesh(roof, underside, lapis, 0, 0, 0);
  cylinder(roof, lapis, 0, -0.118, 0, 1.83, 1.83, 0.283, 32);
  ring(roof, gold, 0, -0.268, 0, 1.84, 0.073, true, 32);
  for (let i = 0; i < ribs; i++) {
    const a = (i * turn) / ribs;
    const line = Array.from({ length: 15 }, (_, j) => sample(a, j / 14));
    curve(roof, gold, line, 0.04, 17);
    const [x, y, z] = line[0];
    ball(roof, i % 2 ? amber : azure, x, y, z, 0.122);
    const edge = Array.from({ length: 7 }, (_, j) =>
      sample(a + (turn * j) / (ribs * 6), 0),
    );
    curve(roof, gold, edge, 0.052, 6);
  }
  finial(group(roof, conch ? 0.96 : 0, height, 0), style);
}

function windowBox(parent: T.Group, tile: T.Material) {
  block(parent, tile, 0, -0.834, 0.028, 1.08, 0.26, 0.46);
  block(parent, gold, 0, -0.738, 0.038, 1.12, 0.074, 0.47);
  for (let i = -2; i <= 2; i++) {
    const x = 0.207 * i;
    ball(parent, kelp, x, -0.577, 0.194, 0.1, 0.262, 0.058).rotation.z =
      -0.5 * i;
    ball(
      parent,
      i % 2 ? rose : amber,
      x,
      -0.62 - Math.sin(i * 2.64) * 0.09,
      0.225,
      0.109,
    );
  }
}

function portholes(home: T.Group, { style, tile }: House) {
  for (let i = 1; i < 6; i++) {
    const wall = group(home);
    wall.rotation.y = (i * turn) / 6;
    const window = group(wall, 0, -3.923, wallRadius);
    const stretch = style === "lotus" ? 1 : 1.265;
    const frame = group(window);
    frame.scale.y = stretch;
    const shade = i % 2 === 0 ? azure : amber;
    ball(frame, lapis, 0, 0, -0.074, 0.702, 0.702, 0.207);
    ball(frame, shade, 0, 0, 0.052, 0.548, 0.548, 0.107);
    ring(frame, gold, 0, 0, 0.113, 0.531, 0.059, false, 20);
    const bars = group(frame, 0, 0, 0.155);
    bars.rotation.z = style === "bell" ? Math.PI / 4 : 0;
    block(bars, gold, 0, 0, 0, 0.063, 1.053, 0.051);
    block(bars, gold, 0, 0, 0, 1.053, 0.063, 0.052);
    ball(bars, tile, 0, 0, 0.052, 0.101);
    if (i % 2) {
      panel(frame, gleam, 0, 0, 0.213, 1.92, 1.92);
      windowBox(frame, tile);
    } else {
      for (const side of sides) {
        const shutter = group(frame, side * 0.71, 0, -0.113);
        shutter.rotation.y = side * 0.46;
        for (let j = -2; j <= 2; j++) {
          block(shutter, tile, 0, 0.167 * j, 0, 0.234, 0.148, 0.094);
        }
      }
    }
  }
  for (let i = 0; i < 6; i++) {
    const post = group(home);
    post.rotation.y = ((i - 0.5) * turn) / 6;
    bar(
      post,
      tile,
      [0, sill, wallRadius],
      [0, eaves - 0.19, wallRadius],
      0.075,
    );
    ball(post, gold, 0, -2.055, wallRadius, 0.124, 0.267, 0.111);
    ball(post, i % 2 ? amber : azure, 0, -2.055, wallRadius + 0.092, 0.072);
  }
}

function awning(door: T.Group, tile: T.Material) {
  const canopy = group(door, 0, 3.86, -0.526);
  for (let i = -3; i <= 3; i++) {
    const x = i * 0.364;
    const colour = i % 2 ? pearl : tile;
    const drop = 0.016 * i ** 2;
    const stripe = rings(8, 10, (angle, j) => {
      const t = j / 7;
      return [
        x + 0.192 * Math.sin(angle),
        -drop - 0.358 * Math.sqrt(t) - 0.129 * Math.cos(angle),
        0.967 * t,
      ];
    });
    mesh(canopy, stripe, colour, 0, 0, 0);
    ball(canopy, colour, x, -drop - 0.395, 0.967, 0.184, 0.168, 0.052);
    ball(canopy, gold, x, -drop - 0.569, 0.967, 0.047);
  }
  for (const sign of sides) {
    bar(
      canopy,
      gold,
      [sign * 0.98, -0.8, -0.21],
      [sign * 1.24, -0.534, 0.967],
      0.038,
    );
    const lantern = group(canopy, sign * 1.039, -0.526, 0.551);
    cylinder(lantern, gold, 0, -0.203, 0, 0.021, 0.021, 0.43, 6);
    cylinder(lantern, gold, 0, -0.335, 0, 0.045, 0.191, 0.174, 8);
    ball(lantern, amber, 0, -0.54, 0, 0.161, 0.212, 0.16);
    ball(lantern, gold, 0, -0.75, 0, 0.08);
    panel(lantern, gleam, 0, -0.54, 0.158, 1.42, 1.42);
  }
}

function porch(home: T.Group, { tile, style }: House) {
  const door = group(home, 0, sill, wallRadius);
  for (const sign of sides) {
    curve(
      door,
      gold,
      [
        [0, 4.118, 0.014],
        [sign * 0.49, 4.211, -0.018],
        [sign * 0.82, 4.513, -0.14],
      ],
      0.034,
      7,
    );
  }
  ball(door, tile, 0, 4.219, -0.025, 0.244, 0.245, 0.114);
  ball(door, amber, 0, 4.219, 0.065, 0.146);
  const arch = new T.Shape();
  arch.moveTo(-0.74, 0);
  arch.lineTo(-0.74, 1.87);
  arch.absarc(0, 1.87, 0.74, Math.PI, 0, true);
  arch.lineTo(0.74, 0);
  arch.closePath();
  const leaf = new T.ExtrudeGeometry(arch, {
    depth: 0.28,
    bevelEnabled: false,
    curveSegments: 10,
  });
  mesh(door, leaf, lapis, 0, 0, -0.224).scale.set(1.235, 1.076, 1);
  mesh(door, leaf, gold, 0, 0, -0.194).scale.set(1.104, 1.04, 1);
  mesh(door, leaf, tile, 0, 0, -0.168);
  for (let i = -2; i <= 2; i++) {
    block(door, lapis, 0.24 * i, 0.657, 0.117, 0.019, 1.31, 0.014);
  }
  for (const y of [0.226, 1.265]) {
    block(door, gold, 0, y, 0.131, 1.53, 0.066, 0.039);
  }
  ring(door, gold, 0, 1.907, 0.141, 0.416, 0.053, false, 16);
  ball(door, lapis, 0, 1.907, 0.121, 0.418, 0.418, 0.067);
  star(
    door,
    style === "bell" ? rose : azure,
    0,
    1.907,
    0.201,
    0.355,
    style === "lotus" ? 8 : 5,
  );
  ring(door, gold, 0.449, 0.903, 0.184, 0.104, 0.036, false, 10);
  ball(door, gold, 0.449, 1.023, 0.192, 0.067);
  awning(door, tile);
}

function festoon(root: T.Group, from: House, to: House) {
  function bead(t: number): Point {
    return [
      T.MathUtils.lerp(from.x, to.x, t),
      -0.443 - 0.75 * Math.sin(Math.PI * t),
      T.MathUtils.lerp(from.z, to.z, t),
    ];
  }
  curve(
    root,
    gold,
    [bead(0), bead(0.25), bead(0.5), bead(0.75), bead(1)],
    0.025,
    14,
  );
  for (let i = 3; i <= 10; i++) {
    const [x, y, z] = bead(i / 13);
    const lamp = group(root, x, y, z);
    const glass = [amber, rose, azure][i % 3];
    ball(lamp, gold, 0, 0, 0, 0.067);
    ball(lamp, glass, 0, -0.143, 0, 0.106, 0.147, 0.106);
  }
}

export function pearlVillage() {
  const root = new T.Group();
  root.name = "Деревня жемчужных раковин";
  const shadow = radial(0x05134d, 0.84, true);
  for (const [i, house] of houses.entries()) {
    const { x, z, yaw, scale, tile, wall } = house;
    const home = group(root, x, 0, z);
    home.rotation.y = yaw;
    home.scale.set(scale, 1, scale);
    panel(home, shadow, 0, -10.457, 0, 10, 10).rotation.x = -Math.PI / 2;
    foundation(home, tile);
    cylinder(
      home,
      wall,
      0,
      (sill + eaves) / 2,
      0,
      wallRadius,
      wallRadius,
      eaves - sill,
      32,
    );
    shellRoof(home, house);
    portholes(home, house);
    porch(home, house);
    if (i % 4 !== 0) {
      festoon(root, houses[i - 1], house);
    }
  }
  const porcelain = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.39,
  });
  const light = new T.MeshBasicMaterial({ vertexColors: true });
  bake(root, undefined, (mat) => {
    if (mat === gold || mat.transparent) {
      return { material: mat };
    }
    return {
      material: mat instanceof T.MeshBasicMaterial ? light : porcelain,
      tint: mat.color,
    };
  });
  return root;
}
