import * as T from "three";
import { inscription } from "../academic/gallery";
import type { Season } from "../calendar";
import { flowerBeds } from "../courtyardFlowers";
import { markLantern } from "../lanterns";
import { separateFaces } from "../visibility";
import {
  ball,
  bar,
  block,
  curve,
  cylinder,
  group,
  lathe,
  mesh,
  painting,
  panel,
  ring,
  rng,
  star,
  turn,
  type Point,
} from "../rooms/workshop";
import type { TownObstacle } from "./townPlan";
import type { Paint } from "./villageCraft";

const arches = [
  { x: 28.7, z: -1, entry: true },
  { x: 37, z: -8.7, entry: false },
  { x: 37, z: -32.4, entry: false },
];
const span = 2.73;
const pool = { x: 30.5, z: -19, radius: 2.74 };
const beds = [
  { x: 31, z: 5.2, radius: 2.61 },
  { x: 42, z: 4.1, radius: 2.09 },
  { x: 45.3, z: 6.7, radius: 1.17 },
  { x: 30.9, z: -9.6, radius: 2.38 },
  { x: 43.5, z: -10, radius: 2.59 },
  { x: 41.3, z: -6.5, radius: 1.07 },
  { x: 32.2, z: -28.7, radius: 1.67 },
  { x: 29, z: -31.4, radius: 2.08 },
  { x: 31.7, z: -36.1, radius: 2.36 },
  { x: 43, z: -31.5, radius: 2.16 },
  { x: 44.8, z: -35.2, radius: 1.39 },
];
const benches = [
  { x: 46.5, z: -5.3, direction: -1 },
  { x: 27.1, z: -25.1, direction: 1 },
  { x: 46.2, z: -27.1, direction: -1 },
];
const pavilion = { x: 43, z: -20, radius: 3.64 };
const posts = Array.from({ length: 8 }, (_, i) => {
  const angle = ((i + 0.5) * turn) / 8;
  return {
    angle,
    x: pavilion.x + pavilion.radius * Math.sin(angle),
    z: pavilion.z + pavilion.radius * Math.cos(angle),
  };
});

// Keep the arches and the pavilion fully walkable between their pillars.
export const gardenObstacles: TownObstacle[] = [
  pool,
  ...beds,
  ...posts.map(({ x, z }) => ({ x, z, radius: 0.29 })),
  ...benches.map(({ x, z }) => ({ x, z, halfX: 0.39, halfZ: 1.38 })),
  ...arches.flatMap(({ x, z, entry }) =>
    [-span, span].map((offset) => ({
      x: entry ? x : x + offset,
      z: entry ? z + offset : z,
      radius: 0.37,
    })),
  ),
];

const leaf = new T.OctahedronGeometry(1);
const jewel = new T.IcosahedronGeometry(1);

// A shallow cup of folded petals, with the local Y axis through the stamens.
function petalFan() {
  const points: number[] = [];
  const faces: number[] = [];
  for (let i = 0; i < 8; i++) {
    const angle = (i * turn) / 8;
    const dx = Math.sin(angle);
    const dz = Math.cos(angle);
    const start = points.length / 3;
    for (const [radius, side, height] of [
      [0, 0, 0],
      [0.61, -0.34, 0.35],
      [1, 0, 0.59],
      [0.61, 0.34, 0.35],
      [0.57, 0, 0.16],
      [0.57, 0, 0.04],
    ]) {
      points.push(dx * radius + dz * side, height, dz * radius - dx * side);
    }
    for (let j = 0; j < 4; j++) {
      const a = start + j;
      const b = start + ((j + 1) % 4);
      faces.push(a, b, start + 4, b, a, start + 5);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geo.setAttribute(
    "uv",
    new T.Float32BufferAttribute(new Float32Array((2 * points.length) / 3), 2),
  );
  geo.setIndex(faces);
  geo.computeVertexNormals();
  return geo;
}

const petals = petalFan();

function blossom(parent: T.Group, p: Paint, mat: T.Material, radius: number) {
  mesh(parent, petals, mat, 0, 0, 0).scale.setScalar(radius);
  mesh(parent, jewel, p.light, 0, 0.29 * radius, 0).scale.setScalar(
    radius * 0.29,
  );
}

function shadow(
  parent: T.Group,
  p: Paint,
  x: number,
  z: number,
  radius: number,
) {
  panel(parent, p.shadow, x, 0.029, z, 3.2 * radius, 3.2 * radius).rotation.x =
    -turn / 4;
}

function parterre(
  fixed: T.Group,
  p: Paint,
  flowers: T.Material,
  rand: () => number,
) {
  for (const { x, z, radius } of beds) {
    const bed = group(fixed, x, 0, z);
    shadow(bed, p, 0, 0, radius);
    cylinder(bed, p.stone, 0, 0.2, 0, radius, radius - 0.09, 0.42, 16);
    cylinder(bed, p.pale, 0, 0.41, 0, radius, radius + 0.03, 0.12, 16);
    cylinder(bed, p.brass, 0, 0.32, 0, radius + 0.01, radius + 0.01, 0.045, 16);
    ball(bed, p.pine, 0, 0.4, 0, radius * 0.96, 0.57, radius * 0.96);
    for (let i = 0; i < radius * 10; i++) {
      // A golden-angle spiral keeps the centre dense on small planters.
      const a = i * 2.4;
      const distance = Math.sqrt(i / (radius * 10));
      const r = radius * 0.83 * distance;
      const height = 0.41 + 0.5 * (1 - distance * distance);
      const tuft = group(bed, Math.cos(a) * r, height, Math.sin(a) * r);
      tuft.rotation.y = -a;
      const size = 0.66 + rand() * 0.45;
      for (const angle of [0.36, 1.98]) {
        panel(tuft, flowers, 0, size * 0.43, 0, size, size).rotation.y = angle;
      }
      if (i % 3 === 0) {
        bar(tuft, p.pine, [0, -0.07, 0], [0, size * 0.63, 0], 0.021);
        const bloom = group(tuft, 0, size * 0.63, 0);
        bloom.rotation.z = -distance * 0.93;
        blossom(bloom, p, i % 2 ? p.blossoms : p.pale, 0.31);
      }
    }
  }
}

function column(parent: T.Group, p: Paint, height: number, radius: number) {
  shadow(parent, p, 0, 0, radius * 1.73);
  cylinder(parent, p.stone, 0, 0.26, 0, radius * 0.8, radius, 0.54, 8);
  cylinder(parent, p.pine, 0, height / 2, 0, 0.105, 0.18, height, 10);
  for (const y of [0.52, height - 0.22, height]) {
    cylinder(parent, p.brass, 0, y, 0, radius * 0.84, radius * 0.78, 0.09, 10);
  }
}

function arch(fixed: T.Group, p: Paint, gate: (typeof arches)[number]) {
  const root = group(fixed, gate.x, 0, gate.z);
  if (gate.entry) {
    root.rotation.y = -turn / 4;
  }
  const spring = 2.86;
  for (const side of [-1, 1]) {
    const post = group(root, span * side, 0, 0);
    column(post, p, spring, 0.37);
    const ivy: Point[] = [];
    for (let i = 0; i <= 14; i++) {
      const angle = i * 0.88;
      const y = 0.48 + i * 0.17;
      const x = 0.18 * Math.cos(angle);
      const z = 0.18 * Math.sin(angle);
      ivy.push([x, y, z]);
      const blade = mesh(post, leaf, p.leaves, x * 1.48, y, z * 1.48);
      blade.scale.set(0.085, 0.24, 0.127);
      blade.rotation.set(0.54, angle, 0.57 * side);
    }
    curve(post, p.pine, ivy, 0.052, 25);
    for (const face of [-1, 1]) {
      const z = 0.36 * face;
      bar(post, p.brass, [0, 2.4, 0], [0, 2.4, z], 0.046);
      const bulb = cylinder(post, p.lamp, 0, 2.21, z, 0.142, 0.092, 0.38, 6);
      cylinder(post, p.brass, 0, 2.45, z, 0.043, 0.208, 0.16, 6);
      markLantern(
        bulb,
        panel(post, p.halo, 0, 2.21, z + 0.12 * face, 1.44, 1.44),
      );
    }
  }
  for (const offset of [-0.16, 0, 0.16]) {
    const arc = new T.TorusGeometry(
      span + offset,
      offset ? 0.047 : 0.139,
      6,
      32,
      Math.PI,
    );
    mesh(root, arc, offset ? p.brass : p.pine, 0, spring, 0).scale.y = 0.79;
  }
  for (let i = 0; i <= 26; i++) {
    const a = (i * Math.PI) / 26;
    const cluster = group(
      root,
      span * Math.cos(a),
      spring + span * 0.79 * Math.sin(a),
      0,
    );
    const blade = mesh(cluster, leaf, p.pine, 0, 0.08, 0);
    blade.rotation.z = a + 0.12;
    blade.scale.set(0.41, 0.25, 0.23);
    cluster.rotation.x = turn / 4;
    const rose = group(cluster, 0, 0.185, 0);
    blossom(rose, p, i % 3 ? p.blossoms : p.pale, i % 2 ? 0.335 : 0.46);
  }
  if (gate.entry) {
    const title = inscription("Сад бабочек");
    for (const x of [-1.52, 1.52]) {
      bar(root, p.brass, [x, 4.51, 0], [x, 3.8, 0], 0.046);
    }
    block(root, p.brass, 0, 3.83, 0, 4.16, 0.83, 0.13);
    for (const side of [-1, 1]) {
      panel(root, title, 0, 3.83, 0.072 * side, 4.06, 0.743).rotation.y =
        side < 0 ? Math.PI : 0;
    }
  } else {
    bar(root, p.brass, [0, 4.95, 0], [0, 4.24, 0], 0.027);
    star(root, p.lamp, 0, 4.21, 0, 0.42, 4);
    panel(root, p.halo, 0, 4.21, 0, 2.4, 2.4);
  }
}

function seats(fixed: T.Group, p: Paint) {
  for (const { x, z, direction } of benches) {
    const seat = group(fixed, x, 0, z);
    seat.rotation.y = (direction * turn) / 4;
    panel(seat, p.shadow, 0, 0.026, 0, 4.52, 1.56).rotation.x = -turn / 4;
    for (const edge of [-1, 1]) {
      const px = 1.16 * edge;
      block(seat, p.pine, px, 0.24, 0, 0.12, 0.48, 0.52);
      block(seat, p.pine, px, 0.78, -0.28, 0.1, 0.84, 0.1);
      bar(seat, p.pine, [px, 0.5, 0.25], [px, 0.74, 0.25], 0.046);
      block(seat, p.brass, px, 0.74, 0, 0.11, 0.07, 0.64);
      ball(seat, p.brass, px, 1.19, -0.28, 0.091);
    }
    for (const board of [-1, 0, 1]) {
      block(seat, p.wood, 0, 0.48, board * 0.215, 2.77, 0.093, 0.19);
      block(seat, p.wood, 0, 0.92 + board * 0.183, -0.212, 2.77, 0.154, 0.079);
    }
    star(seat, p.brass, 0, 0.92, -0.156, 0.215, 4);
  }
}

function lilyPool(fixed: T.Group, p: Paint) {
  const pond = group(fixed, pool.x, 0, pool.z);
  shadow(pond, p, 0, 0, pool.radius);
  cylinder(pond, p.stone, 0, 0.21, 0, 2.61, pool.radius, 0.46, 32);
  cylinder(pond, p.pale, 0, 0.48, 0, 2.72, 2.6, 0.15, 32);
  cylinder(pond, p.azure, 0, 0.55, 0, 2.51, 2.51, 0.044, 32);
  ring(pond, p.brass, 0, 0.561, 0, 2.59, 0.06, true, 32);
  for (let i = 0; i < 9; i++) {
    const spray = group(pond);
    spray.rotation.y = (turn * i) / 9;
    const r = 1.75 + 0.38 * Math.sin(i * 1.73);
    ball(spray, p.pine, 0, 0.583, r, 0.46, 0.043, 0.36);
    if (i % 2 === 0) {
      blossom(group(spray, 0, 0.597, r), p, p.blossoms, 0.364);
    }
    const stem = group(spray);
    stem.rotation.y = 0.28;
    const angle = i % 2 ? 0.83 : 1.04;
    const bud = ball(stem, p.pale, 0, 1.11, 0.49, 0.31, 0.19, 0.94);
    bud.rotation.x = -angle;
    const vein = ball(stem, p.brass, 0, 1.07, 0.584, 0.059, 0.135, 0.952);
    vein.rotation.x = -angle;
  }
  const bulb = ball(pond, p.lamp, 0, 1.75, 0, 0.47);
  const halo = panel(pond, p.halo, 0, 1.75, 0, 4.42, 4.42);
  halo.rotation.y = turn / 4;
  markLantern(bulb, halo);
}

function glasshouse(fixed: T.Group, p: Paint) {
  const house = group(fixed, pavilion.x, 0, pavilion.z);
  const height = 4.62;
  cylinder(house, p.pale, 0, -0.031, 0, 3.98, 3.99, 0.116, 32);
  cylinder(house, p.pine, 0, 0.027, 0, 2.98, 2.98, 0.015, 32);
  ring(house, p.brass, 0, 0.044, 0, 3.02, 0.053, true, 32);
  const medallion = star(house, p.brass, 0, 0.049, 0, 2.78, 8);
  medallion.rotation.x = -turn / 4;
  medallion.scale.z = 0.12;
  for (const { x, z, angle } of posts) {
    column(group(fixed, x, 0, z), p, height, 0.29);
    const frame = group(house);
    frame.rotation.y = angle;
    curve(
      frame,
      p.brass,
      [
        [0, height, 3.96],
        [0, 5.72, 3.44],
        [0, 6.42, 2.39],
        [0, 6.79, 1.16],
        [0, 7.36, 0.49],
      ],
      0.075,
      14,
    );
    for (const sign of [-1, 1]) {
      curve(
        frame,
        p.pine,
        [
          [0, 3.05, 3.64],
          [sign * 0.19, 3.86, 3.56],
          [sign * 0.65, 4.19, 3.37],
          [sign * 1.29, 4.28, 3.11],
        ],
        0.077,
        9,
      );
    }
    const lamp = group(frame);
    lamp.rotation.y = turn / 16;
    bar(lamp, p.brass, [0, 4.56, 3.37], [0, 3.89, 3.37], 0.029);
    cylinder(lamp, p.brass, 0, 3.86, 3.37, 0.055, 0.27, 0.26, 8);
    const bulb = ball(lamp, p.lamp, 0, 3.55, 3.37, 0.177, 0.289, 0.177);
    const halo = panel(lamp, p.halo, 0, 3.55, 3.37, 2.23, 2.23);
    halo.rotation.y = turn / 4;
    markLantern(bulb, halo);
  }
  const glass = new T.MeshStandardMaterial({
    color: 0x58cbc5,
    metalness: 0.31,
    roughness: 0.24,
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
  });
  const shell = lathe(
    house,
    glass,
    [
      [3.96, height],
      [3.44, 5.72],
      [2.39, 6.42],
      [1.16, 6.79],
      [0.49, 7.36],
    ],
    16,
  );
  shell.rotation.y = turn / 16;
  separateFaces(shell);
  for (const [y, r] of [
    [height, 3.96],
    [5.72, 3.44],
    [6.79, 1.16],
  ]) {
    ring(house, p.brass, 0, y, 0, r, 0.083, true, 32);
  }
  mesh(
    house,
    new T.CylinderGeometry(4.03, 3.8, 0.32, 32, 1, true),
    p.pine,
    0,
    height - 0.18,
    0,
  );
  cylinder(house, p.brass, 0, 7.39, 0, 0.37, 0.59, 0.24, 12);
  cylinder(house, p.pine, 0, 7.96, 0, 0.074, 0.37, 0.93, 8);
  star(house, p.light, 0, 8.52, 0, 0.58);
  star(house, p.light, 0, 8.52, 0, 0.58).rotation.y = turn / 4;
  panel(house, p.halo, 0, 8.51, 0, 3.51, 3.51);
  bar(house, p.brass, [0, 6.55, 0], [0, 4.61, 0], 0.051);
  markLantern(
    ball(house, p.lamp, 0, 4.32, 0, 0.37),
    panel(house, p.halo, 0, 4.32, 0, 3.5, 3.5),
  );
}

// One painted forewing and hindwing. Both halves share the same texture;
// their hinge follows the abdomen, even when the insect banks on a turn.
function wingPattern() {
  const pattern = painting(256, 320, (ctx) => {
    const silhouette = new Path2D(
      "M5 169 Q38 72 186 14 C247 -9 263 59 228 115 Q214 140 166 157 " +
        "C230 170 219 236 173 250 Q157 257 145 308 L116 271 Q60 278 5 198Z",
    );
    const wash = ctx.createRadialGradient(73, 159, 8, 73, 159, 185);
    wash.addColorStop(0, "#ffffff");
    wash.addColorStop(0.65, "#dbe9ff");
    wash.addColorStop(1, "#735789");
    ctx.fillStyle = wash;
    ctx.fill(silhouette);
    ctx.save();
    ctx.clip(silhouette);
    ctx.lineWidth = 19;
    ctx.strokeStyle = "#231735";
    ctx.stroke(silhouette);
    ctx.strokeStyle = "#392359";
    ctx.lineWidth = 4;
    for (const [x, y] of [
      [121, 12],
      [198, 11],
      [233, 58],
      [232, 106],
      [181, 155],
      [200, 201],
      [165, 248],
      [124, 297],
      [69, 273],
    ]) {
      ctx.beginPath();
      ctx.moveTo(7, 177);
      ctx.quadraticCurveTo(87, 147, x, y);
      ctx.stroke();
    }
    for (const [x, y, r] of [
      [167, 65, 21],
      [127, 217, 27],
      [194, 117, 6],
      [186, 102, 4],
      [178, 185, 7],
      [82, 229, 6],
      [106, 78, 7],
    ]) {
      for (const [size, color] of [
        [1, "#251537"],
        [0.78, "#fff9b3"],
        [0.44, "#482658"],
      ] as const) {
        ctx.beginPath();
        ctx.arc(x, y, r * size, 0, turn);
        ctx.fillStyle = color;
        ctx.fill();
      }
    }
    ctx.restore();
    ctx.strokeStyle = "#39203b";
    ctx.lineWidth = 5;
    ctx.stroke(new Path2D("M1 154 Q9 111 47 93"));
    ctx.fillStyle = "#221431";
    ctx.beginPath();
    ctx.ellipse(1, 182, 12, 56, 0, 0, turn);
    ctx.fill();
  });
  pattern.wrapS = pattern.wrapT = T.ClampToEdgeWrapping;
  return pattern;
}

function butterflies(root: T.Group) {
  const rand = rng(5089);
  const count = 38;
  const geo = new T.PlaneGeometry(1, 1.25);
  geo.translate(0.5, 0.065, 0);
  geo.rotateX(-turn / 4);
  const silk = new T.MeshBasicMaterial({
    map: wingPattern(),
    alphaTest: 0.35,
    side: T.DoubleSide,
  });
  const wings = new T.InstancedMesh(geo, silk, count * 2);
  wings.instanceMatrix.setUsage(T.DynamicDrawUsage);
  wings.boundingSphere = new T.Sphere(new T.Vector3(37, 3, -15), 29);
  root.add(wings);
  const colors = [0xff588a, 0xffbb39, 0x65faff, 0xf1a9ff, 0xd4ff79];
  const flights = Array.from({ length: count }, (_, i) => {
    const bed = beds[i % beds.length];
    const byPath = i % 4 === 1;
    const tint = new T.Color(colors[i % colors.length]).multiplyScalar(2.12);
    wings.setColorAt(i * 2, tint);
    wings.setColorAt(i * 2 + 1, tint);
    return {
      x: byPath ? 37 : bed.x,
      z: byPath ? 6 - i * 1.14 : bed.z,
      y: 1.75 + rand() * 1.14,
      size: 0.15 + rand() * 0.219,
      speed: 0.45 + rand() * 0.66,
      reach: 1.25 + rand() * 1.39,
      phase: rand() * turn,
    };
  });
  const body = new T.Object3D();
  const wing = new T.Matrix4();
  return (time: number) => {
    for (const [i, flight] of flights.entries()) {
      const { x, y, z, reach, phase, size, speed } = flight;
      const t = phase + time * speed;
      const lift = Math.sin(t * 2.7) * 0.43 + Math.cos(t * 7.1) * 0.103;
      const flap = 0.46 + 0.93 * Math.sin(t * 19);
      body.position.set(
        x + Math.cos(t) * reach,
        y + lift,
        z + Math.sin(2 * t) * reach * 0.68,
      );
      body.rotation.set(
        0.3 + 0.22 * Math.cos(t * 2.7),
        Math.atan2(Math.sin(t), -1.36 * Math.cos(2 * t)),
        0.34 * Math.sin(2 * t),
        "YXZ",
      );
      body.scale.setScalar(size);
      if (i === 0) {
        // The large, slow butterfly over the lily cup faces the main path.
        body.position.set(pool.x, 3.54 + lift * 0.64, pool.z);
        body.rotation.set(
          1.09,
          -turn / 4 + 0.53 * Math.sin(time * 0.71),
          0,
          "YXZ",
        );
        body.scale.setScalar(1.48);
      }
      const angle = i === 0 ? 0.21 + Math.sin(2.8 * time) * 0.31 : flap;
      body.updateMatrix();
      wing.makeRotationZ(angle).premultiply(body.matrix);
      wings.setMatrixAt(i * 2, wing);
      wing.makeRotationZ(Math.PI - angle).premultiply(body.matrix);
      wings.setMatrixAt(i * 2 + 1, wing);
    }
    wings.instanceMatrix.needsUpdate = true;
  };
}

export function* garden(root: T.Group, fixed: T.Group, p: Paint) {
  const flowers = new T.MeshLambertMaterial({
    map: flowerBeds.autumn,
    side: T.DoubleSide,
    alphaTest: 0.41,
  });
  parterre(fixed, p, flowers, rng(3801));
  yield;
  for (const gate of arches) {
    arch(fixed, p, gate);
  }
  seats(fixed, p);
  lilyPool(fixed, p);
  yield;
  glasshouse(fixed, p);
  const flutter = butterflies(root);
  let current: Season | undefined;
  return (time: number, season: Season) => {
    if (season !== current) {
      flowers.visible = season !== "winter";
      if (season !== "winter") {
        flowers.map = flowerBeds[season];
      }
      current = season;
    }
    flutter(time);
  };
}
