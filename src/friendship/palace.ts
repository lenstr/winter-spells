import * as T from "three";
import {
  throne,
  backZ,
  frontLanding,
  frontSteps,
  frontTread,
  galleryX,
  gateZ,
  hallZ,
  innerGateZ,
  palaceHalfWidth,
  sides,
  pillars,
  stepRadius,
  towerSites,
  type Obstacle,
} from "./kingdomPlan";
import { galleries } from "./galleries";
import { palaceWings } from "./palaceWings";
import {
  archRadius,
  archAxis,
  cornerTowers,
  loggiaPosts,
  shoreWall,
  shellAxis,
  wingAxis,
  wingCrossings,
} from "./wingPlan";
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

const floor = -6.68;

const pearl = surface(0xffefd7);
const mint = surface(0x84e7df);
const lapis = surface(0x20357d);
const violet = surface(0x823697);
const coral = surface(0xf88783);
const turquoise = surface(0x11a3ae);
const gold = surface(0xffbd59, 0.32, 0.29);
gold.emissive.setHex(0x8e4109);
gold.emissiveIntensity = 0.46;
const amber = lit(0xffb665, 2.8);
const blue = lit(0x65fff8, 2);
const rose = lit(0xff98c3, 1.65);

const roofs = [turquoise, violet, lapis];
const towers = towerSites.map((site, index) => ({
  ...site,
  peak: [4.57, 3.18, 4.12][index % roofs.length],
  roof: roofs[index % roofs.length],
}));

function castShadows(root: T.Group) {
  const shade = radial(0x05134d, 0.84, true);
  function cast(x: number, z: number, r: number, y = floor + 0.067) {
    const patch = panel(root, shade, x, y, z, r, r);
    patch.rotation.x = -Math.PI / 2;
  }
  for (const pier of pillars) {
    cast(pier.x, pier.z, 3.8);
  }
  for (const tower of towers) {
    cast(tower.x, tower.z, 10, -10.46);
  }
  cast(throne.x, throne.z, 10);
  cast(0, 10.77, 12, -10.47);
}

function beacon(base: T.Group, x: number, y: number, z: number) {
  const post = group(base, x, y, z);
  lathe(
    post,
    turquoise,
    [
      [0.32, -0.23],
      [0.32, 0.12],
      [0.18, 0.23],
      [0.14, 0.58],
      [0.35, 0.76],
      [0.12, 0.82],
    ],
    12,
  );
  for (const [radius, height] of [
    [0.32, 0.096],
    [0.336, 0.779],
  ]) {
    ring(post, gold, 0, height, 0, radius, 0.046, true, 12);
  }
  ball(post, amber, 0, 1.016, 0, 0.265);
  for (let i = 0; i < 5; i++) {
    const petal = group(post);
    petal.rotation.y = (turn * i) / 5;
    ball(petal, gold, 0, 0.895, 0.234, 0.119, 0.218, 0.049).rotation.x = 0.56;
  }
}

function plinth(root: T.Group) {
  const width = palaceHalfWidth * 2;
  const depth = gateZ - backZ + 0.46;
  const centre = (gateZ + backZ) / 2;
  block(root, lapis, 0, -8.7, centre, width, 3.92, depth);
  block(root, mint, 0, floor - 0.083, centre, width, 0.18, depth);
  for (const y of [-7.36, -6.97]) {
    block(root, gold, 0, y, centre, width, 0.09, depth + 0.1);
  }
  // Keep the plinth flush with the walls. Only the landing and the fan
  // of steps project out into the street where a visitor can walk.
  const landingDepth = frontLanding - gateZ;
  const landingCentre = (frontLanding + gateZ) / 2;
  block(
    root,
    pearl,
    0,
    -8.67,
    landingCentre,
    2 * stepRadius(0),
    3.92,
    landingDepth,
  );
  block(
    root,
    mint,
    0,
    floor - 0.09,
    landingCentre,
    2 * stepRadius(0),
    0.18,
    landingDepth,
  );
  for (let i = 0; i < frontSteps; i++) {
    const z = frontLanding + i * frontTread;
    const y = floor + 0.005 - i * 0.39;
    const width = 2 * stepRadius(i);
    const depth = y + 10.67;
    block(
      root,
      pearl,
      0,
      y - depth / 2,
      z - frontTread / 2,
      width,
      depth,
      frontTread,
    );
    const edging = width / 2 - 1.8;
    block(root, lapis, 0, y - 0.186, z - 0.184, 3.6, 0.4, 0.445);
    for (const side of sides) {
      block(
        root,
        gold,
        side * (1.8 + edging / 2),
        y - 0.07,
        z + 0.02,
        edging,
        0.062,
        0.06,
      );
      if (i % 3 === 0) {
        beacon(root, side * (width / 2 - 0.48), y, z - 0.12);
      }
      block(root, gold, side * 1.61, y - 0.173, z - 0.18, 0.09, 0.397, 0.445);
    }
  }
  const carpetStart = hallZ + 4.5;
  const carpetCentre = (9.825 + carpetStart) / 2;
  const carpetLength = 9.825 - carpetStart;
  block(root, lapis, 0, floor, carpetCentre, 3.6, 0.024, carpetLength);
  for (const side of sides) {
    bar(
      root,
      gold,
      [side * (stepRadius(0) - 0.48), floor + 0.29, frontLanding - 0.12],
      [
        side * (stepRadius(frontSteps - 1) - 0.48),
        floor + 0.29 - (frontSteps - 1) * 0.39,
        frontLanding + (frontSteps - 1) * frontTread - 0.12,
      ],
      0.084,
    );
    block(
      root,
      gold,
      side * 1.61,
      floor + 0.017,
      carpetCentre,
      0.09,
      0.025,
      carpetLength,
    );
  }
  for (let i = 0; i < 15; i++) {
    const tile = group(root, 0, floor + 0.028, -4.87 + i);
    tile.rotation.y = Math.PI / 4;
    block(tile, turquoise, 0, 0, 0, 0.64, 0.016, 0.64);
    block(tile, i % 2 ? gold : blue, 0, 0.012, 0, 0.29, 0.018, 0.29);
  }
}

function dome(
  root: T.Group,
  tile: T.Material,
  radius: number,
  height: number,
  ribs: number,
) {
  const profile = [
    [1, 0],
    [0.98, 0.08],
    [0.83, 0.19],
    [0.63, 0.29],
    [0.43, 0.42],
    [0.247, 0.57],
    [0.081, 0.81],
    [0.013, 1],
  ];
  lathe(
    root,
    tile,
    profile.map(([r, y]) => [r * radius, y * height]),
    3 * ribs,
  );
  ring(root, gold, 0, 0, 0, radius, 0.066, true, 3 * ribs);
  for (let i = 0; i < ribs; i++) {
    const rib = group(root);
    rib.rotation.y = (turn * i) / ribs;
    const seam = profile.map(([r, y]): Point => [
      0,
      y * height,
      r * radius + 0.017,
    ]);
    curve(rib, gold, seam, 0.039, 10);
    if (i % 2 === 0) {
      ball(rib, blue, 0, height * 0.082, radius * 0.992, 0.081);
    }
  }
  ball(root, gold, 0, height - 0.325, 0, 0.13);
  ball(root, amber, 0, height - 0.14, 0, 0.096, 0.14, 0.096);
}

function lightwell() {
  const arch = new T.Shape();
  arch.moveTo(-0.219, -0.63);
  arch.lineTo(-0.219, 0.25);
  arch.bezierCurveTo(-0.219, 0.49, -0.09, 0.51, 0, 0.7);
  arch.bezierCurveTo(0.09, 0.51, 0.219, 0.49, 0.219, 0.25);
  arch.lineTo(0.219, -0.63);
  arch.closePath();
  return new T.ShapeGeometry(arch, 5);
}

// Tall lanterns step up from the wing roofs to the central crown. An
// illuminated drum keeps the silhouette readable through the blue haze.
function lanternRoof(
  root: T.Group,
  glass: T.ShapeGeometry,
  x: number,
  z: number,
  radius: number,
  peak: number,
  tile: T.Material,
) {
  const lantern = group(root, x, -0.96, z);
  const drum = radius * 0.81;
  const sides = 16;
  cylinder(lantern, pearl, 0, 0.98, 0, drum, drum, 2.03, sides);
  for (const y of [0.19, 1.91]) {
    cylinder(lantern, lapis, 0, y, 0, drum + 0.17, drum + 0.17, 0.19, sides);
    ring(lantern, gold, 0, y, 0, drum + 0.19, 0.06, true, sides);
  }
  for (let i = 0; i < sides; i++) {
    const bay = group(lantern);
    bay.rotation.y = (turn * (i + 0.5)) / sides;
    const window = group(
      bay,
      0,
      1.05,
      drum * Math.cos(Math.PI / sides) + 0.012,
    );
    mesh(window, glass, lapis, 0, 0, 0).scale.set(1.46, 1.06, 1);
    mesh(window, glass, gold, 0, 0, 0.01).scale.set(1.23, 0.97, 1);
    mesh(window, glass, i % 2 ? blue : amber, 0, 0, 0.02).scale.y = 0.87;
    block(window, gold, 0, -0.07, 0.033, 0.047, 1.02, 0.044);
  }
  const canopy = group(lantern, 0, 2);
  dome(canopy, tile, radius, peak - 1.38, 12);
  star(lantern, gold, 0, peak + 0.8, 0, 0.47);
  ball(lantern, amber, 0, peak + 0.8, 0, 0.17);
}

function buildTurret(
  root: T.Group,
  tower: (typeof towers)[number],
  glass: T.ShapeGeometry,
) {
  const { x, z, peak, roof, radius } = tower;
  const turret = group(root, x, 0, z);
  const ledge = peak - 3.42;
  const r = radius;
  lathe(
    turret,
    pearl,
    [
      [1.32 * r, -10.6],
      [1.21 * r, -6.37],
      [r, -5.95],
      [r, ledge - 0.4],
      [1.2 * r, ledge - 0.135],
      [1.2 * r, ledge],
    ],
    24,
  );
  cylinder(turret, lapis, 0, -6.03, 0, r * 1.071, r * 1.18, 0.23, 24);
  ring(turret, gold, 0, -5.9, 0, r * 1.063, 0.056, true, 24);
  const cap = group(turret, 0, ledge);
  dome(cap, roof, 1.24 * r, 3.42, 8);
  cylinder(cap, roof, 0, -0.232, 0, 1.26 * r, 1.14 * r, 0.231, 24);
  ring(cap, gold, 0, -0.342, 0, r * 1.14, 0.04, true, 24);
  const rows = ledge > -0.15 ? [-1.44, -3.49, -5.54] : [-1.44, -3.49];
  for (let i = 0; i < 8; i++) {
    const flute = group(turret);
    flute.rotation.y = (turn * (i + 0.5)) / 8;
    bar(flute, mint, [0, -5.95, r], [0, ledge - 0.42, r], 0.096);
    ball(flute, gold, 0, ledge - 0.5, r + 0.05, 0.123, 0.151, 0.108);
    ball(flute, blue, 0, ledge - 0.51, r + 0.151, 0.057);
  }
  for (const y of rows) {
    for (let i = 0; i < 8; i++) {
      const wall = group(cap);
      wall.rotation.y = (turn * i) / 8;
      const window = group(wall, 0, y, r + 0.015);
      mesh(window, glass, lapis, 0, 0, 0).scale.set(1.43, 1.17, 1);
      mesh(window, glass, gold, 0, 0, 0.014).scale.set(1.22, 1.08, 1);
      mesh(window, glass, i % 3 === 1 ? blue : amber, 0, 0, 0.032);
      block(window, gold, 0, -0.13, 0.038, 0.042, 0.98, 0.044);
      block(window, gold, 0, 0.13, 0.046, 0.48, 0.051, 0.04);
      block(window, gold, 0, -0.726, 0.012, 0.72, 0.082, 0.177);
    }
  }
  const foot = ledge + rows[rows.length - 1] - 0.958;
  cylinder(turret, roof, 0, foot, 0, r * 1.046, r * 1.046, 0.21, 24);
  ring(turret, gold, 0, foot + 0.118, 0, r * 1.044, 0.036, true, 24);
}

// Slender sea-lanterns grow in pairs above the broad onion domes.
// The front row sits on the cornice and doesn't narrow the street below.
function tideSpire(
  root: T.Group,
  glass: T.ShapeGeometry,
  x: number,
  z: number,
  height: number,
  radius: number,
  roof: T.Material,
) {
  const tower = group(root, x, -0.79, z);
  const ledge = height - 2.92;
  const neck = radius * 0.71;
  lathe(
    tower,
    pearl,
    [
      [1.12 * radius, 0],
      [1.12 * radius, 0.43],
      [neck, 0.81],
      [neck, ledge - 1.91],
      [radius, ledge - 1.64],
      [radius, ledge - 0.18],
      [1.17 * radius, ledge],
    ],
    16,
  );
  const cap = group(tower, 0, ledge);
  for (const y of [-1.59, -0.07]) {
    cylinder(cap, roof, 0, y, 0, radius * 1.16, radius * 1.13, 0.14);
    ring(cap, gold, 0, y + 0.07, 0, radius * 1.16, 0.034, true, 16);
  }
  for (let i = 0; i < 8; i++) {
    const bay = group(cap);
    bay.rotation.y = (i * turn) / 8;
    mesh(bay, glass, lapis, 0, -0.82, radius).scale.set(0.94, 0.99, 1);
    mesh(bay, glass, i % 2 ? blue : amber, 0, -0.82, radius + 0.014).scale.set(
      0.68,
      0.79,
      1,
    );
    bar(bay, gold, [0, 0.16 - ledge, neck], [0, -1.74, neck], 0.032);
    ball(bay, amber, 0, -1.84, neck + 0.041, 0.07);
  }
  dome(cap, roof, radius * 1.2, 2.77, 8);
  ring(cap, gold, 0, 2.87, 0, 0.23, 0.04);
  star(cap, amber, 0, 2.88, 0, 0.18, 4);
}

// An arch and both rows of beading follow the same spring line. The narrow
// ends disappear into the piers, keeping the galleries open to swimmers.
function arcade(
  root: T.Group,
  a: Pick<Obstacle, "x" | "z">,
  b: Pick<Obstacle, "x" | "z">,
  kind: "hall" | "gate" | "aisle" = "hall",
) {
  const gate = kind === "gate";
  const centre = group(root, (a.x + b.x) / 2, 0, (a.z + b.z) / 2);
  centre.rotation.y = Math.atan2(a.z - b.z, b.x - a.x);
  const reach = 0.5 * Math.hypot(a.x - b.x, a.z - b.z);
  const thickness = gate ? 0.79 : 0.497;
  const outer = kind === "aisle";
  const eaves = gate ? -1.41 : outer ? -1 : -1.34;
  const ridge = gate ? 0.04 : eaves;
  const top = gate ? -0.75 : ridge - 0.5;
  // Leave clearance for a pointed hat even just beside a column.
  const spring = gate ? -3.7 : outer ? -2.5 : -2.75;
  const profile = new T.Shape();
  const path: Point[] = [];
  for (let i = -16; i <= 16; i++) {
    const t = i / 16;
    const x = t * reach;
    const y = top - (top - spring) * (0.32 * Math.abs(t) + 0.68 * t ** 4);
    if (i === -16) {
      profile.moveTo(x, y);
    } else {
      profile.lineTo(x, y);
    }
    path.push([x, y, thickness / 2]);
  }
  profile.lineTo(reach, eaves);
  profile.lineTo(0, ridge);
  profile.lineTo(-reach, eaves);
  profile.closePath();
  const solid = new T.ExtrudeGeometry(profile, {
    depth: thickness,
    bevelEnabled: false,
  });
  mesh(centre, solid, mint, 0, 0, -thickness / 2);
  for (const sign of sides) {
    const face = group(centre);
    if (sign < 0) {
      face.rotation.y = Math.PI;
    }
    curve(face, gold, path, gate ? 0.122 : 0.073, 16);
    if (gate || outer) {
      const line = path.map(([x, y, z]): Point => [x, y + 0.148, z + 0.005]);
      curve(face, lapis, line, 0.053, 16);
    }
    for (const side of sides) {
      bar(
        face,
        gold,
        [0, ridge, thickness / 2],
        [reach * side, eaves, thickness / 2],
        0.07,
      );
    }
    for (const index of [4, 8, 24, 28]) {
      const [x, y, z] = path[index];
      ball(
        face,
        gate ? amber : blue,
        x,
        y + 0.331,
        z + 0.025,
        gate ? 0.117 : 0.073,
      );
    }
  }
}

function rotunda(root: T.Group) {
  const hall = group(root, 0, 0, hallZ);
  const canopy = group(hall, 0, -0.937);
  cylinder(canopy, turquoise, 0, -0.175, 0, 5.745, 5.51, 0.35, 36);
  ring(canopy, gold, 0, -0.35, 0, 5.51, 0.078, true);
  ring(canopy, gold, 0, -0.36, 0, 4.52, 0.048, true);
  ring(canopy, blue, 0, -0.359, 0, 4.317, 0.03, true);
  for (let i = 0; i < 12; i++) {
    const rib = group(canopy);
    rib.rotation.y = (turn * i) / 12;
    curve(
      rib,
      gold,
      [
        [0, -0.36, 0],
        [0.68, -0.36, 2.24],
        [0, -0.36, 4.52],
      ],
      0.035,
      9,
    );
    ball(rib, amber, 0, -0.4, 3.32, 0.091);
  }
  for (const [i, pier] of pillars.entries()) {
    const support = group(root, pier.x, 0, pier.z);
    lathe(
      support,
      pearl,
      [
        [0.62, floor],
        [0.54, -6.12],
        [0.32, -5.7],
        [0.285, -3.69],
        [0.397, -3.42],
        [0.397, -1.62],
        [0.46, -1.28],
      ],
      16,
    );
    for (const [radius, y] of [
      [0.593, -6.31],
      [0.388, -5.69],
      [0.355, -3.76],
      [0.467, -3.45],
    ]) {
      cylinder(support, gold, 0, y, 0, radius, radius, 0.102);
    }
    for (let n = 0; n < 6; n++) {
      const trim = group(support);
      trim.rotation.y = (turn * n) / 6;
      bar(trim, turquoise, [0, -5.68, 0.313], [0, -3.71, 0.29], 0.037);
      ball(trim, blue, 0, -3.593, 0.342, 0.076);
    }
    arcade(root, pier, pillars[(i + 1) % pillars.length]);
  }
  cylinder(hall, lapis, 0, floor + 0.018, 0, 4.61, 4.61, 0.026, 48);
  for (const r of [3.84, 4.11, 4.56]) {
    ring(hall, gold, 0, floor + 0.028, 0, r, 0.048, true);
  }
  for (let i = 0; i < 24; i++) {
    const petal = group(hall, 0, floor + 0.035, 0);
    petal.rotation.y = (turn * i) / 24;
    ball(petal, i % 2 ? turquoise : mint, 0, 0, 2.84, 0.271, 0.024, 0.942);
    block(petal, i % 2 ? blue : gold, 0, 0, 4.32, 0.2, 0.021, 0.2).rotation.y =
      Math.PI / 4;
  }
}

// Fan out a scallop from its hinge. The raised ribs arc towards the viewer
// at the edges, forming the two arms of the royal seat.
function scallop(parent: T.Group) {
  for (let i = -5; i <= 5; i++) {
    const tilt = i * 0.198;
    const petal = group(parent, 0, 0, 0.33 * tilt ** 2);
    petal.rotation.z = tilt;
    const length = 3.96 - 0.8 * tilt ** 2;
    const colour = i % 2 ? coral : violet;
    ball(petal, colour, 0, length * 0.51, 0, 0.513, length * 0.51, 0.202);
    ball(petal, rose, 0, length * 0.746, 0.184, 0.217, length * 0.185, 0.062);
    ball(petal, pearl, 0, length * 0.49, 0.21, 0.082);
    curve(
      petal,
      gold,
      [
        [0, 0, 0.112],
        [0, length * 0.56, 0.242],
        [0, length * 0.86, 0.255],
        [0, length, 0.17],
      ],
      0.049,
      7,
    );
    ball(petal, pearl, 0, length, 0.102, 0.156);
    ball(petal, amber, 0, length, 0.246, 0.079);
  }
}

function royalSeat(root: T.Group) {
  const seat = group(root, throne.x, -5.95, throne.z);
  lathe(
    seat,
    pearl,
    [
      [2.32, -0.71],
      [2.32, -0.49],
      [2.093, -0.49],
      [2.093, -0.271],
      [1.84, -0.271],
      [1.84, 0],
      [0, 0],
    ],
    36,
  );
  for (const [r, y] of [
    [2.32, -0.513],
    [2.09, -0.296],
    [1.84, -0.02],
  ]) {
    ring(seat, gold, 0, y, 0, r, 0.048, true, 36);
  }
  const fan = group(seat, 0, 0.11, -1.245);
  scallop(fan);
  ball(seat, violet, 0, 0.07, -0.18, 1.359, 0.176, 1.062);
  for (const side of sides) {
    const arm = group(seat, side * 1.155, 0, -0.063);
    lathe(
      arm,
      gold,
      [
        [0.229, 0],
        [0.14, 0.28],
        [0.12, 0.693],
        [0.253, 0.84],
      ],
      12,
    );
    ball(arm, blue, 0, 0.86, 0, 0.196);
    curve(
      arm,
      gold,
      [
        [0, 0.757, 0],
        [0, 0.82, -0.413],
        [side * 0.44, 1.2, -1.04],
      ],
      0.079,
      8,
    );
  }
  const crown = group(fan, 0, 3.665, 0.076);
  crown.scale.y = 0.76;
  ring(crown, gold, 0, 0.63, 0, 0.488, 0.055, false, 24);
  ball(crown, blue, 0, 0.63, 0, 0.235, 0.371, 0.222);
  for (const side of sides) {
    curve(
      crown,
      gold,
      [
        [0, 0.27, 0],
        [side * 0.651, 0.293, 0],
        [side * 1.024, 0.704, 0],
      ],
      0.055,
      9,
    );
    ball(crown, amber, side * 1.024, 0.704, 0, 0.106);
  }
}

function nacre() {
  const stone = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.5,
    metalness: 0.13,
  });
  // Project pearly veins continuously across the joined masonry. Keep the
  // relief in palace-local space so it stays put as the swimmer turns.
  stone.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec3 shell;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n shell = position;",
      );
    shader.fragmentShader =
      "varying vec3 shell;\n" +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
        vec2 p = shell.xz * 3.2 + vec2(2.3,1.7) * shell.y;
        float wave = sin(p.x + sin(p.y)) + sin(p.y + 0.87 * cos(p.x));
        float vein = 0.18 / (0.18 + 5. * wave * wave);
        float edge = 1. - clamp(dot(normalize(vViewPosition),normal),0.,1.);
        float shade = 0.52 + 0.46 * smoothstep(-8.7, -3.4, shell.y);
        vec3 pearl = vec3(.34,.95,1.) * vein * .29 + vec3(1.,.51,.91)*edge*edge*.46;
        outgoingLight = shade * (outgoingLight + diffuseColor.rgb * (.125 + pearl));
        #include <opaque_fragment>
      `,
      );
  };
  return stone;
}

function seasideWing(side: number, glass: T.ShapeGeometry, panel: T.Material) {
  const wing = new T.Group();
  palaceWings(wing, gold, floor, panel, side);
  for (const tower of cornerTowers) {
    buildTurret(wing, { ...tower, x: side * tower.x, roof: violet }, glass);
  }
  tideSpire(wing, glass, side * 10.48, 6.81, 5.43, 0.65, lapis);
  for (const z of wingCrossings) {
    tideSpire(wing, glass, side * 16.1, z, 6.47, 0.72, turquoise);
  }
  for (const [front, back] of [
    [-0.75, 2.85],
    [-13.1, -9.2],
  ]) {
    const x = side * palaceHalfWidth;
    arcade(wing, { x, z: front }, { x, z: back }, "aisle");
  }
  for (const z of wingCrossings) {
    arcade(
      wing,
      { x: side * (archAxis - archRadius), z },
      { x: side * (archAxis + archRadius), z },
      "aisle",
    );
    arcade(
      wing,
      { x: side * (shellAxis - 1.52), z },
      { x: side * (shellAxis + 1.52), z },
      "aisle",
    );
  }
  const x = side * shoreWall;
  for (const [i, z] of loggiaPosts.slice(1).entries()) {
    arcade(wing, { x, z }, { x, z: loggiaPosts[i] }, "aisle");
  }
  lanternRoof(wing, glass, side * wingAxis, 1.6, 3.92, 3.37, violet);
  lanternRoof(wing, glass, side * wingAxis, -19.3, 3.87, 4.35, turquoise);
  return wing;
}

export function pearlPalace() {
  const root = new T.Group();
  root.name = "Жемчужный дворец";
  plinth(root);
  rotunda(root);
  const glass = lightwell();
  lanternRoof(root, glass, 0, hallZ, 5.77, 5.56, lapis);
  for (const tower of towers) {
    buildTurret(root, tower, glass);
  }
  arcade(root, towers[0], towers[3], "gate");
  const stainedGlass = galleries(root, gold, floor);
  lanternRoof(root, glass, 0, (gateZ + innerGateZ) / 2, 4.5, 5.39, turquoise);
  for (const side of sides) {
    const x = side * galleryX;
    tideSpire(root, glass, side * 7.26, 7.23, 7.03, 0.83, violet);
    tideSpire(root, glass, side * 5.77, -4.62, 7.28, 0.81, turquoise);
    arcade(root, { x, z: -1.35 }, { x, z: 3.8 }, "aisle");
    arcade(
      root,
      { x: 3.8 * side, z: backZ },
      { x: 7.1 * side, z: backZ },
      "aisle",
    );
  }
  const crest = group(root, 0, -0.86, gateZ + 0.51);
  crest.scale.setScalar(0.372);
  scallop(crest);
  ball(crest, blue, 0, 0.932, 0.49, 0.728);
  royalSeat(root);
  castShadows(root);
  const stone = nacre();
  const radiance = new T.MeshBasicMaterial({ vertexColors: true });
  function finish(mat: T.MeshStandardMaterial) {
    if (mat === gold || mat.transparent || mat.map) {
      return { material: mat };
    }
    const material = mat instanceof T.MeshBasicMaterial ? radiance : stone;
    return { material, tint: mat.color };
  }
  // The wings can fall outside the view independently when exploring
  // a room. Keep each in its own set of batches for frustum culling.
  bake(root, undefined, finish);
  for (const side of sides) {
    const wing = seasideWing(side, glass, stainedGlass);
    bake(wing, undefined, finish);
    root.add(wing);
  }
  return root;
}
