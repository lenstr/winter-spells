import * as T from "three";
import {
  bake,
  ball,
  bar,
  block,
  curve,
  cylinder,
  group,
  lit,
  mesh,
  panel,
  radial,
  ring,
  star,
  surface,
  type Point,
} from "../rooms/workshop";
import { furnishCottage } from "./cottageInteriors";
import {
  cottageHalfDepth as depth,
  cottageHalfOpening as opening,
  cottageHalfWidth as width,
  cottageThickness as thickness,
  neighbors,
  openCottages,
} from "./cottagePlan";

export { villageBlocks } from "./cottagePlan";

const pearl = surface(0xffefd7);
const mint = surface(0x9de6da);
const blush = surface(0xffc7aa);
const lapis = surface(0x202c68);
const jade = surface(0x137f81);
const berry = surface(0xb22d58);
const iris = surface(0x613ba4);
const blue = surface(0x2159af);
const kelp = surface(0x0fbf92);
const oak = surface(0x532c36);
const cedar = surface(0x9e5140);
const stone = surface(0xc9a68e);
const gleam = radial(0xff9a52, 0.49);
const shadow = radial(0x05134d, 0.84, true);
const gold = surface(0xffc054, 0.32, 0.28);
gold.emissive.setHex(0x72330c);
const amber = lit(0xffb862, 2.45);
const azure = lit(0x80fbe8, 1.86);
const rose = lit(0xff88a2, 1.85);
const sides = [-1, 1];
const eaves = 5.2;
const rise = 2.64;

function pediment() {
  const shape = new T.Shape();
  shape.moveTo(-width, 0);
  shape.lineTo(0, rise);
  shape.lineTo(width, 0);
  shape.closePath();
  return new T.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: false,
  });
}

function lintel() {
  const shape = new T.Shape();
  shape.moveTo(-opening, eaves);
  shape.lineTo(-opening, 4.49);
  shape.quadraticCurveTo(0, 5.48, opening, 4.49);
  shape.lineTo(opening, eaves);
  shape.closePath();
  return new T.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: false,
  });
}

const gable = pediment();
const arch = lintel();

function roof(
  home: T.Group,
  tile: T.Material,
  wall: T.Material,
  chimneySide: number,
) {
  const pitch = Math.atan2(rise, width);
  const length = Math.hypot(rise, width);
  for (const side of sides) {
    mesh(home, gable, wall, 0, eaves, side * depth - thickness / 2);
    const slope = group(home, (side * width) / 2, eaves + rise / 2, 0);
    slope.rotation.z = -side * pitch;
    block(slope, oak, side * 0.25, 0, 0, length + 0.61, 0.23, 8.67);
    for (let row = 0; row < 7; row++) {
      const rowX = side * (row * 0.779 - 2.03);
      const strip = group(slope, rowX, 0.181, 0);
      strip.rotation.z = side * 0.094;
      block(strip, tile, 0, 0, 0, 0.825, 0.147, 8.68);
      for (let seam = -4; seam <= 4; seam++) {
        const z = seam * 0.933 + (row % 2 ? 0.229 : -0.229);
        block(strip, tile, 0, 0.075, z, 0.82, 0.053, 0.062);
      }
    }
    for (const z of [-4.37, 4.37]) {
      block(slope, cedar, side * 0.25, 0.037, z, length + 0.72, 0.47, 0.168);
      block(
        slope,
        gold,
        side * 0.25,
        0.016,
        z * 1.023,
        length + 0.72,
        0.059,
        0.035,
      );
    }
    block(
      slope,
      gold,
      side * (length / 2 + 0.54),
      0.162,
      0,
      0.132,
      0.133,
      8.68,
    );
  }
  bar(
    home,
    gold,
    [0, eaves + rise + 0.21, -4.46],
    [0, eaves + rise + 0.21, 4.46],
    0.189,
  );
  const stack = group(home, 2.14 * chimneySide, 6.19, -1.78);
  block(stack, stone, 0, 0.96, 0, 0.83, 2.19, 0.9);
  for (let i = 0; i < 4; i++) {
    block(
      stack,
      cedar,
      i % 2 ? 0.177 : -0.13,
      0.744 + 0.276 * i,
      0.46,
      0.387,
      0.212,
      0.06,
    );
  }
  block(stack, oak, 0, 1.921, 0, 1.02, 0.14, 1.12);
  block(stack, cedar, 0, 2.121, 0, 1.16, 0.258, 1.167);
  block(stack, lapis, 0, 2.258, 0, 0.74, 0.019, 0.757);
}

function glass(parent: T.Group, tile: T.Material, shutters: boolean) {
  block(parent, oak, 0, 0, 0, 1.37, 2.27, 0.14);
  block(parent, amber, 0, 0, 0.08, 1.133, 2.032, 0.05);
  block(parent, oak, 0, 0, 0.122, 0.073, 2.085, 0.073);
  for (const side of sides) {
    block(parent, oak, 0, side * 0.35, 0.127, 1.18, 0.07, 0.064);
    if (shutters) {
      const shutter = group(parent, side * 0.887, 0, 0.092);
      shutter.rotation.y = side * -0.32;
      block(shutter, tile, 0, 0, 0, 0.374, 2.09, 0.122);
      for (const y of [-0.755, 0.755]) {
        block(shutter, gold, 0, y, 0.069, 0.335, 0.068, 0.04);
      }
    }
  }
  block(parent, cedar, 0, -1.182, 0.136, 1.67, 0.133, 0.438);
  panel(parent, gleam, 0, -0.066, 0.246, 2.82, 3.42);
}

function garden(parent: T.Group, tile: T.Material) {
  block(parent, tile, 0, 0.271, 0.287, 1.873, 0.543, 0.726);
  block(parent, gold, 0, 0.526, 0.287, 1.94, 0.068, 0.777);
  for (let i = -3; i <= 3; i++) {
    const sprig = group(parent, i * 0.231, 0.543, 0.326);
    sprig.rotation.z = -0.146 * i;
    const h = 0.506 + Math.cos(i * 2.52) * 0.127;
    bar(sprig, jade, [0, 0, 0], [0, h, 0], 0.043);
    for (const side of sides) {
      ball(sprig, kelp, 0.063 * side, 0.17, 0, 0.067, 0.182, 0.076).rotation.z =
        -side * 0.57;
    }
    ball(sprig, i % 2 ? rose : azure, 0, h, 0, 0.102, 0.137, 0.097);
  }
}

function shuttersAndBeams(
  home: T.Group,
  tile: T.Material,
  accessible: boolean,
) {
  for (const side of sides) {
    const flank = group(home, side * width, 0, 0);
    flank.rotation.y = (side * Math.PI) / 2;
    for (const z of [-depth, 0, depth]) {
      block(flank, oak, z, eaves / 2, 0.061, 0.38, eaves, 0.32);
      block(flank, stone, z, 0.45, 0.074, 0.439, 0.9, 0.426);
    }
    for (const y of [0.227, 1.071, 4.735]) {
      block(flank, cedar, 0, y, 0.156, 2 * depth, 0.205, 0.162);
    }
    for (const sign of sides) {
      glass(group(flank, sign * 1.9, 2.715, 0.19), tile, true);
      if (accessible) {
        const inside = group(flank, sign * 1.9, 2.715, -0.19);
        inside.rotation.y = Math.PI;
        glass(inside, tile, false);
      }
    }
    const face = group(home, 0, 0, side * depth);
    face.rotation.y = side < 0 ? Math.PI : 0;
    block(face, oak, 0, eaves - 0.08, 0.18, width * 2, 0.233, 0.187);
    for (const sign of sides) {
      const panelX = (sign * (width + opening)) / 2;
      block(face, oak, sign * 1.796, 2.59, 0.169, 0.22, 5.18, 0.18);
      block(face, cedar, panelX, 0.51, 0.176, 2.33, 1.02, 0.164);
      glass(group(face, panelX, 2.736, 0.192), tile, false);
      if (side > 0) {
        garden(group(face, panelX, 0, 0.173), tile);
      }
      bar(
        face,
        cedar,
        [sign * 1.796, 4.274, 0.202],
        [sign * 3.795, 5.086, 0.202],
        0.1,
      );
    }
    ball(face, amber, 0, 6.271, 0.15, 0.639, 0.639, 0.071);
    ring(face, oak, 0, 6.271, 0.196, 0.647, 0.12, false, 24);
    ring(face, gold, 0, 6.271, 0.259, 0.514, 0.041, false, 24);
    star(face, tile, 0, 6.271, 0.241, 0.473, tile === berry ? 5 : 8);
    panel(face, gleam, 0, 6.271, 0.335, 2.501, 2.501);
  }
}

function porch(home: T.Group, tile: T.Material, accessible: boolean) {
  const entrance = group(home, 0, 0, depth);
  if (!accessible) {
    block(entrance, oak, 0, 2.223, 0.114, opening * 2, 4.446, 0.161);
    for (let i = 0; i < 8; i++) {
      block(entrance, tile, (i - 3.5) * 0.42, 2.19, 0.198, 0.39, 4.37, 0.075);
    }
    for (const sign of sides) {
      for (const y of [0.71, 3.73]) {
        block(entrance, cedar, sign * 0.832, y, 0.25, 1.61, 0.232, 0.111);
      }
      ring(entrance, gold, sign * 0.305, 1.92, 0.341, 0.137, 0.041);
    }
  }
  for (const sign of sides) {
    const frame = group(entrance, sign * (opening + 0.066), 0, 0);
    block(frame, oak, 0, 2.269, 0, 0.198, 4.538, 0.486);
    block(frame, gold, 0, 2.269, 0.251, 0.053, 4.538, 0.045);
    const light = group(frame, sign * 0.227, 3.682, 0.57);
    block(light, oak, 0, 0.49, -0.161, 0.114, 0.114, 0.663);
    cylinder(light, gold, 0, 0.313, 0, 0.067, 0.291, 0.279, 6);
    cylinder(light, amber, 0, -0.064, 0, 0.201, 0.18, 0.483, 6);
    cylinder(light, gold, 0, -0.388, 0, 0.233, 0.063, 0.183, 6);
    panel(light, gleam, 0, -0.064, 0.228, 1.973, 2.16);
  }
  const scallop: Point[] = [];
  for (let i = -6; i <= 6; i++) {
    const u = i / 6;
    scallop.push([opening * u, 4.985 - 0.495 * u * u, 0.212]);
  }
  curve(entrance, gold, scallop, 0.063, 16);
}

function cottage(
  home: T.Group,
  tile: T.Material,
  wall: T.Material,
  accessible: boolean,
  sign: number,
) {
  panel(home, shadow, 0, 0.018, 0, 14, 13).rotation.x = -Math.PI / 2;
  for (const side of sides) {
    block(home, wall, side * width, eaves / 2, 0, thickness, eaves, depth * 2);
    block(
      home,
      wall,
      (side * (width + opening)) / 2,
      eaves / 2,
      depth,
      width - opening,
      eaves,
      thickness,
    );
  }
  block(home, wall, 0, eaves / 2, -depth, 2 * width, eaves, thickness);
  mesh(home, arch, wall, 0, 0, depth - thickness / 2);
  if (!accessible) {
    block(home, oak, 0, 2.514, depth - 0.058, 2 * opening, 5.028, 0.177);
  }
  shuttersAndBeams(home, tile, accessible);
  porch(home, tile, accessible);
  roof(home, tile, wall, sign);
}

export function pearlVillage() {
  const root = new T.Group();
  root.name = "Деревня жемчужных раковин";
  for (const [index, site] of openCottages.entries()) {
    const home = group(root, site.x, -10.5, site.z);
    const tea = index === 0;
    cottage(home, tea ? berry : blue, tea ? pearl : mint, true, tea ? -1 : 1);
    furnishCottage(home, tea, gold);
  }
  for (const [index, site] of neighbors.entries()) {
    const home = group(root, site.x, -10.5, site.z);
    home.rotation.y = site.yaw;
    home.scale.set(0.51, 0.69 + (index % 3) * 0.061, 0.51);
    const tile = [jade, iris, blue, iris, berry, jade][index];
    const wall = [blush, pearl, mint][index % 3];
    cottage(home, tile, wall, false, index % 2 ? -1 : 1);
  }
  const porcelain = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.5,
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
