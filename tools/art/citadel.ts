// The tall shell of the pearl palace. Each wall, column, dome and stair is
// a separate model with its own pivot. Rooms are arranged in Godot scenes.
import * as T from "three";
import {
  ball,
  bar,
  block,
  curve,
  cylinder,
  group,
  lathe,
  lit,
  mesh,
  painting,
  panel,
  radial,
  ring,
  rng,
  star,
  surface,
  turn,
  type Point,
} from "ref/rooms/workshop";
import { lancet, moonGlass } from "ref/friendship/galleries";
import {
  beacon,
  dome,
  lanternRoof,
  lightwell,
  scallop,
  tideSpire,
} from "ref/friendship/palace";
import { Pack } from "./pack";

const pearl = surface(0xffefd7);
const mint = surface(0x84e7df);
const celadon = surface(0x9be3de);
const lapis = surface(0x20357d);
const indigo = surface(0x233d83);
const jade = surface(0x087488);
const turquoise = surface(0x11a3ae);
const violet = surface(0x823697);
const plum = surface(0x662478);
const coral = surface(0xf88783);
const rouge = surface(0xdd4e72);
const night = new T.MeshStandardMaterial({
  color: 0x1d2f78,
  roughness: 0.6,
  side: T.BackSide,
});
const gold = surface(0xffbd59, 0.32, 0.29);
gold.emissive.setHex(0x8e4109);
gold.emissiveIntensity = 0.46;
const amber = lit(0xffb665, 2.8);
const blue = lit(0x65fff8, 2);
const rose = lit(0xff98c3, 1.65);
const foam = lit(0xb7ffff, 1.8);
const aura = radial(0x76fff6, 0.39);
const warmth = radial(0xffbc8b, 0.5);
const shade = radial(0x05134d, 0.8, true);
const sides = [-1, 1];

/** Heights of the masonry. The walking level lies a few centimetres above. */
export const ground = -6.68;
export const upper = 0.55;
export const roof = 8.35;
const sand = -10.6;

// Keep a single sheet inside each solid. The opening under an arch and the
// wells in a floor must also be open in the camera's occlusion geometry.
const screens = new WeakMap<T.Object3D, T.BufferGeometry>();

function occlusionFaces(root: T.Object3D) {
  const faces: number[] = [];
  root.updateWorldMatrix(true, true);
  const local = root.matrixWorld.clone().invert();
  const point = new T.Vector3();
  root.traverse((piece) => {
    const sheet = screens.get(piece);
    if (!sheet) {
      return;
    }
    const transform = local.clone().multiply(piece.matrixWorld);
    const vertices = sheet.getAttribute("position");
    const count = sheet.index?.count ?? vertices.count;
    for (let i = 0; i < count; i++) {
      const index = sheet.index?.getX(i) ?? i;
      point.fromBufferAttribute(vertices, index).applyMatrix4(transform);
      faces.push(point.x, point.y, point.z);
    }
  });
  return faces;
}

function solidWall(
  root: T.Object3D,
  width: number,
  bottom: number,
  top: number,
) {
  // Inset the sheet slightly so an ornament that projects beyond the
  // masonry, or a gap at the edge of a door, never becomes an occluder.
  const sheet = new T.PlaneGeometry(width - 0.06, top - bottom - 0.06);
  screens.set(root, sheet.translate(0, (bottom + top) / 2, 0));
}

type Window = {
  at: number;
  width?: number;
  height?: number;
  base?: number;
  /** 1 and -1 select one face. Leave empty for both. */
  face?: number;
};

let glass: T.Material;
let slit: T.ShapeGeometry;

function window(
  parent: T.Object3D,
  { at, width = 1.8, height = 3.92, base = 1.02, face }: Window,
  floor: number,
) {
  for (const side of face ? [face] : sides) {
    const frame = group(parent, at, 0, 0);
    if (side < 0) frame.rotation.y = Math.PI;
    const scale = height / 3.92;
    frame.scale.set(width / 1.8, scale, 1);
    // The original lancet is modelled around a fixed eye line.
    frame.position.y = floor + base + height / 2 + 3.72 * scale;
    lancet(frame, glass, gold, 0, 0, 0);
  }
}

// Broad pilasters give a long wall a rhythm that is still visible through
// the blue haze. They stay inside the solid footprint of the wall.
function wall(
  length: number,
  floor: number,
  top: number,
  windows: Window[] = [],
  piers: number[] = [],
) {
  const root = new T.Group();
  const height = top - floor;
  const depth = 0.46;
  solidWall(root, length, floor, top);
  block(root, celadon, 0, floor + height / 2, 0, length, height, depth);
  block(root, indigo, 0, floor + 0.39, 0, length, 0.78, depth + 0.18);
  for (const y of [floor + 0.17, floor + 0.78]) {
    block(root, gold, 0, y, 0, length, 0.07, depth + 0.24);
  }
  block(root, jade, 0, top - 0.47, 0, length, 0.62, depth + 0.2);
  block(root, gold, 0, top - 0.8, 0, length, 0.07, depth + 0.26);
  block(root, gold, 0, top - 0.13, 0, length, 0.09, depth + 0.3);
  block(root, foam, 0, top - 0.68, 0, length, 0.04, depth + 0.24);
  for (const x of piers) {
    const shaft = height - 1.7;
    const centre = floor + 0.8 + shaft / 2;
    block(root, pearl, x, centre, 0, 0.4, shaft, depth + 0.16);
    for (const y of [0.9, height - 1.02]) {
      block(root, gold, x, floor + y, 0, 0.54, 0.13, depth + 0.26);
    }
    for (const side of sides) {
      ball(
        root,
        foam,
        x,
        top - 1.42,
        side * (depth / 2 + 0.11),
        0.1,
        0.19,
        0.07,
      );
    }
  }
  for (const item of windows) window(root, item, floor);
  return root;
}

// A pointed arch that stands inside a wall. The curve never drops below the
// height of a wizard's hat beside its springing.
function arch(
  width: number,
  floor: number,
  spring: number,
  apex: number,
  top: number,
  shells = true,
  jambs = true,
) {
  const root = new T.Group();
  const reach = width / 2;
  const depth = 0.56;
  const profile = new T.Shape();
  const path: Point[] = [];
  for (let i = -14; i <= 14; i++) {
    const t = i / 14;
    const y =
      apex -
      (apex - spring) * (0.24 * Math.abs(t) + 0.2 * t * t + 0.56 * t ** 6);
    if (i === -14) profile.moveTo(-reach, y);
    else profile.lineTo(t * reach, y);
    path.push([t * reach, y, depth / 2]);
  }
  profile.lineTo(reach, top);
  profile.lineTo(-reach, top);
  profile.closePath();
  screens.set(root, new T.ShapeGeometry(profile));
  const solid = new T.ExtrudeGeometry(profile, { depth, bevelEnabled: false });
  mesh(root, solid, mint, 0, 0, -depth / 2);
  for (const sign of sides) {
    const face = group(root);
    if (sign < 0) face.rotation.y = Math.PI;
    curve(face, gold, path, 0.085, 28);
    curve(
      face,
      lapis,
      path.map(([x, y, z]): Point => [x * 0.985, y + 0.17, z]),
      0.06,
      24,
    );
    for (const index of [4, 9, 19, 24]) {
      const [x, y, z] = path[index];
      ball(face, index % 2 ? foam : amber, x, y + 0.36, z + 0.03, 0.085);
    }
    for (const side of jambs ? sides : []) {
      const jamb = side * (reach - 0.02);
      block(
        face,
        pearl,
        jamb,
        (floor + spring) / 2,
        0.15,
        0.34,
        spring - floor,
        0.36,
      );
      for (const y of [floor + 0.32, floor + 0.86, spring - 0.12]) {
        block(face, gold, jamb, y, 0.16, 0.46, 0.13, 0.42);
      }
    }
    if (shells) {
      const crest = group(face, 0, apex + 0.1, depth / 2 + 0.05);
      crest.scale.setScalar(0.2);
      for (let i = -2; i <= 2; i++) {
        const leaf = group(crest);
        leaf.rotation.z = i * 0.4;
        ball(leaf, i % 2 ? coral : violet, 0, 1.35, 0, 0.52, 1.3, 0.24);
        ball(leaf, pearl, 0, 2.7, 0.08, 0.2);
      }
      ball(crest, amber, 0, 0.3, 0.3, 0.46);
    }
  }
  block(root, jade, 0, top - 0.47, 0, width, 0.62, 0.68);
  block(root, gold, 0, top - 0.8, 0, width, 0.07, 0.74);
  block(root, gold, 0, top - 0.13, 0, width, 0.09, 0.78);
  return root;
}

/** A plain lintel above one of the existing pairs of royal doors. */
function lintel(width: number, base: number, top: number) {
  const root = new T.Group();
  solidWall(root, width, base, top);
  const height = top - base;
  block(root, celadon, 0, base + height / 2, 0, width, height, 0.46);
  block(root, jade, 0, top - 0.47, 0, width, 0.62, 0.66);
  for (const y of [base + 0.05, top - 0.8, top - 0.13]) {
    block(root, gold, 0, y, 0, width, 0.09, 0.74);
  }
  for (const side of sides) {
    star(root, amber, 0, base + height * 0.38, side * 0.3, 0.26);
  }
  return root;
}

function column(floor: number, top: number, radius: number, tone = turquoise) {
  const root = new T.Group();
  const r = radius;
  const cap = top - 1.3;
  lathe(
    root,
    pearl,
    [
      [1.9 * r, floor],
      [1.72 * r, floor + 0.52],
      [r, floor + 0.96],
      [0.9 * r, cap - 0.42],
      [1.22 * r, cap],
      [1.22 * r, cap + 0.5],
      [1.9 * r, top - 0.1],
      [1.9 * r, top],
    ],
    16,
  );
  for (const [scale, y] of [
    [1.86, floor + 0.34],
    [1.24, floor + 0.95],
    [1.12, cap - 0.44],
    [1.4, cap + 0.06],
    [1.92, top - 0.16],
  ]) {
    cylinder(root, gold, 0, y, 0, scale * r, scale * r, 0.11, 16);
  }
  for (let i = 0; i < 6; i++) {
    const flute = group(root);
    flute.rotation.y = (turn * i) / 6;
    bar(
      flute,
      tone,
      [0, floor + 0.98, r * 0.98],
      [0, cap - 0.46, r * 0.88],
      0.12 * r,
    );
    ball(flute, foam, 0, cap + 0.29, r * 1.22, 0.24 * r);
  }
  return root;
}

function balustrade(length: number, posts = [-length / 2, length / 2]) {
  const root = new T.Group();
  block(root, lapis, 0, 0.09, 0, length, 0.18, 0.3);
  block(root, gold, 0, 0.2, 0, length, 0.05, 0.34);
  block(root, jade, 0, 0.98, 0, length, 0.14, 0.27);
  block(root, gold, 0, 1.075, 0, length, 0.05, 0.34);
  const count = Math.max(1, Math.round(length / 0.48));
  for (let i = 0; i < count; i++) {
    const x = ((i + 0.5) / count - 0.5) * length;
    cylinder(root, mint, x, 0.56, 0, 0.045, 0.1, 0.68, 6);
    ball(root, pearl, x, 0.63, 0, 0.1, 0.14, 0.1);
  }
  for (const x of posts) {
    block(root, pearl, x, 0.6, 0, 0.36, 1.2, 0.36);
    block(root, gold, x, 1.21, 0, 0.46, 0.09, 0.46);
    ball(root, foam, x, 1.42, 0, 0.17);
  }
  return root;
}

// Leave the wells through a floor open in the mesh as well as in the
// collision data. Coffers below follow the same outline.
function slab(
  outline: [number, number][],
  holes: [number, number][][],
  low: number,
  high: number,
  top: T.Material,
  under: T.Material,
) {
  const root = new T.Group();
  function trace(shape: T.Shape | T.Path, points: [number, number][]) {
    points.forEach(([x, z], index) =>
      index ? shape.lineTo(x, z) : shape.moveTo(x, z),
    );
    shape.closePath();
  }
  function sheet(y: number, up: boolean, mat: T.Material) {
    const shape = new T.Shape();
    trace(shape, outline);
    for (const hole of holes) {
      const path = new T.Path();
      trace(path, hole);
      shape.holes.push(path);
    }
    const geometry = new T.ShapeGeometry(shape);
    geometry.rotateX(Math.PI / 2);
    if (up) {
      screens.set(root, geometry.clone().translate(0, (low + high) / 2, 0));
      // Mirror the triangles, not the positions, so both sheets coincide.
      const index = geometry.index!;
      for (let i = 0; i < index.count; i += 3) {
        const a = index.getX(i);
        index.setX(i, index.getX(i + 1));
        index.setX(i + 1, a);
      }
      geometry.computeVertexNormals();
    }
    mesh(root, geometry, mat, 0, y, 0);
  }
  sheet(high, true, top);
  sheet(low, false, under);
  for (const line of [outline, ...holes]) {
    for (let i = 0; i < line.length; i++) {
      const a = line[i];
      const b = line[(i + 1) % line.length];
      const dx = b[0] - a[0];
      const dz = b[1] - a[1];
      const edge = group(
        root,
        (a[0] + b[0]) / 2,
        (low + high) / 2,
        (a[1] + b[1]) / 2,
      );
      edge.rotation.y = Math.atan2(-dz, dx);
      const length = Math.hypot(dx, dz);
      block(edge, jade, 0, 0, 0, length, high - low - 0.01, 0.06);
      block(edge, gold, 0, (high - low) / 2 - 0.09, 0, length, 0.07, 0.13);
      block(edge, gold, 0, (low - high) / 2 + 0.05, 0, length, 0.06, 0.13);
    }
  }
  return root;
}

function rect(x0: number, z0: number, x1: number, z1: number) {
  return [
    [x0, z0],
    [x1, z0],
    [x1, z1],
    [x0, z1],
  ] as [number, number][];
}

function circle(x: number, z: number, radius: number, count = 40) {
  return Array.from({ length: count }, (_, i): [number, number] => [
    x + radius * Math.cos((turn * i) / count),
    z + radius * Math.sin((turn * i) / count),
  ]);
}

/** Mirror a plan without mirroring a mesh, so the faces keep their order. */
function flip(points: [number, number][], side: number) {
  return points.map(([x, z]): [number, number] => [side * x, z]);
}

function inlay(
  root: T.Object3D,
  y: number,
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  colour: T.Material = gold,
  width = 0.075,
) {
  const w = x1 - x0;
  const d = z1 - z0;
  const x = (x0 + x1) / 2;
  const z = (z0 + z1) / 2;
  for (const side of sides) {
    block(root, colour, x, y, z + (side * d) / 2, w, 0.02, width);
    block(root, colour, x + (side * w) / 2, y, z, width, 0.02, d);
  }
}

function lozenges(
  root: T.Object3D,
  y: number,
  points: [number, number][],
  size = 0.62,
) {
  points.forEach(([x, z], i) => {
    const tile = group(root, x, y, z);
    tile.rotation.y = Math.PI / 4;
    block(tile, turquoise, 0, 0, 0, size, 0.02, size);
    block(tile, i % 2 ? gold : foam, 0, 0.014, 0, size * 0.44, 0.02, size * 0.44);
  });
}

function footprint(root: T.Object3D, x: number, y: number, z: number, r: number) {
  panel(root, shade, x, y, z, r, r).rotation.x = -Math.PI / 2;
}

// The plinth rises from the sand. Shallow blind arches keep the lowest
// storey from reading as one enormous box.
function plinth(x0: number, z0: number, x1: number, z1: number) {
  const w = x1 - x0;
  const d = z1 - z0;
  const root = new T.Group();
  const base = group(root, (x0 + x1) / 2, 0, (z0 + z1) / 2);
  block(base, lapis, 0, -8.7, 0, w, 3.92, d);
  block(base, mint, 0, ground - 0.083, 0, w, 0.18, d);
  for (const y of [-10.02, -7.36, -6.97]) {
    block(base, gold, 0, y, 0, w + 0.14, 0.09, d + 0.14);
  }
  return { root, base, w, d };
}

function blindArches(base: T.Group, length: number, distance: number, angle: number) {
  const face = group(base);
  face.rotation.y = angle;
  const count = Math.max(1, Math.round(length / 2.4));
  for (let i = 0; i < count; i++) {
    const x = ((i + 0.5) / count - 0.5) * length;
    const bay = group(face, x, -8.68, distance + 0.02);
    mesh(bay, slit, jade, 0, 0, 0).scale.set(3.3, 1.62, 1);
    mesh(bay, slit, gold, 0, 0, 0.012).scale.set(2.9, 1.5, 1);
    mesh(bay, slit, i % 2 ? turquoise : indigo, 0, 0, 0.024).scale.set(
      2.6,
      1.4,
      1,
    );
    ball(bay, i % 2 ? foam : amber, 0, 0.12, 0.06, 0.13, 0.19, 0.07);
  }
}

function tower(
  radius: number,
  ledge: number,
  crown: number,
  tile: T.Material,
  rows: number[],
) {
  const root = new T.Group();
  const r = radius;
  lathe(
    root,
    pearl,
    [
      [1.34 * r, sand],
      [1.2 * r, -6.4],
      [r, -5.9],
      [r, ledge - 0.5],
      [1.24 * r, ledge - 0.14],
      [1.24 * r, ledge],
    ],
    20,
  );
  for (const y of [-6.03, 0.24, 7.98]) {
    if (y > ledge - 1) continue;
    cylinder(root, lapis, 0, y, 0, r * 1.08, r * 1.12, 0.32, 20);
    ring(root, gold, 0, y + 0.19, 0, r * 1.07, 0.05, true, 20);
    ring(root, gold, 0, y - 0.19, 0, r * 1.1, 0.05, true, 20);
  }
  const cap = group(root, 0, ledge);
  dome(cap, tile, 1.28 * r, crown, 8);
  cylinder(cap, tile, 0, -0.25, 0, 1.3 * r, 1.16 * r, 0.25, 20);
  ring(cap, gold, 0, -0.38, 0, r * 1.16, 0.045, true, 20);
  star(cap, amber, 0, crown + 0.24, 0, 0.27, 4);
  for (let i = 0; i < 8; i++) {
    const flute = group(root);
    flute.rotation.y = (turn * (i + 0.5)) / 8;
    bar(flute, mint, [0, -5.9, r], [0, ledge - 0.5, r], 0.085);
    ball(flute, gold, 0, ledge - 0.58, r + 0.05, 0.12, 0.15, 0.1);
    ball(flute, blue, 0, ledge - 0.6, r + 0.15, 0.06);
  }
  for (const y of rows) {
    for (let i = 0; i < 8; i++) {
      const bay = group(root);
      bay.rotation.y = (turn * i) / 8;
      const pane = group(bay, 0, y, r + 0.02);
      mesh(pane, slit, lapis, 0, 0, 0).scale.set(1.4, 1.4, 1);
      mesh(pane, slit, gold, 0, 0, 0.014).scale.set(1.2, 1.29, 1);
      mesh(pane, slit, (i + (y > 0 ? 1 : 0)) % 3 ? amber : blue, 0, 0, 0.03).scale.set(
        0.96,
        1.18,
        1,
      );
      block(pane, gold, 0, -0.14, 0.036, 0.042, 1.2, 0.04);
      block(pane, gold, 0, -0.9, 0.02, 0.72, 0.08, 0.17);
    }
  }
  return root;
}

function crownRoof(radius: number, peak: number, tile: T.Material) {
  const root = new T.Group();
  // The original lantern sits below its own origin.
  lanternRoof(root, slit, 0, 0, radius, peak, tile);
  root.children[0].position.y = 0;
  return root;
}

/** The inside of a dome, seen from the hall below. */
function vault(radius: number, height: number, ribs: number, tone: T.Material) {
  const root = new T.Group();
  const steps = 10;
  const profile = Array.from({ length: steps + 1 }, (_, i) => {
    const a = (i / steps) * (Math.PI / 2);
    return [radius * Math.cos(a) + 0.001, height * Math.sin(a)];
  });
  lathe(root, night, profile, 32);
  ring(root, gold, 0, 0.02, 0, radius, 0.1, true, 40);
  ring(root, foam, 0, -0.03, 0, radius - 0.17, 0.035, true, 40);
  for (let i = 0; i < ribs; i++) {
    const rib = group(root);
    rib.rotation.y = (turn * i) / ribs;
    curve(
      rib,
      gold,
      profile.map(([r, y]): Point => [0, y - 0.03, r * 0.988]),
      0.055,
      12,
    );
    const inner = group(rib);
    inner.rotation.y = Math.PI / ribs;
    for (const [n, spot] of [2, 4, 6, 8].entries()) {
      const [r, y] = profile[spot];
      ball(inner, n % 2 ? amber : tone, 0, y - 0.05, r * 0.965, 0.1 - n * 0.014);
    }
    ball(rib, pearl, 0, 0.04, radius - 0.06, 0.18);
  }
  ring(root, gold, 0, height * 0.985, 0, radius * 0.16, 0.06, true, 20);
  star(root, amber, 0, height * 0.94, 0, radius * 0.15, 8).rotation.x =
    Math.PI / 2;
  return root;
}

// The whale of the hidden songs, set in leaded glass over the royal gate.
function roseGlass() {
  const map = painting(
    512,
    512,
    (ctx) => {
      ctx.translate(256, 256);
      ctx.beginPath();
      ctx.arc(0, 0, 250, 0, turn);
      const water = ctx.createRadialGradient(0, -30, 20, 0, 0, 256);
      water.addColorStop(0, "#c9fff4");
      water.addColorStop(0.32, "#2fb6cf");
      water.addColorStop(0.66, "#3552ad");
      water.addColorStop(1, "#45207d");
      ctx.fillStyle = water;
      ctx.fill();
      ctx.save();
      ctx.clip();
      for (let i = 0; i < 24; i++) {
        ctx.save();
        ctx.rotate((turn * i) / 24);
        ctx.beginPath();
        ctx.moveTo(0, -176);
        ctx.bezierCurveTo(27, -204, 24, -235, 0, -250);
        ctx.bezierCurveTo(-24, -235, -27, -204, 0, -176);
        ctx.fillStyle = ["#ff9dbd", "#ffd789", "#7ff6ee"][i % 3];
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.strokeStyle = "#1a2459";
        ctx.stroke();
        ctx.restore();
      }
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        const y = 74 + i * 25;
        ctx.moveTo(-190, y);
        for (let k = 0; k < 6; k++) {
          const x = -190 + k * 64;
          ctx.quadraticCurveTo(x + 16, y - 21, x + 32, y);
          ctx.quadraticCurveTo(x + 48, y + 21, x + 64, y);
        }
        ctx.lineWidth = 9 - i;
        ctx.strokeStyle = ["#8fffee", "#59d8df", "#36a9cc", "#2f7dbc", "#324fa0"][
          i
        ];
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(-124, 12);
      ctx.bezierCurveTo(-118, -74, -8, -92, 62, -44);
      ctx.bezierCurveTo(98, -20, 112, -30, 128, -68);
      ctx.bezierCurveTo(100, -70, 92, -88, 92, -102);
      ctx.bezierCurveTo(118, -102, 132, -94, 141, -80);
      ctx.bezierCurveTo(150, -96, 168, -104, 186, -98);
      ctx.bezierCurveTo(184, -78, 166, -66, 146, -64);
      ctx.bezierCurveTo(140, 10, 66, 62, -34, 54);
      ctx.bezierCurveTo(-92, 50, -122, 34, -124, 12);
      ctx.closePath();
      const hide = ctx.createLinearGradient(0, -90, 0, 60);
      hide.addColorStop(0, "#fffbe2");
      hide.addColorStop(0.55, "#ffd39a");
      hide.addColorStop(1, "#ff8fae");
      ctx.fillStyle = hide;
      ctx.fill();
      ctx.lineWidth = 9;
      ctx.strokeStyle = "#1a2459";
      ctx.stroke();
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-112, 24);
      ctx.bezierCurveTo(-60, 38, -6, 34, 34, 12);
      for (const [x0, y0, x1, y1] of [
        [-70, -56, -58, 34],
        [-14, -72, 4, 28],
        [44, -54, 52, 6],
      ]) {
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
      }
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-84, -4, 8, 0, turn);
      ctx.fillStyle = "#1a2459";
      ctx.fill();
      for (const [x, y, r] of [
        [-70, -128, 11],
        [0, -146, 15],
        [66, -128, 10],
        [-138, -66, 9],
        [150, -10, 8],
        [-34, -112, 6],
        [34, -114, 6],
      ]) {
        ctx.save();
        ctx.translate(x, y);
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const a = (Math.PI * i) / 5;
          const d = i % 2 ? r * 0.44 : r * 1.35;
          ctx.lineTo(d * Math.sin(a), -d * Math.cos(a));
        }
        ctx.closePath();
        ctx.fillStyle = "#fffbd2";
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
      ctx.beginPath();
      ctx.arc(0, 0, 244, 0, turn);
      ctx.lineWidth = 12;
      ctx.strokeStyle = "#ffe597";
      ctx.stroke();
    },
    "citadel-whale-rose",
  );
  return new T.MeshBasicMaterial({ map, alphaTest: 0.45 });
}

function roseWindow(radius: number) {
  const root = new T.Group();
  const paint = roseGlass();
  for (const side of sides) {
    const face = group(root);
    if (side < 0) face.rotation.y = Math.PI;
    panel(face, paint, 0, 0, 0.27, radius * 2, radius * 2);
    ring(face, gold, 0, 0, 0.29, radius * 0.985, 0.13, false, 48);
    ring(face, jade, 0, 0, 0.28, radius * 1.07, 0.1, false, 48);
    ring(face, gold, 0, 0, 0.3, radius * 0.7, 0.05, false, 48);
    for (let i = 0; i < 12; i++) {
      const spoke = group(face);
      spoke.rotation.z = (turn * (i + 0.5)) / 12;
      bar(
        spoke,
        gold,
        [0, radius * 0.7, 0.3],
        [0, radius * 0.97, 0.3],
        0.035,
      );
      ball(spoke, i % 2 ? foam : amber, 0, radius * 1.07, 0.38, 0.11);
    }
    panel(face, aura, 0, 0, 0.34, radius * 2.7, radius * 2.7);
  }
  return root;
}

// Treads and stringers are separate from the wall behind them. The open
// side carries the library's books or the treasury's pearls.
function staircase(side: number, treasury: boolean) {
  const root = new T.Group();
  const width = 3;
  const run = 7.8;
  const count = 18;
  const rise = 7.23;
  const tread = run / count;
  const covers = [rouge, lapis, jade, plum, mint, coral];
  const random = rng(4127);
  for (let i = 0; i < count; i++) {
    const y = (rise * (i + 1)) / count;
    const z = -run / 2 + (i + 0.5) * tread;
    block(root, pearl, 0, y / 2, z, width, y, tread);
    block(root, lapis, 0, y + 0.014, z, 1.7, 0.03, tread + 0.01);
    block(root, gold, 0, y - 0.05, z - tread / 2, width, 0.07, 0.06);
    if (i % 3 === 1) {
      ball(root, foam, side * -1.2, y + 0.05, z, 0.08, 0.03, 0.08);
      ball(root, foam, side * 1.2, y + 0.05, z, 0.08, 0.03, 0.08);
    }
  }
  const face = -side * (width / 2 + 0.02);
  const angle = Math.atan2(rise, run);
  const slope = group(root, face, rise / 2 + 0.2, 0);
  slope.rotation.x = -angle;
  block(slope, jade, 0, 0, 0, 0.16, 0.4, Math.hypot(run, rise));
  block(slope, gold, 0, 0.21, 0, 0.21, 0.06, Math.hypot(run, rise));
  const rail = group(slope, 0, 1.04, 0);
  block(rail, gold, 0, 0, 0, 0.17, 0.09, Math.hypot(run, rise));
  for (let i = 0; i < 9; i++) {
    const z = -run / 2 + ((i + 0.5) * run) / 9;
    const y = ((i + 0.5) / 9) * rise + 0.3;
    cylinder(root, mint, face, y + 0.6, z, 0.05, 0.1, 1.05, 6);
    ball(root, pearl, face, y + 0.6, z, 0.1, 0.15, 0.1);
  }
  for (const [y, z] of [
    [0, -run / 2 - 0.05],
    [rise, run / 2 + 0.05],
  ]) {
    block(root, pearl, face, y + 0.72, z, 0.36, 1.44, 0.36);
    block(root, gold, face, y + 1.47, z, 0.47, 0.1, 0.47);
    ball(root, amber, face, y + 1.71, z, 0.21);
  }
  // Fill the side only where a complete shelf fits below the stringer.
  for (let bay = 0; bay < 6; bay++) {
    const z0 = -run / 2 + 1.55 + bay * 1.03;
    const limit = ((z0 + run / 2) / run) * rise - 0.35;
    const rows = Math.min(6, Math.floor(limit / 0.78));
    for (let row = 0; row < rows; row++) {
      const y = 0.12 + row * 0.78;
      const cell = group(root, face - side * 0.02, y, z0 + 0.5);
      cell.rotation.y = (-side * Math.PI) / 2;
      block(cell, indigo, 0, 0.37, 0.02, 0.96, 0.74, 0.05);
      block(cell, gold, 0, 0, 0.09, 0.98, 0.05, 0.16);
      if (!treasury) {
        for (let b = 0; b < 6; b++) {
          const h = 0.42 + random() * 0.2;
          const book = block(
            cell,
            covers[Math.floor(random() * covers.length)],
            -0.38 + b * 0.15,
            0.03 + h / 2,
            0.11,
            0.125,
            h,
            0.13,
          );
          if (b === 5) book.rotation.z = -0.13;
        }
      } else {
        ball(
          cell,
          [pearl, foam, rose][(bay + row) % 3],
          0,
          0.28,
          0.12,
          0.21,
        );
        for (const x of [-0.31, 0.31]) {
          ball(cell, (row + bay) % 2 ? gold : coral, x, 0.16, 0.11, 0.1);
        }
      }
    }
  }
  return root;
}

function jellyLamp(size: number, tentacles: number) {
  const root = new T.Group();
  bar(root, gold, [0, 0.9, 0], [0, 4.4, 0], 0.04);
  lathe(
    root,
    violet,
    [
      [0.02, 1.02],
      [0.36, 0.96],
      [0.72, 0.72],
      [0.96, 0.32],
      [1.04, 0],
      [0.92, 0.08],
    ].map(([r, y]) => [r * size, y * size]),
    24,
  );
  ball(root, rose, 0, 0.22 * size, 0, 0.62 * size, 0.44 * size, 0.62 * size);
  ring(root, gold, 0, 0.01, 0, 1.03 * size, 0.055, true, 28);
  for (let i = 0; i < 8; i++) {
    const rib = group(root);
    rib.rotation.y = (turn * i) / 8;
    curve(
      rib,
      gold,
      [
        [0, 1.03 * size, 0.06],
        [0, 0.74 * size, 0.73 * size],
        [0, 0, 1.05 * size],
      ],
      0.032,
      8,
    );
    ball(rib, foam, 0, 0.55 * size, 0.88 * size, 0.09);
  }
  for (let i = 0; i < tentacles; i++) {
    const arm = group(root);
    arm.rotation.y = (turn * i) / tentacles;
    const long = (1.5 + 0.55 * Math.sin(i * 2.3)) * size;
    const x = (0.42 + 0.46 * ((i * 7) % 3) * 0.5) * size;
    curve(
      arm,
      i % 2 ? foam : rose,
      [
        [0, 0.1 * size, x],
        [0.14 * size, -0.36 * long, x + 0.1],
        [-0.12 * size, -0.7 * long, x - 0.08],
        [0.04, -long, x],
      ],
      0.026,
      9,
    );
    ball(arm, i % 3 ? amber : foam, 0.04, -long, x, 0.1, 0.15, 0.1);
  }
  for (const angle of [0, Math.PI / 2]) {
    panel(root, warmth, 0, -0.1, 0, 4.2 * size, 4.2 * size).rotation.y = angle;
  }
  return root;
}

// Solid coral in the middle of the patrolled hall. Its outline matches the
// box that conceals a visitor from the guard.
function reefIsland(width: number, depth: number, side: number) {
  const root = new T.Group();
  const random = rng(side < 0 ? 7712 : 2903);
  const lip = 0.3;
  block(root, lapis, 0, 0.28, 0, width, 0.56, depth);
  block(root, gold, 0, 0.55, 0, width + 0.12, 0.08, depth + 0.12);
  block(root, pearl, 0, 0.66, 0, width + 0.02, 0.16, depth + 0.02);
  block(root, jade, 0, 0.73, 0, width - lip, 0.06, depth - lip);
  const tones = side < 0 ? [turquoise, violet, mint] : [coral, rouge, violet];
  const glows = side < 0 ? [blue, foam] : [rose, amber];
  // Broad fans fill the sightline. Smaller branches soften their edges.
  for (let i = 0; i < 9; i++) {
    const t = (i + 0.5) / 9 - 0.5;
    const fan = group(root, (random() - 0.5) * 0.7, 0.72, t * (depth - 0.8));
    fan.rotation.y = Math.PI / 2 + (random() - 0.5) * 1.3;
    const h = 1.75 + random() * 0.85;
    const tone = tones[i % tones.length];
    for (let k = -3; k <= 3; k++) {
      const leaf = group(fan);
      leaf.rotation.z = k * 0.24;
      const length = h * (1 - 0.045 * k * k);
      ball(leaf, tone, 0, length * 0.5, 0, 0.17, length * 0.5, 0.085);
      if (k % 2 === 0) {
        ball(leaf, glows[(i + k + 4) % 2], 0, length, 0, 0.075);
      }
    }
  }
  for (let i = 0; i < 14; i++) {
    const x = (random() - 0.5) * (width - 0.7);
    const z = (random() - 0.5) * (depth - 0.5);
    const stem = group(root, x, 0.7, z);
    const h = 0.7 + random() * 1.1;
    const tone = tones[(i + 1) % tones.length];
    curve(
      stem,
      tone,
      [
        [0, 0, 0],
        [0.12, h * 0.4, 0.06],
        [-0.06, h * 0.75, 0],
        [0.04, h, 0.05],
      ],
      0.075,
      7,
    );
    ball(stem, glows[i % 2], 0.04, h + 0.04, 0.05, 0.12);
  }
  for (const [x, z] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ]) {
    const post = group(root, (x * width) / 2, 0, (z * depth) / 2);
    cylinder(post, pearl, 0, 0.5, 0, 0.2, 0.26, 1, 10);
    cylinder(post, gold, 0, 1.02, 0, 0.28, 0.24, 0.1, 10);
    ball(post, glows[0], 0, 1.26, 0, 0.21);
  }
  return root;
}

// A giant clam open towards local +Z. A child can swim inside and hide.
function clam(tone: T.Material, tone2: T.Material) {
  const root = new T.Group();
  cylinder(root, lapis, 0, 0.06, 0, 1.3, 1.42, 0.12, 28);
  ring(root, gold, 0, 0.13, 0, 1.31, 0.05, true, 28);
  cylinder(root, rouge, 0, 0.15, 0, 1.14, 1.2, 0.06, 28);
  for (let i = -5; i <= 5; i++) {
    const rib = group(root, 0, 0.1, -0.5);
    rib.rotation.y = i * 0.26;
    const h = 2.85 - 0.035 * i * i;
    const reach = 0.86;
    curve(
      rib,
      i % 2 ? tone : tone2,
      [
        [0, 0, -0.62],
        [0, h * 0.42, -reach - 0.12],
        [0, h * 0.8, -0.5],
        [0, h, 0.34],
      ],
      0.225,
      10,
    );
    curve(
      rib,
      gold,
      [
        [0, 0.05, -0.41],
        [0, h * 0.42, -reach + 0.1],
        [0, h * 0.8, -0.27],
        [0, h - 0.05, 0.46],
      ],
      0.03,
      9,
    );
    ball(rib, i % 2 ? foam : pearl, 0, h + 0.02, 0.46, 0.15);
  }
  for (const side of sides) {
    for (let i = 0; i < 3; i++) {
      const a = side * (0.72 + i * 0.4);
      ball(
        root,
        i % 2 ? tone : tone2,
        1.18 * Math.sin(a),
        0.24,
        1.12 * Math.cos(a),
        0.3,
        0.2,
        0.3,
      );
    }
  }
  panel(root, aura, 0, 1.35, 0.1, 3.4, 3.2);
  return root;
}

/** A charm rings the bell from across the hall and calls the guard away. */
function tideBell() {
  const root = new T.Group();
  cylinder(root, lapis, 0, 0.13, 0, 0.56, 0.64, 0.26, 20);
  ring(root, gold, 0, 0.27, 0, 0.57, 0.05, true, 20);
  for (const side of sides) {
    curve(
      root,
      turquoise,
      [
        [side * 0.42, 0.2, 0],
        [side * 0.56, 1.1, 0],
        [side * 0.44, 1.82, 0],
        [0, 2.14, 0],
      ],
      0.085,
      12,
    );
    ball(root, foam, side * 0.56, 1.1, 0, 0.13);
  }
  lathe(
    root,
    gold,
    [
      [0.03, 1.98],
      [0.13, 1.92],
      [0.2, 1.66],
      [0.27, 1.34],
      [0.4, 1.16],
      [0.36, 1.12],
    ],
    20,
  );
  ring(root, amber, 0, 1.24, 0, 0.37, 0.035, true, 20);
  ball(root, amber, 0, 1.07, 0, 0.12);
  star(root, foam, 0, 2.3, 0, 0.19, 8);
  panel(root, warmth, 0, 1.35, 0, 2.1, 2.1);
  return root;
}

function kelpBed(width: number, depth: number, seed: number) {
  const root = new T.Group();
  const random = rng(seed);
  block(root, indigo, 0, 0.22, 0, width, 0.44, depth);
  block(root, gold, 0, 0.44, 0, width + 0.1, 0.07, depth + 0.1);
  block(root, jade, 0, 0.47, 0, width - 0.2, 0.06, depth - 0.2);
  const leaves = Math.round(width * depth * 4.4);
  for (let i = 0; i < leaves; i++) {
    const x = (random() - 0.5) * (width - 0.4);
    const z = (random() - 0.5) * (depth - 0.4);
    const h = 0.8 + random() * 1.7;
    const plant = group(root, x, 0.46, z);
    plant.rotation.y = random() * turn;
    const kind = i % 5;
    if (kind < 3) {
      curve(
        plant,
        [turquoise, jade, mint][kind],
        [
          [0, 0, 0],
          [0.13, h * 0.35, 0.04],
          [-0.1, h * 0.7, 0],
          [0.09, h, 0.06],
        ],
        0.06,
        7,
      );
      if (i % 2) ball(plant, foam, 0.09, h + 0.05, 0.06, 0.09);
    } else {
      for (let k = -2; k <= 2; k++) {
        const petal = group(plant);
        petal.rotation.z = k * 0.42;
        ball(
          petal,
          kind === 3 ? coral : violet,
          0,
          0.3,
          0,
          0.09,
          0.3,
          0.06,
        );
      }
      ball(plant, kind === 3 ? amber : rose, 0, 0.16, 0.05, 0.13);
    }
  }
  return root;
}

function singingShell() {
  const root = new T.Group();
  cylinder(root, lapis, 0, 0.16, 0, 0.4, 0.5, 0.32, 18);
  cylinder(root, gold, 0, 0.34, 0, 0.44, 0.4, 0.07, 18);
  cylinder(root, pearl, 0, 0.62, 0, 0.17, 0.27, 0.56, 14);
  cylinder(root, gold, 0, 0.93, 0, 0.38, 0.2, 0.1, 18);
  const horn = group(root, 0, 1.02, 0);
  // A conch grows by equal turns, so its silhouette is readable from afar.
  for (let i = 0; i < 26; i++) {
    const t = i / 25;
    const a = t * turn * 2.6;
    const r = 0.36 * (1 - t) ** 1.25;
    const size = 0.055 + 0.25 * (1 - t) ** 1.35;
    ball(
      horn,
      i % 4 === 0 ? pearl : i % 2 ? coral : rouge,
      r * Math.sin(a),
      0.24 + t * 0.92,
      r * Math.cos(a),
      size,
      size * 0.82,
      size,
    );
  }
  ball(horn, amber, 0, 1.24, 0, 0.07);
  ball(horn, foam, 0, 0.26, 0.42, 0.15, 0.2, 0.09);
  ring(horn, gold, 0, 0.26, 0.45, 0.2, 0.035, false, 18);
  return root;
}

// The sleeper of the high gallery is made of separate glassy joints. Only
// three groups move, so it can share the ordinary static mesh pipeline.
function whaleBody() {
  const root = new T.Group();
  const sections: [number, number][] = [
    [0.05, -2.34],
    [0.42, -2.2],
    [0.76, -1.75],
    [0.92, -1.05],
    [0.94, -0.35],
    [0.84, 0.4],
    [0.62, 1.15],
    [0.38, 1.8],
    [0.24, 2.2],
  ];
  const skin = lathe(root, turquoise, sections, 24);
  skin.rotation.x = Math.PI / 2;
  skin.scale.set(1, 1, 0.86);
  const belly = lathe(
    root,
    pearl,
    sections.slice(1, 7).map(([r, z]) => [r * 0.95, z]),
    18,
  );
  belly.rotation.x = Math.PI / 2;
  belly.scale.set(0.93, 0.98, 0.84);
  belly.position.y = -0.11;
  for (const side of sides) {
    ball(root, lapis, side * 0.68, 0.05, -1.62, 0.1);
    ball(root, amber, side * 0.71, 0.08, -1.66, 0.045);
    for (let i = 0; i < 4; i++) {
      const [r, z] = sections[2 + i];
      ball(root, foam, side * r * 0.86, 0.34 - i * 0.04, z + 0.2, 0.075);
      ball(root, gold, side * r * 0.62, 0.6 - i * 0.05, z + 0.42, 0.055);
    }
    curve(
      root,
      gold,
      [
        [side * 0.1, -0.1, -2.29],
        [side * 0.55, -0.23, -1.9],
        [side * 0.83, -0.17, -1.35],
      ],
      0.03,
      8,
    );
  }
  for (let i = 0; i < 5; i++) {
    const [r, z] = sections[2 + i];
    star(root, foam, 0, r * 0.86 + 0.03, z, 0.1, 4).rotation.x = -Math.PI / 2;
  }
  return root;
}

function whaleTail() {
  const root = new T.Group();
  const stem = lathe(
    root,
    turquoise,
    [
      [0.25, 0],
      [0.16, 0.42],
      [0.1, 0.74],
    ],
    16,
  );
  stem.rotation.x = Math.PI / 2;
  for (const side of sides) {
    const fluke = group(root, side * 0.36, 0, 0.98);
    fluke.rotation.y = side * 0.52;
    ball(fluke, turquoise, 0, 0, 0, 0.52, 0.07, 0.23);
    ball(fluke, mint, 0, 0.02, 0.07, 0.42, 0.065, 0.13);
    ball(fluke, amber, side * 0.46, 0.03, 0, 0.05);
  }
  return root;
}

function whaleFin() {
  const root = new T.Group();
  ball(root, turquoise, 0.52, 0, 0.12, 0.62, 0.07, 0.23);
  ball(root, mint, 0.55, -0.03, 0.16, 0.5, 0.06, 0.15);
  ball(root, foam, 1.08, 0, 0.17, 0.05);
  return root;
}

// A model of the kingdom. The palace, both cottages, the cave and the reef
// keep their real relative positions at one twentieth of the scale.
function chartTable() {
  const root = new T.Group();
  footprint(root, 0, 0.03, 0, 6.4);
  cylinder(root, lapis, 0, 0.2, 0, 1.9, 2.05, 0.4, 36);
  cylinder(root, gold, 0, 0.42, 0, 1.96, 1.96, 0.06, 36);
  cylinder(root, pearl, 0, 0.62, 0, 1.5, 1.72, 0.4, 36);
  cylinder(root, gold, 0, 0.86, 0, 2.1, 1.56, 0.12, 36);
  cylinder(root, mint, 0, 0.94, 0, 2.1, 2.1, 0.08, 36);
  cylinder(root, turquoise, 0, 0.985, 0, 1.96, 1.96, 0.04, 36);
  ring(root, gold, 0, 1.0, 0, 2.03, 0.055, true, 40);
  const town = group(root, 0, 1.0, 0.1);
  town.scale.setScalar(0.047);
  block(town, pearl, 0, 2.2, -4.5, 16.4, 4.4, 24);
  for (const side of sides) {
    block(town, mint, side * 12.4, 1.9, -8, 8.6, 3.8, 31);
    for (const z of [7.8, -23]) {
      cylinder(town, pearl, side * 16, 4, z, 1.6, 1.6, 8, 10);
      cylinder(town, violet, side * 16, 9.8, z, 0.05, 2, 3.8, 10);
    }
    cylinder(town, coral, side * 13.8, 1.9, 13.7, 0.4, 5, 3.8, 6);
    ball(town, amber, side * 13.8, 4.6, 13.7, 0.8);
    for (const z of [4, -7, -17]) {
      ball(town, side < 0 ? coral : violet, side * 23, 1.2, z, 2, 1.8, 2);
    }
  }
  for (const [z, r, tone] of [
    [0.6, 4.4, turquoise],
    [-10.5, 6, lapis],
  ] as const) {
    cylinder(town, pearl, 0, 5.4, z, r, r, 2.4, 18);
    ball(town, tone, 0, 7, z, r * 1.08, r * 0.9, r * 1.08);
    ball(town, amber, 0, 7 + r, z, 0.9);
  }
  ball(town, indigo, 0, 0.6, -37, 9, 6, 4.5);
  ball(town, plum, -9, 0.4, -35, 5, 4, 4);
  ball(town, indigo, 9, 0.4, -35, 5, 4, 4);
  ball(town, blue, 0, 1.3, -32.7, 2.4, 2.6, 0.5);
  for (let i = 0; i < 9; i++) {
    ball(town, foam, 0, 0.3, 14 + i * 2.6, 0.55);
  }
  for (let i = 0; i < 26; i++) {
    const a = (turn * i) / 26 + 0.12;
    const r = 36 + 3 * Math.sin(i * 5);
    ball(
      town,
      [jade, coral, plum][i % 3],
      r * Math.sin(a),
      0.7,
      r * Math.cos(a) - 1,
      1.4,
      1.2 + (i % 4) * 0.7,
      1.4,
    );
  }
  for (let i = 0; i < 4; i++) {
    const leg = group(root);
    leg.rotation.y = (turn * (i + 0.5)) / 4;
    curve(
      leg,
      gold,
      [
        [0, 0.8, 1.62],
        [0, 0.55, 2.0],
        [0, 0.1, 1.92],
      ],
      0.07,
      8,
    );
  }
  return root;
}

function pavilion(tone: T.Material) {
  const root = new T.Group();
  cylinder(root, lapis, 0, 0.05, 0, 2.5, 2.62, 0.1, 32);
  ring(root, gold, 0, 0.11, 0, 2.5, 0.06, true, 32);
  cylinder(root, mint, 0, 0.09, 0, 2.3, 2.3, 0.06, 32);
  star(root, turquoise, 0, 0.13, 0, 1.5).rotation.x = -Math.PI / 2;
  star(root, gold, 0, 0.16, 0, 0.8).rotation.x = -Math.PI / 2;
  for (let i = 0; i < 6; i++) {
    const post = group(root);
    post.rotation.y = (turn * (i + 0.5)) / 6;
    cylinder(post, pearl, 0, 1.6, 2.2, 0.11, 0.16, 3.1, 10);
    for (const y of [0.24, 3.02]) {
      cylinder(post, gold, 0, y, 2.2, 0.23, 0.23, 0.1, 10);
    }
    ball(post, foam, 0, 2.62, 2.04, 0.1, 0.17, 0.1);
    const next = group(root);
    next.rotation.y = (turn * (i + 1)) / 6;
    curve(
      next,
      gold,
      [
        [-1.1, 2.94, 1.91],
        [-0.6, 3.22, 1.98],
        [0, 3.36, 2.0],
        [0.6, 3.22, 1.98],
        [1.1, 2.94, 1.91],
      ],
      0.05,
      12,
    );
  }
  cylinder(root, lapis, 0, 3.24, 0, 2.52, 2.42, 0.26, 28);
  const cap = group(root, 0, 3.36, 0);
  dome(cap, tone, 2.5, 2.1, 8);
  star(cap, amber, 0, 2.3, 0, 0.24, 4);
  return root;
}

function shellSeat(tone: T.Material) {
  const root = new T.Group();
  cylinder(root, pearl, 0, 0.22, 0, 0.62, 0.5, 0.44, 20);
  cylinder(root, rouge, 0, 0.47, 0, 0.58, 0.62, 0.1, 20);
  ring(root, gold, 0, 0.42, 0, 0.62, 0.045, true, 20);
  for (let i = -3; i <= 3; i++) {
    const leaf = group(root, 0, 0.36, -0.42);
    leaf.rotation.z = i * 0.3;
    const h = 1.1 - 0.03 * i * i;
    ball(leaf, i % 2 ? tone : pearl, 0, h / 2, 0, 0.17, h / 2, 0.1);
    ball(leaf, gold, 0, h, 0.03, 0.06);
  }
  return root;
}

// Silk is cut as a double-sided strip. Its weight comes from the gold bar
// and the pearls, not from an additional animated skeleton.
function banner(tone: T.Material, height: number) {
  const root = new T.Group();
  bar(root, gold, [-0.92, 0, 0.12], [0.92, 0, 0.12], 0.05);
  for (const side of sides) ball(root, amber, side * 0.98, 0, 0.12, 0.11);
  const cloth = new T.Shape();
  cloth.moveTo(-0.8, 0);
  cloth.lineTo(0.8, 0);
  cloth.lineTo(0.8, -height + 0.7);
  cloth.lineTo(0, -height);
  cloth.lineTo(-0.8, -height + 0.7);
  cloth.closePath();
  mesh(
    root,
    new T.ExtrudeGeometry(cloth, { depth: 0.035, bevelEnabled: false }),
    tone,
    0,
    0,
    0.08,
  );
  for (const side of sides) {
    bar(
      root,
      gold,
      [side * 0.76, -0.04, 0.13],
      [side * 0.76, -height + 0.72, 0.13],
      0.03,
    );
    bar(
      root,
      gold,
      [side * 0.76, -height + 0.72, 0.13],
      [0, -height + 0.06, 0.13],
      0.03,
    );
  }
  const crest = group(root, 0, -height * 0.44, 0.14);
  for (let i = -3; i <= 3; i++) {
    const leaf = group(crest, 0, -0.35, 0);
    leaf.rotation.z = i * 0.32;
    ball(leaf, i % 2 ? mint : pearl, 0, 0.42, 0, 0.11, 0.42, 0.045);
  }
  ball(crest, amber, 0, -0.32, 0.05, 0.16, 0.16, 0.08);
  star(root, foam, 0, -height * 0.18, 0.14, 0.22);
  star(root, foam, 0, -height * 0.72, 0.14, 0.18, 4);
  ball(root, pearl, 0, -height - 0.09, 0.1, 0.12);
  return root;
}

function liftPad() {
  const root = new T.Group();
  cylinder(root, lapis, 0, 0.015, 0, 1.34, 1.4, 0.05, 32);
  ring(root, gold, 0, 0.05, 0, 1.33, 0.06, true, 32);
  ring(root, foam, 0, 0.055, 0, 1.08, 0.045, true, 32);
  for (let i = 0; i < 8; i++) {
    const petal = group(root);
    petal.rotation.y = (turn * i) / 8;
    ball(petal, i % 2 ? turquoise : mint, 0, 0.045, 0.62, 0.17, 0.025, 0.38);
    ball(petal, amber, 0, 0.08, 1.2, 0.06);
  }
  return root;
}

// Corbels carry the galleries, so there are no posts in the guarded lane.
function corbel(reach: number) {
  const root = new T.Group();
  curve(
    root,
    pearl,
    [
      [0, -1.75, 0.16],
      [0, -1.32, reach * 0.24],
      [0, -0.62, reach * 0.5],
      [0, -0.12, reach * 0.94],
    ],
    0.15,
    10,
  );
  curve(
    root,
    gold,
    [
      [0, -1.92, 0.2],
      [0, -1.5, reach * 0.3],
      [0, -0.82, reach * 0.57],
      [0, -0.3, reach * 0.95],
    ],
    0.045,
    10,
  );
  for (let i = 0; i < 4; i++) {
    const t = i / 4;
    ball(root, i % 2 ? coral : violet, 0, -0.42 - t * 0.9, reach * (0.42 - t * 0.35), 0.2, 0.32, 0.2);
  }
  ball(root, foam, 0, -0.34, reach * 0.95, 0.12, 0.17, 0.12);
  return root;
}

function loggia(length: number, bays: number) {
  const root = new T.Group();
  const top = upper;
  const span = length / bays;
  block(root, lapis, 0, ground + 0.2, 0, length, 0.4, 0.56);
  block(root, gold, 0, ground + 0.42, 0, length, 0.066, 0.62);
  block(root, jade, 0, ground + 1.08, 0, length, 0.18, 0.45);
  block(root, gold, 0, ground + 1.19, 0, length, 0.07, 0.52);
  for (let i = 0; i < bays; i++) {
    const bay = group(root, (i + 0.5 - bays / 2) * span, 0, 0);
    bay.add(arch(span, ground, -2.7, -1.15, top, false));
    for (let k = 1; k < 7; k++) {
      const x = (k / 7 - 0.5) * span;
      cylinder(bay, mint, x, ground + 0.72, 0, 0.06, 0.125, 0.66, 6);
      ball(bay, pearl, x, ground + 0.83, 0, 0.12, 0.16, 0.12);
    }
  }
  return root;
}

function parapet(length: number) {
  const root = balustrade(length, []);
  const count = Math.max(2, Math.round(length / 2.1));
  for (let i = 0; i <= count; i++) {
    const x = (i / count - 0.5) * (length - 0.3);
    block(root, pearl, x, 0.62, 0, 0.4, 1.24, 0.42);
    block(root, gold, x, 1.27, 0, 0.52, 0.1, 0.54);
    const shell = group(root, x, 1.32, 0);
    for (let k = -2; k <= 2; k++) {
      const leaf = group(shell);
      leaf.rotation.z = k * 0.36;
      ball(leaf, k % 2 ? coral : pearl, 0, 0.24, 0, 0.075, 0.24, 0.07);
    }
    ball(shell, i % 2 ? foam : amber, 0, 0.09, 0, 0.13);
  }
  return root;
}

function coffers(
  root: T.Object3D,
  y: number,
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  open?: (x: number, z: number) => boolean,
) {
  const nx = Math.max(1, Math.round((x1 - x0) / 2.1));
  const nz = Math.max(1, Math.round((z1 - z0) / 2.1));
  const w = (x1 - x0) / nx;
  const d = (z1 - z0) / nz;
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < nz; j++) {
      const x = x0 + (i + 0.5) * w;
      const z = z0 + (j + 0.5) * d;
      if (open?.(x, z)) continue;
      block(root, jade, x, y, z, w - 0.36, 0.08, d - 0.36);
      block(root, indigo, x, y - 0.03, z, w - 0.62, 0.08, d - 0.62);
      ball(root, (i + j) % 2 ? amber : foam, x, y - 0.09, z, 0.1, 0.05, 0.1);
    }
  }
}

// ---- Ground floor -------------------------------------------------------

function centreGround() {
  const { root, base, d } = plinth(-8.2, -17.13, 8.2, 8.03);
  blindArches(base, 7.2, d / 2, Math.PI);
  const y = ground + 0.02;
  // The runner leads past both star mosaics to the royal gate.
  block(root, lapis, 0, y, 1.85, 3.6, 0.024, 15.95);
  for (const side of sides) {
    block(root, gold, side * 1.61, y + 0.017, 1.85, 0.09, 0.025, 15.95);
    inlay(root, y, side * 2.35, -3.75, side * 4.05, 4.35, turquoise, 0.09);
    lozenges(
      root,
      y + 0.006,
      [-2.9, -0.8, 1.3, 3.4].map((z) => [side * 3.2, z]),
      0.5,
    );
  }
  lozenges(
    root,
    y + 0.014,
    Array.from({ length: 15 }, (_, i) => [0, -4.87 + i]),
  );
  // Rotunda beneath the great dome.
  const hall = group(root, 0, 0, -10.5);
  cylinder(hall, lapis, 0, ground + 0.018, 0, 4.61, 4.61, 0.026, 48);
  for (const r of [3.84, 4.11, 4.56, 7.05]) {
    ring(hall, gold, 0, ground + 0.028, 0, r, 0.048, true);
  }
  for (let i = 0; i < 24; i++) {
    const petal = group(hall, 0, ground + 0.035, 0);
    petal.rotation.y = (turn * i) / 24;
    ball(petal, i % 2 ? turquoise : mint, 0, 0, 2.84, 0.271, 0.024, 0.942);
    block(petal, i % 2 ? foam : gold, 0, 0, 4.32, 0.2, 0.021, 0.2).rotation.y =
      Math.PI / 4;
  }
  for (const [x, z] of [
    [5.2, 0],
    [2.6, 4.503],
    [-2.6, 4.503],
    [-5.2, 0],
    [-2.6, -4.503],
    [2.6, -4.503],
  ]) {
    footprint(root, x, ground + 0.045, z - 10.5, 3.4);
  }
  footprint(root, 0, ground + 0.047, -11.45, 9);
  for (const side of sides) {
    footprint(root, side * 4.6, ground + 0.05, 4.9, 3);
    footprint(root, side * 4.6, ground + 0.05, -1.5, 3);
  }
  return root;
}

function wingGround(side: number) {
  const x0 = side < 0 ? -17.03 : 8.2;
  const x1 = side < 0 ? -8.2 : 17.03;
  const { root, base, w, d } = plinth(x0, -23.98, x1, 8.03);
  blindArches(base, 7, d / 2, 0);
  blindArches(base, 7, d / 2, Math.PI);
  blindArches(base, 29, w / 2, (side * Math.PI) / 2);
  const y = ground + 0.02;
  const lamp = side < 0 ? foam : rose;
  function area(a: number, z0: number, b: number, z1: number, tone = gold) {
    inlay(
      root,
      y,
      Math.min(side * a, side * b),
      z0,
      Math.max(side * a, side * b),
      z1,
      tone,
    );
  }
  area(8.75, -3.35, 13.1, 7.3);
  area(8.95, -14.4, 16.2, -4.45);
  area(9.15, -14.2, 16.0, -4.65, turquoise);
  area(8.75, -23.2, 16.2, -15.45);
  // A lit star on both thresholds marks where the patrol cannot follow.
  for (const z of [-3.9, -14.9]) {
    const step = group(root, side * 12.3, y + 0.006, z);
    block(step, lapis, 0, 0, 0, 3.4, 0.024, 1.5);
    for (const face of sides) {
      block(step, gold, 0, 0.012, face * 0.72, 3.4, 0.024, 0.07);
    }
    star(step, lamp, 0, 0.03, 0, 0.5, 4).rotation.x = -Math.PI / 2;
    for (const face of sides) {
      star(step, gold, face * 1.1, 0.03, 0, 0.27, 4).rotation.x = -Math.PI / 2;
    }
  }
  lozenges(
    root,
    y + 0.004,
    [-6.3, -12.5].map((z) => [side * 9.7, z]),
    0.6,
  );
  footprint(root, side * 12.6, ground + 0.05, -9.4, 7);
  return root;
}

// ---- Upper floor --------------------------------------------------------

const low = -0.02;

function naveGallery() {
  const outline: [number, number][] = [
    [-8.2, -4.3],
    [-4.6, -4.3],
    [-4.6, 4.9],
    [4.6, 4.9],
    [4.6, -4.3],
    [8.2, -4.3],
    [8.2, 7.8],
    [-8.2, 7.8],
  ];
  const root = slab(outline, [], low, upper, mint, indigo);
  const y = upper + 0.012;
  for (const side of sides) {
    const x0 = side < 0 ? -7.9 : 4.95;
    const x1 = side < 0 ? -4.95 : 7.9;
    inlay(root, y, x0, -4.0, x1, 7.5);
    lozenges(
      root,
      y,
      [-3, -1, 1.05, 3.1, 5.2].map((z) => [side * 6.4, z]),
      0.55,
    );
    coffers(root, low - 0.02, side < 0 ? -8 : 4.7, -4.1, side < 0 ? -4.7 : 8, 7.6);
  }
  block(root, lapis, 0, y, 6.4, 9.4, 0.02, 1.7);
  for (const z of [5.5, 7.3]) block(root, gold, 0, y + 0.01, z, 9.4, 0.02, 0.07);
  lozenges(
    root,
    y + 0.014,
    [-3.6, -1.8, 0, 1.8, 3.6].map((x) => [x, 6.4]),
    0.6,
  );
  coffers(root, low - 0.02, -4.5, 5, 4.5, 7.6);
  return root;
}

function frontBalcony() {
  const root = slab(rect(-3.5, 7.8, 3.5, 10.2), [], low, upper, mint, indigo);
  inlay(root, upper + 0.012, -3.1, 8.2, 3.1, 9.8);
  star(root, turquoise, 0, upper + 0.03, 9.05, 0.72).rotation.x = -Math.PI / 2;
  star(root, gold, 0, upper + 0.05, 9.05, 0.4).rotation.x = -Math.PI / 2;
  for (const x of [-2.9, 2.9]) {
    const bracket = group(root, x, upper - 0.5, 7.98);
    bracket.add(corbel(2.1));
  }
  // Pearls hang between the brackets and frame the lower gate.
  curve(
    root,
    gold,
    [
      [-3.3, low - 0.06, 10.16],
      [-1.8, low - 0.42, 10.16],
      [0, low - 0.12, 10.16],
      [1.8, low - 0.42, 10.16],
      [3.3, low - 0.06, 10.16],
    ],
    0.05,
    22,
  );
  for (let i = 0; i < 9; i++) {
    const x = -2.8 + i * 0.7;
    ball(root, i % 2 ? foam : amber, x, low - 0.47 + 0.1 * Math.cos(x * 3.4), 10.17, 0.1);
  }
  return root;
}

function wingUpper(side: number) {
  // The open well at the outer wall belongs to the staircase below.
  const outline = flip(
    [
      [8.2, -3.9],
      [13.4, -3.9],
      [13.4, 5.9],
      [16.8, 5.9],
      [16.8, 7.8],
      [8.2, 7.8],
    ],
    side,
  );
  if (side < 0) outline.reverse();
  const root = slab(outline, [], low, upper, mint, indigo);
  const a = side < 0 ? -13.1 : 8.6;
  const b = side < 0 ? -8.6 : 13.1;
  inlay(root, upper + 0.012, a, -3.5, b, 7.4);
  coffers(root, low - 0.02, side < 0 ? -13.3 : 8.4, -3.6, side < 0 ? -8.4 : 13.3, 7.5);
  return root;
}

function highGallery(side: number) {
  const root = slab(
    side < 0 ? rect(-11.4, -14.9, -8.2, -3.9) : rect(8.2, -14.9, 11.4, -3.9),
    [],
    low,
    upper,
    mint,
    indigo,
  );
  const y = upper + 0.012;
  block(root, lapis, side * 9.8, y, -9.4, 1.9, 0.02, 10.4);
  for (const x of [8.85, 10.75]) {
    block(root, gold, side * x, y + 0.008, -9.4, 0.06, 0.02, 10.4);
  }
  lozenges(
    root,
    y + 0.01,
    [-5, -7.2, -9.4, -11.6, -13.8].map((z) => [side * 9.8, z]),
    0.6,
  );
  coffers(root, low - 0.02, side < 0 ? -11.3 : 8.45, -14.6, side < 0 ? -8.45 : 11.3, -4.2);
  for (const z of [-5.6, -13.2]) {
    const support = group(root, side * 8.42, low, z);
    support.rotation.y = (side * Math.PI) / 2;
    support.add(corbel(2.7));
  }
  return root;
}

function starBalcony(side: number) {
  const root = slab(
    side < 0 ? rect(-12.4, -18.4, -8.2, -14.9) : rect(8.2, -18.4, 12.4, -14.9),
    [],
    low,
    upper,
    mint,
    indigo,
  );
  inlay(
    root,
    upper + 0.012,
    side < 0 ? -12.0 : 8.6,
    -18.0,
    side < 0 ? -8.6 : 12.0,
    -15.3,
  );
  coffers(root, low - 0.02, side < 0 ? -12.2 : 8.4, -18.2, side < 0 ? -8.4 : 12.2, -15.2);
  return root;
}

function royalBox(side: number) {
  const root = slab(
    side < 0 ? rect(-8.2, -11.7, -6.0, -7.1) : rect(6.0, -11.7, 8.2, -7.1),
    [],
    low,
    upper,
    mint,
    indigo,
  );
  inlay(
    root,
    upper + 0.012,
    side < 0 ? -7.95 : 6.35,
    -11.35,
    side < 0 ? -6.35 : 7.95,
    -7.45,
  );
  for (const z of [-10.9, -7.9]) {
    const support = group(root, side * 8.0, low, z);
    support.rotation.y = (-side * Math.PI) / 2;
    support.add(corbel(1.9));
  }
  return root;
}

// ---- Roofs --------------------------------------------------------------

function centreRoof() {
  const under = 7.86;
  const root = slab(
    rect(-8.2, -17.13, 8.2, 8.03),
    [circle(0, 0.6, 3.45), circle(0, -10.5, 5.0, 48)],
    under,
    roof,
    mint,
    indigo,
  );
  const open = (x: number, z: number) =>
    Math.hypot(x, z - 0.6) < 4.7 || Math.hypot(x, z + 10.5) < 6.2;
  coffers(root, under - 0.02, -8, -16.7, 8, -4.6, open);
  coffers(root, under - 0.02, -8, -4, 8, 7.6, open);
  const y = roof + 0.012;
  for (const [z, r] of [
    [0.6, 4.35],
    [-10.5, 6.35],
  ]) {
    for (const [offset, tone] of [
      [0, gold],
      [0.3, turquoise],
    ] as const) {
      ring(root, tone, 0, y, z, r + offset, 0.05, true, 48);
    }
  }
  return root;
}

function wingRoof(side: number) {
  const under = 7.86;
  const root = slab(
    side < 0 ? rect(-17.03, -23.98, -8.2, 8.03) : rect(8.2, -23.98, 17.03, 8.03),
    [circle(side * 12.5, 1.9, 3.0, 36), circle(side * 12.5, -19.3, 3.2, 36)],
    under,
    roof,
    mint,
    indigo,
  );
  const open = (x: number, z: number) =>
    Math.hypot(x - side * 12.5, z - 1.9) < 4.0 ||
    Math.hypot(x - side * 12.5, z + 19.3) < 4.2;
  const a = side < 0 ? -16.5 : 8.5;
  const b = side < 0 ? -8.5 : 16.5;
  coffers(root, under - 0.02, a, -23.4, b, -15.2, open);
  coffers(root, under - 0.02, a, -14.6, b, -4.2);
  coffers(root, under - 0.02, a, -3.6, b, 7.5, open);
  const y = roof + 0.012;
  inlay(root, y, a, -14.4, b, 7.3, turquoise, 0.1);
  for (const [offset, tone] of [
    [0, gold],
    [0.26, lapis],
  ] as const) {
    ring(root, tone, side * 12.5, y, 1.9, 3.6 + offset, 0.05, true, 40);
  }
  lozenges(
    root,
    y,
    [-5.6, -13].flatMap((z): [number, number][] =>
      [9.4, 12.5, 15.6].map((x) => [side * x, z]),
    ),
    0.8,
  );
  return root;
}

export async function citadel() {
  const pack = new Pack();
  glass = moonGlass();
  slit = lightwell();
  const occluders: Record<string, number[]> = {};
  const add = (name: string, root: T.Object3D) => {
    const faces = occlusionFaces(root);
    if (faces.length) {
      occluders[name] = faces;
    }
    return pack.model(name, root, { local: true, merge: true });
  };
  // A floor is drawn in palace coordinates, then moved to its own pivot.
  const place = (
    name: string,
    x: number,
    y: number,
    z: number,
    root: T.Object3D,
  ) => {
    const pivot = new T.Group();
    pivot.position.set(x, y, z);
    pivot.attach(root);
    return add(name, pivot);
  };

  // Walls of the lower floor. A name describes a length and its windows.
  const g = ground;
  const u = upper;
  const r = roof;
  const tall = (at: number, width = 2.1, face?: number): Window => ({
    at,
    width,
    height: 4.9,
    base: 1.15,
    face,
  });
  await add("low_front", wall(6, g, u, [{ at: 1.72, width: 1.6 }], [-2.8, 2.8]));
  await add("low_seal_east", wall(6, g, u, [{ at: 0.7, face: -1 }], [2.8]));
  await add("low_seal_west", wall(6, g, u, [{ at: -0.7, face: -1 }], [-2.8]));
  await add(
    "low_rear",
    wall(7.6, g, u, [
      { at: -2.36, width: 1.66 },
      { at: 0, width: 2.3 },
      { at: 2.36, width: 1.66 },
    ]),
  );
  await add("low_corner", wall(1.1, g, u));
  await add("low_aisle_back", wall(3.05, g, u, [{ at: 0.1, width: 1.5 }]));
  await add("low_aisle_front", wall(4.45, g, u, [{ at: 0, width: 1.6, face: 1 }], [-1.6, 1.6]));
  await add("low_throne_back", wall(5.55, g, u, [{ at: -1.125, width: 1.7 }], [-2.4]));
  await add("low_throne_front", wall(3.15, g, u, [{ at: 0, width: 1.6 }]));
  await add("low_star_side", wall(6.85, g, u, [{ at: 1.5 }, { at: -0.6 }], [0.45]));
  await add(
    "low_wing",
    wall(8.6, g, u, [{ at: -1.9 }, { at: 0.2 }], [-3.4, -0.85, 1.4]),
  );
  await add(
    "low_shore",
    wall(
      11.7,
      g,
      u,
      [-3.6, -0.3, 3].map((at) => ({ at, face: 1 })),
      [-5.2, -1.95, 1.35, 4.6],
    ),
  );
  await add(
    "low_star_shore",
    wall(8.85, g, u, [{ at: -2.5 }, { at: 0 }, { at: 2.5 }], [-1.25, 1.25]),
  );
  await add(
    "low_star_rear",
    wall(8.6, g, u, [{ at: -2.5 }, { at: 0 }, { at: 2.5 }], [-1.25, 1.25]),
  );
  await add("low_door_near", wall(2.1, g, u));
  await add("low_door_far", wall(2.5, g, u));
  await add("arch_wing", arch(4.6, g, -3.1, -1.55, u));
  await add("arch_grille", arch(3.9, g, -2.2, -1.0, u));
  await add("arch_door", arch(4, g, -3.0, -1.45, u));
  await add("lintel_gate", lintel(4.4, -0.98, u));
  await add("lintel_rear", lintel(3.3, -0.98, u));
  await add("loggia", loggia(11, 3));

  // Upper storey.
  await add("high_front", wall(6.5, u, r, [tall(1.95, 1.8)], [-3, 3]));
  await add("high_seal", wall(16.4, u, r, [], [-7.4, -4.6, 4.6, 7.4]));
  await add(
    "high_rear",
    wall(
      16.4,
      u,
      r,
      [-5.6, -2.8, 0, 2.8, 5.6].map((at) => tall(at)),
      [-7, -4.2, -1.4, 1.4, 4.2, 7],
    ),
  );
  await add("high_aisle_back", wall(3.35, u, r, [tall(0, 1.7)]));
  await add("high_aisle_front", wall(4.75, u, r, [tall(0)], [-1.7, 1.7]));
  await add("high_throne_back", wall(5.7, u, r, [tall(-1.05, 1.9)], [-2.5]));
  await add("high_throne_front", wall(3.3, u, r, [tall(0, 1.7)]));
  await add("high_star_side", wall(6.85, u, r, [tall(1.6, 1.9), tall(-0.7, 1.9)], [0.45]));
  await add(
    "high_wing",
    wall(8.6, u, r, [tall(-2.3), tall(0.4), tall(3)], [-0.95, 1.7]),
  );
  await add(
    "high_shore",
    wall(
      11.7,
      u,
      r,
      [-4.2, -1.4, 1.4, 4.2].map((at) => tall(at)),
      [-2.8, 0, 2.8],
    ),
  );
  await add(
    "high_loggia",
    wall(
      11,
      u,
      r,
      [-3.5, 0, 3.5].map((at) => tall(at, 2.3)),
      [-1.75, 1.75],
    ),
  );
  await add(
    "high_star_shore",
    wall(8.85, u, r, [tall(-2.6), tall(0), tall(2.6)], [-1.3, 1.3]),
  );
  await add(
    "high_star_rear",
    wall(8.6, u, r, [tall(-2.6), tall(0), tall(2.6)], [-1.3, 1.3]),
  );
  await add("high_cross", wall(5.38, u, r, [tall(0.1, 2.3)], [-1.6, 1.8]));
  await add("high_shell", lintel(3.2, 6.16, r));
  await add("high_balcony", arch(3.4, u, 3.9, 5.4, r));
  await add("high_arch", arch(4, u, 4.0, 5.9, r));
  await add("high_box", arch(3.6, u, 4.0, 5.7, r));
  await add("rose_window", roseWindow(2.7));

  // Floors, ceilings and roofs.
  await place("ground_centre", 0, -6.6, -4.55, centreGround());
  for (const [name, side] of [
    ["west", -1],
    ["east", 1],
  ] as const) {
    const x = 12.5 * side;
    await place("ground_" + name, x, -6.6, -7.975, wingGround(side));
    await place("upper_" + name, x, 0.6, 1.95, wingUpper(side));
    await place("gallery_" + name, 9.8 * side, 0.6, -9.4, highGallery(side));
    await place("star_balcony_" + name, 10.3 * side, 0.6, -16.65, starBalcony(side));
    await place("royal_box_" + name, 7.1 * side, 0.6, -9.4, royalBox(side));
    await place("roof_" + name, x, 8.4, -7.975, wingRoof(side));
    await add("stairs_" + name, staircase(side, side > 0));
    await add("reef_island_" + name, reefIsland(2.4, 3.2, side));
  }
  await place("nave_gallery", 0, 0.6, 1.75, naveGallery());
  await place("front_balcony", 0, 0.6, 9, frontBalcony());
  await place("roof_centre", 0, 8.4, -4.55, centreRoof());

  // Columns share a radius with their collision cylinders.
  await add("column_low", column(g, low, 0.33));
  await add("column_high", column(u, 7.86, 0.26, violet));
  await add("column_throne", column(g, 6.9, 0.36));
  await add("gallery_arch", arch(6.4, g, -1.75, -0.95, low, false, false));
  await add("gallery_arch_wide", arch(9.2, g, -1.9, -0.95, low, false, false));

  const circlet = new T.Group();
  cylinder(circlet, turquoise, 0, 7.34, 0, 5.75, 5.52, 0.62, 48);
  // Leave the centre open. The cylinder above is only the outer fascia.
  circlet.clear();
  lathe(
    circlet,
    turquoise,
    [
      [5.02, 7.86],
      [5.02, 7.0],
      [5.3, 6.88],
      [5.62, 7.0],
      [5.62, 7.86],
    ].reverse(),
    48,
  );
  for (const [radius, y] of [
    [5.02, 7.06],
    [5.62, 7.06],
    [5.02, 7.7],
  ]) {
    ring(circlet, gold, 0, y, 0, radius, 0.07, true, 48);
  }
  for (let i = 0; i < 24; i++) {
    const bead = group(circlet);
    bead.rotation.y = (turn * i) / 24;
    ball(bead, i % 2 ? foam : amber, 0, 7.38, 4.98, 0.12);
    ball(bead, i % 2 ? amber : foam, 0, 7.38, 5.66, 0.12);
  }
  await add("throne_ring", circlet);

  await add("vault_nave", vault(3.45, 3.5, 12, foam));
  await add("vault_throne", vault(5.0, 5.3, 16, rose));
  await add("vault_wing", vault(3.0, 2.6, 10, foam));
  await add("vault_star", vault(3.2, 3.6, 12, blue));
  await add("dome_nave", crownRoof(4.5, 5.0, turquoise));
  await add("dome_throne", crownRoof(6.5, 7.4, lapis));
  await add("dome_wing", crownRoof(3.9, 3.9, violet));
  await add("dome_star", crownRoof(4.2, 5.0, turquoise));

  await add("tower_gate", tower(1.21, 10.7, 3.9, turquoise, [-3.4, 3.8, 8.9]));
  await add("tower_corner", tower(1.35, 9.9, 3.8, violet, [-3.4, 3.8, 8.2]));
  await add("tower_rear", tower(1.41, 12.2, 4.3, lapis, [-3.4, 3.8, 10.6]));
  for (const [name, height, radius, tile] of [
    ["spire_tall", 8.6, 0.81, turquoise],
    ["spire_low", 6.6, 0.72, violet],
  ] as const) {
    const node = new T.Group();
    tideSpire(node, slit, 0, 0, height, radius, tile);
    node.children[0].position.y = 0;
    await add(name, node);
  }

  await add("rail_nave_side", balustrade(9.2, []));
  await add("rail_nave_front", balustrade(9.2, []));
  await add("rail_balcony", balustrade(7));
  await add("rail_balcony_side", balustrade(2.4, []));
  await add("rail_gallery", balustrade(11));
  await add("rail_star", balustrade(4.2));
  await add("rail_star_side", balustrade(3.5, []));
  await add("rail_box", balustrade(4.6));
  await add("rail_box_side", balustrade(2.2, []));
  await add("rail_well", balustrade(9.6, []));
  await add("parapet_front", parapet(9.4));
  await add("parapet_middle", parapet(6.4));
  await add("parapet_shore", parapet(21));
  await add("parapet_wing", parapet(8.6));
  await add("parapet_rear", parapet(13.4));
  await add("parapet_step", parapet(2.0));

  await add("jelly_lamp", jellyLamp(1.35, 14));
  await add("jelly_lamp_small", jellyLamp(0.72, 9));
  await add("clam_west", clam(turquoise, violet));
  await add("clam_east", clam(coral, rouge));
  await add("kelp_long", kelpBed(1.5, 5.2, 551));
  await add("kelp_square", kelpBed(2.2, 2.2, 982));
  await add("singing_shell", singingShell());
  await add("tide_bell", tideBell());
  await add("whale_body", whaleBody());
  await add("whale_tail", whaleTail());
  await add("whale_fin", whaleFin());
  await add("chart_table", chartTable());
  await add("pavilion_west", pavilion(violet));
  await add("pavilion_east", pavilion(coral));
  await add("seat_teal", shellSeat(turquoise));
  await add("seat_rose", shellSeat(coral));
  await add("banner_violet", banner(plum, 5.4));
  await add("banner_teal", banner(jade, 5.4));
  await add("lift_pad", liftPad());
  const lamp = new T.Group();
  beacon(lamp, 0, 0.23, 0);
  await add("beacon", lamp);
  const crown = new T.Group();
  scallop(crown);
  ball(crown, blue, 0, 0.932, 0.49, 0.728);
  await add("crest", crown);
  await pack.write("citadel", { occluders });
}
