import type * as T from "three";
import {
  ball,
  bar,
  block,
  curve,
  cylinder,
  group,
  lit,
  panel,
  radial,
  ring,
  star,
  surface,
  turn,
} from "../rooms/workshop";
import { lancet, masonry } from "./galleries";
import { sides } from "./kingdomPlan";
import {
  armillary,
  archAxis,
  divider,
  guardLane,
  innerBaffle,
  loggiaCentre,
  loggiaPosts,
  organ,
  outerBaffle,
  readingTables,
  sharedWall,
  shellAxis,
  shelfBays,
  shoreWall,
  telescope,
  treasureCases,
  wingCrossings,
  wingFront,
  wingMosaics,
  wingRear,
  wingWalls,
} from "./wingPlan";

const jade = surface(0x087488);
const lapis = surface(0x20357d);
const pearl = surface(0xffefd7);
const mint = surface(0x84e7df);
const plum = surface(0x662478);
const coral = surface(0xdd4e72);
const blue = lit(0x8bfafc, 1.65);
const blush = lit(0xffa0cd, 1.72);
const honey = lit(0xffbf6c, 2.45);
const glow = radial(0xffbc8b, 0.53);
const shadow = radial(0x081250, 0.71, true);

function foundation(
  root: T.Group,
  gold: T.Material,
  floor: number,
  side: number,
) {
  const centre = (side * (shoreWall + sharedWall)) / 2;
  const span = shoreWall - sharedWall;
  const length = wingFront - wingRear;
  const base = group(root, centre, 0, (wingFront + wingRear) / 2);
  block(base, lapis, 0, -8.7, 0, span, 3.92, length + 0.46);
  block(base, mint, 0, floor - 0.083, 0, span, 0.18, length + 0.46);
  for (const y of [-7.36, -6.97]) {
    block(base, gold, 0, y, 0, span + 0.16, 0.09, length + 0.56);
  }
  block(base, lapis, 0, -0.935, 0, span + 0.77, 0.26, length + 0.84);
  block(base, gold, 0, -0.916, 0, span + 0.91, 0.08, length + 0.97);
  block(base, jade, 0, -0.732, 0, span + 0.41, 0.17, length + 0.42);

  // The railing takes the place of one wall, including its collision
  // footprint. The other walls use the same cornice as the main building.
  const walls = wingWalls.filter(
    (wall) =>
      wall.x * side > 0 &&
      (wall.z !== loggiaCentre || Math.abs(wall.x) !== shoreWall),
  );
  masonry(root, gold, floor, walls);
}

function loggia(root: T.Group, gold: T.Material, side: number) {
  const x = side * shoreWall;
  const length = wingCrossings[0] - wingCrossings[1];
  block(root, lapis, x, 0.2, loggiaCentre, 0.56, 0.4, length);
  block(root, gold, x, 0.42, loggiaCentre, 0.6, 0.066, length);
  block(root, jade, x, 1.08, loggiaCentre, 0.45, 0.18, length);
  block(root, gold, x, 1.19, loggiaCentre, 0.52, 0.07, length);

  for (const [i, z] of loggiaPosts.entries()) {
    const post = group(root, x, 0, z);
    cylinder(post, pearl, 0, 2.52, 0, 0.19, 0.31, 4.81, 10);
    for (const y of [0.26, 1.19, 3.98, 4.23]) {
      cylinder(post, gold, 0, y, 0, 0.34, 0.34, 0.1, 10);
    }
    cylinder(post, jade, 0, 4.52, 0, 0.48, 0.27, 0.55, 10);
    ball(post, blue, -0.27 * side, 3.65, 0, 0.14, 0.24, 0.14);
    if (i === 0) {
      continue;
    }
    const width = loggiaPosts[i - 1] - z;
    for (let k = 1; k < 7; k++) {
      const dz = (width * k) / 7;
      cylinder(post, mint, 0, 0.72, dz, 0.06, 0.125, 0.66, 8);
      ball(post, pearl, 0, 0.83, dz, 0.12, 0.16, 0.12);
    }
  }

  const runner = group(root);
  runner.scale.x = side;
  const lamp = side < 0 ? blue : blush;
  block(runner, lapis, shellAxis, 0.019, loggiaCentre, 2.3, 0.023, length);
  for (const direction of sides) {
    block(
      runner,
      gold,
      shellAxis + direction,
      0.033,
      loggiaCentre,
      0.06,
      0.022,
      length,
    );
  }
  for (let i = -3; i <= 3; i++) {
    const z = loggiaCentre + i * 1.54;
    ring(runner, gold, shellAxis, 0.039, z, 0.41, 0.044, true, 16);
    star(runner, lamp, shellAxis, 0.051, z, 0.39, 4).rotation.x = -Math.PI / 2;
  }
  // Curving brass footsteps trace the turns through the guarded arcade.
  const lane = [
    [archAxis, wingCrossings[0]],
    [15.48, -5.27],
    [15.48, outerBaffle],
    [15.16, guardLane + 0.61],
    [12.77, guardLane - 0.66],
    [12.55, innerBaffle],
    [12.78, -13.58],
    [archAxis, wingCrossings[1]],
  ];
  curve(
    runner,
    gold,
    lane.map(([x, z]) => [x, 0.015, z]),
    0.049,
    44,
  );
  for (const [x, z] of lane) {
    ring(runner, jade, x, 0.023, z, 0.42, 0.055, true, 16);
    ball(runner, lamp, x, 0.051, z, 0.18, 0.034, 0.18);
  }
  for (const [x, z] of [
    [13.91, outerBaffle],
    [14.13, innerBaffle],
  ]) {
    cylinder(runner, jade, x, 2.83, z, 0.23, 0.24, 5.6);
    for (const y of [0.35, 1.63, 3.52, 5.19]) {
      ring(runner, gold, x, y, z, 0.28, 0.045, true, 16);
      ball(runner, lamp, x, y, z, 0.26, 0.24, 0.26);
    }
  }
}

function windows(
  root: T.Group,
  glass: T.Material,
  gold: T.Material,
  side: number,
) {
  for (const face of sides) {
    const angle = face > 0 ? 0 : Math.PI;
    for (const z of [wingFront, wingRear]) {
      for (const x of [10.47, 13.07]) {
        lancet(root, glass, gold, side * x, z, angle, 1.85);
      }
    }
    const lateral = (face * side * Math.PI) / 2;
    for (const z of [-5.37, -8.22, -11.05, -13.58]) {
      lancet(root, glass, gold, side * divider, z, lateral, 1.45);
    }
    for (const z of [-19.69, -16.93, -2.05, 0.91, 3.9]) {
      const shelfBehind = side < 0 && face < 0 && z > wingCrossings[0];
      if (!shelfBehind) {
        lancet(root, glass, gold, side * shoreWall, z, lateral);
      }
    }
    lancet(root, glass, gold, side * sharedWall, -20.3, lateral);
  }
  for (const z of [outerBaffle, innerBaffle]) {
    const x = side * (z === outerBaffle ? 12.57 : 15.44);
    lancet(root, glass, gold, x, z, 0, 1.66);
    lancet(root, glass, gold, x, z, Math.PI, 1.66);
  }
}

// The pendants descend in a spiral like strands of pearls.
function chandelier(
  root: T.Group,
  gold: T.Material,
  x: number,
  z: number,
  light: T.Material,
) {
  const crown = group(root, x, 4.54, z);
  bar(crown, gold, [0, 0, 0], [0, 1.16, 0], 0.035);
  ring(crown, gold, 0, 0, 0, 1.01, 0.046, true, 24);
  cylinder(crown, jade, 0, 0.3, 0, 0.1, 0.36, 0.62, 10);
  ball(crown, light, 0, -0.19, 0, 0.31, 0.51, 0.31);
  for (let i = 0; i < 10; i++) {
    const branch = group(crown);
    branch.rotation.y = (turn * i) / 10;
    const drop = 0.25 + 0.053 * i;
    if (i % 2 === 0) {
      curve(
        branch,
        gold,
        [
          [0, 0.36, 0],
          [0, 0.31, 0.69],
          [0, 0, 1.01],
        ],
        0.035,
        5,
      );
    }
    cylinder(branch, gold, 0, -drop / 2, 1.01, 0.016, 0.016, drop, 5);
    ball(branch, i % 2 ? honey : light, 0, -drop, 1.01, 0.085, 0.175, 0.085);
  }
  for (const angle of [0, Math.PI / 2]) {
    panel(crown, glow, 0, -0.24, 0, 2.9, 2.9).rotation.y = angle;
  }
}

function compass(
  root: T.Group,
  gold: T.Material,
  x: number,
  z: number,
  colour: T.Material,
  radius: number,
) {
  const rose = group(root, x, 0.02, z);
  rose.scale.set(radius, 0.25, radius);
  cylinder(rose, lapis, 0, 0, 0, 1, 1, 0.04, 40);
  ring(rose, gold, 0, 0.025, 0, 1, 0.024, true, 40);
  ring(rose, mint, 0, 0.025, 0, 0.78, 0.016, true, 40);
  star(rose, colour, 0, 0.05, 0, 0.94).rotation.x = -Math.PI / 2;
  star(rose, gold, 0, 0.16, 0, 0.53).rotation.x = -Math.PI / 2;
  for (let i = 0; i < 12; i++) {
    const tile = group(rose);
    tile.rotation.y = (turn * (i + 0.5)) / 12;
    block(
      tile,
      i % 3 ? gold : pearl,
      0,
      0.086,
      0.888,
      0.059,
      0.026,
      0.059,
    ).rotation.y = Math.PI / 4;
  }
}

function pedestal(root: T.Group, gold: T.Material, radius: number) {
  const shade = panel(root, shadow, 0, 0.033, 0, radius * 3.6, radius * 3.6);
  shade.rotation.x = -Math.PI / 2;
  cylinder(root, lapis, 0, 0.16, 0, radius * 0.9, radius, 0.3);
  cylinder(root, jade, 0, 0.46, 0, radius * 0.48, radius * 0.68, 0.43);
  cylinder(root, gold, 0, 0.765, 0, radius, radius * 0.5, 0.22);
  cylinder(root, pearl, 0, 0.91, 0, radius, radius, 0.09);
}

function library(root: T.Group, gold: T.Material) {
  const covers = [coral, lapis, jade, plum, mint];
  for (const [bay, z] of shelfBays.entries()) {
    const shelf = group(root, -16.31, 0, z);
    shelf.rotation.y = Math.PI / 2;
    block(shelf, lapis, 0, 2.1, 0, 2.1, 4.2, 0.36);
    for (const side of sides) {
      block(shelf, jade, side * 1.013, 2.12, 0.22, 0.13, 4.24, 0.63);
      block(shelf, gold, side * 1.013, 2.12, 0.56, 0.075, 4.24, 0.056);
    }
    for (let row = 0; row < 5; row++) {
      const base = 0.281 + row * 0.755;
      block(shelf, jade, 0, base, 0.26, 1.97, 0.09, 0.74);
      block(shelf, gold, 0, base, 0.637, 1.98, 0.044, 0.029);
      for (let book = 0; book < 8; book++) {
        const seed = book * 13 + row * 3 + bay;
        const height = 0.46 + (seed % 7) * 0.03;
        const spine = group(shelf, book * 0.222 - 0.8, base + 0.044, 0.35);
        if (book === 7) {
          spine.rotation.z = -0.14;
        }
        block(
          spine,
          covers[seed % covers.length],
          0,
          height / 2,
          0.027,
          0.202,
          height,
          0.35,
        );
        block(spine, gold, 0, height * 0.81, 0.209, 0.178, 0.036, 0.018);
      }
    }
    block(shelf, jade, 0, 4.13, 0.23, 2.12, 0.24, 0.86);
    star(shelf, gold, 0, 4.26, 0.68, 0.34);
  }
  for (const table of readingTables) {
    const desk = group(root, table.x, 0, table.z);
    pedestal(desk, gold, table.radius);
    desk.rotation.y = table.z > 0 ? Math.PI * 0.78 : -0.75;
    const book = group(desk, 0, 1.16, 0);
    book.rotation.x = 0.36;
    for (const sign of sides) {
      const leaf = group(book, 0, 0, 0);
      leaf.rotation.z = sign * 0.16;
      block(leaf, coral, sign * 0.326, -0.076, 0, 0.65, 0.085, 0.88);
      block(leaf, pearl, sign * 0.308, 0, 0, 0.591, 0.097, 0.81);
      for (let line = 0; line < 6; line++) {
        block(
          leaf,
          jade,
          sign * 0.3,
          0.055,
          -0.26 + line * 0.092,
          line % 3 === 0 ? 0.29 : 0.425,
          0.011,
          0.022,
        );
      }
    }
    ball(desk, honey, 0, 1.98, 0, 0.157);
    ring(desk, gold, 0, 1.98, 0, 0.25, 0.021, false, 16);
  }
}

function treasury(root: T.Group, gold: T.Material) {
  for (const item of treasureCases) {
    const casework = group(root, item.x, 0, item.z);
    pedestal(casework, gold, item.radius);
    const chest = group(casework, 0, 0.958, 0);
    chest.rotation.y = item.z > 0 ? Math.PI * 0.86 : -0.9;
    block(chest, plum, 0, 0.307, 0, 1.52, 0.605, 0.94);
    const lid = group(chest, 0, 0.61, -0.44);
    lid.rotation.x = -1.24;
    block(lid, lapis, 0, 0.085, 0.444, 1.53, 0.16, 0.94);
    for (const sign of sides) {
      block(lid, gold, sign * 0.56, 0.085, 0.452, 0.105, 0.22, 0.99);
      block(chest, gold, sign * 0.56, 0.314, 0, 0.12, 0.639, 0.98);
    }
    for (const y of [0.09, 0.54]) {
      block(chest, gold, 0, y, 0, 1.58, 0.091, 1);
    }
    star(chest, gold, 0, 0.3, 0.554, 0.268);
    for (let i = 0; i < 15; i++) {
      const x = ((i % 5) - 2) * 0.272;
      const z = (Math.floor(i / 5) - 1) * 0.244;
      ball(
        chest,
        [blush, pearl, blue, gold][i % 4],
        x,
        0.79 - x * x * 0.471 - z * z,
        z,
        0.153,
      );
    }
    const crown = group(chest, 0, 1.36, 0);
    crown.rotation.x = 0.31;
    cylinder(crown, gold, 0, 0, 0, 0.383, 0.325, 0.135, 12);
    for (let i = 0; i < 7; i++) {
      const crest = group(crown);
      crest.rotation.y = (turn * i) / 7;
      cylinder(crest, gold, 0, 0.174, 0.34, 0.023, 0.163, 0.28, 5);
      ball(crest, i % 2 ? blue : blush, 0, 0.303, 0.34, 0.056);
    }
  }
}

function observatory(root: T.Group, gold: T.Material) {
  const globe = group(root, armillary.x, 0, armillary.z);
  pedestal(globe, gold, 1.39);
  cylinder(globe, gold, 0, 1.27, 0, 0.136, 0.28, 0.69, 10);
  const globeAxis = group(globe, 0, 2.38, 0);
  globeAxis.rotation.z = 0.37;
  bar(globeAxis, gold, [0, -1.47, 0], [0, 1.43, 0], 0.037);
  ball(globeAxis, honey, 0, 0, 0, 0.43);
  ring(globeAxis, gold, 0, 0, 0, 1.26, 0.049);
  for (let i = 0; i < 4; i++) {
    const orbit = group(globeAxis);
    orbit.rotation.y = 1.97 * i;
    orbit.rotation.x = 1.14 + i * 0.29;
    const radius = 0.68 + i * 0.178;
    ring(orbit, gold, 0, 0, 0, radius, 0.027, false, 28);
    ball(orbit, [mint, blush, jade, blue][i], radius, 0, 0, 0.135 + i * 0.023);
  }
  const stand = group(root, telescope.x, 0, telescope.z);
  for (let i = 0; i < 3; i++) {
    const foot = group(stand);
    foot.rotation.y = (turn * i) / 3;
    bar(foot, gold, [0, 0, 0.76], [0, 1.55, 0], 0.064);
  }
  const spyglass = group(stand, 0, 1.49, 0);
  spyglass.rotation.set(0, -0.75, 1.03, "YXZ");
  cylinder(spyglass, jade, 0, 0, 0, 0.31, 0.093, 2.16);
  for (const y of [-1.04, -0.32, 0.47, 1.058]) {
    const radius = 0.23 + 0.1 * y;
    cylinder(spyglass, gold, 0, y, 0, radius, radius, 0.119);
  }
  cylinder(spyglass, blue, 0, 1.12, 0, 0.28, 0.28, 0.022);
}

function ballroom(root: T.Group, gold: T.Material) {
  const pipes = group(root, organ.x, 0, organ.z);
  pipes.rotation.y = 0.77;
  block(pipes, lapis, 0, 0.52, 0, 2.22, 1.03, 1.11);
  for (let i = -5; i <= 5; i++) {
    const height = 3.14 - 0.32 * Math.abs(i);
    const x = i * 0.186;
    cylinder(
      pipes,
      gold,
      x,
      1.03 + height / 2,
      -0.35,
      0.083,
      0.083,
      height,
      10,
    );
    cylinder(pipes, jade, x, 1.03 + height, -0.35, 0.115, 0.091, 0.154, 10);
    ball(pipes, i % 2 ? blue : blush, x, 1.15 + height, -0.35, 0.081);
  }
  block(pipes, plum, 0, 0.92, 0.51, 2.45, 0.15, 0.57);
  for (let key = 0; key < 18; key++) {
    const x = (key - 8.5) * 0.117;
    block(pipes, pearl, x, 1.03, 0.5, 0.103, 0.063, 0.469);
    if (key % 7 !== 2 && key % 7 !== 6 && key < 17) {
      block(pipes, lapis, x + 0.058, 1.09, 0.38, 0.052, 0.076, 0.228);
    }
  }
  // Twin scalloped curtains frame the stained glass behind the dance floor.
  for (const side of sides) {
    const curtain = group(root, 12.42 + side * 2.35, 0, -23.25);
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * 0.246;
      const cord = side * 0.52 + x * 0.29;
      curve(
        curtain,
        i % 2 ? coral : plum,
        [
          [x, 0.16, 0],
          [cord, 2.02, 0.12],
          [x * 1.62, 5.51, 0],
        ],
        0.185,
        9,
      );
    }
    ball(curtain, gold, side * 0.52, 2.03, 0.12, 0.38, 0.16, 0.234);
    curve(
      curtain,
      gold,
      [
        [side, 5.52, 0.27],
        [0, 4.33, 0.45],
        [-side * 2.35, 5.52, 0.45],
      ],
      0.048,
      9,
    );
    star(curtain, blush, 0, 4.17, 0.46, 0.232);
  }
}

export function palaceWings(
  root: T.Group,
  gold: T.Material,
  floor: number,
  glass: T.Material,
  side: number,
) {
  const west = side < 0;
  root.name = west ? "Западное крыло" : "Восточное крыло";
  foundation(root, gold, floor, side);
  windows(root, glass, gold, side);
  const rooms = group(root, 0, floor, 0);
  loggia(rooms, gold, side);

  const stones = { books: jade, gems: plum, whale: jade, waltz: coral };
  const lights = { books: blue, gems: blush, whale: honey, waltz: blush };
  for (const { x, z, id, radius } of wingMosaics) {
    if (x * side > 0) {
      chandelier(rooms, gold, x, z, lights[id]);
      compass(rooms, gold, x, z, stones[id], radius);
    }
  }
  if (west) {
    library(rooms, gold);
    observatory(rooms, gold);
  } else {
    treasury(rooms, gold);
    ballroom(rooms, gold);
  }
}
