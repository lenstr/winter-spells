import * as T from "three";
import {
  ball,
  bar,
  block,
  curve,
  group,
  lit,
  painting,
  panel,
  radial,
  ring,
  star,
  surface,
  turn,
  type Point,
} from "../rooms/workshop";
import {
  backZ,
  galleryX,
  gateZ,
  innerGateZ,
  mosaicX,
  mosaicZ,
  palaceHalfWidth,
  palaceWalls,
  sides,
  type Wall,
} from "./kingdomPlan";

const pearl = surface(0xffefd7);
const celadon = surface(0x9be3de);
const indigo = surface(0x233d83);
const jade = surface(0x087488);
const light = lit(0xb7ffff, 1.8);
const pink = lit(0xff91b7, 1.55);
const aura = radial(0x76fff6, 0.39);

// An illuminated moon jelly in a leaded lancet. The same small piece of
// glass is set into both faces of the wall, each with a projecting sill.
function moonGlass() {
  const map = painting(
    256,
    512,
    (ctx) => {
      ctx.beginPath();
      ctx.moveTo(12, 496);
      ctx.lineTo(12, 164);
      ctx.bezierCurveTo(12, 99, 78, 70, 128, 12);
      ctx.bezierCurveTo(178, 70, 244, 99, 244, 164);
      ctx.lineTo(244, 496);
      ctx.closePath();
      const water = ctx.createLinearGradient(0, 0, 0, 500);
      water.addColorStop(0, "#ffb778");
      water.addColorStop(0.21, "#7646ae");
      water.addColorStop(0.52, "#127ba6");
      water.addColorStop(0.93, "#252566");
      ctx.fillStyle = water;
      ctx.fill();
      ctx.strokeStyle = "#182759";
      ctx.lineWidth = 19;
      ctx.stroke();
      ctx.strokeStyle = "#ffe597";
      ctx.lineWidth = 7;
      ctx.stroke();
      ctx.clip();
      for (const sign of sides) {
        ctx.save();
        ctx.translate(128, 0);
        ctx.scale(sign, 1);
        for (let y = 16; y < 570; y += 84) {
          ctx.beginPath();
          ctx.moveTo(-124, y);
          ctx.quadraticCurveTo(5, y + 100, 124, y + 148);
          ctx.strokeStyle = "#9effff62";
          ctx.lineWidth = 3;
          ctx.stroke();
        }
        for (let i = 0; i < 5; i++) {
          const x = 102 - i * 18;
          ctx.beginPath();
          ctx.moveTo(x, 497);
          ctx.quadraticCurveTo(x + 13, 427, x * 1.84, 392 - 23 * i);
          ctx.quadraticCurveTo(x + 37, 469, x + 23, 497);
          ctx.fillStyle = i % 2 ? "#26a9ba" : "#13558f";
          ctx.fill();
          ctx.strokeStyle = "#89ffd9";
          ctx.stroke();
        }
        ctx.restore();
      }

      for (let i = -3; i <= 3; i++) {
        const x = 128 + i * 19;
        ctx.beginPath();
        ctx.moveTo(x, 232);
        ctx.bezierCurveTo(
          x - 58,
          316,
          x + 75,
          314,
          x + i * 4,
          436 - Math.abs(i) * 34,
        );
        ctx.strokeStyle = i % 2 ? "#ffbea2" : "#acfffe";
        ctx.lineWidth = i % 2 ? 6 : 3;
        ctx.stroke();
      }
      const bell = ctx.createRadialGradient(99, 182, 0, 142, 209, 98);
      bell.addColorStop(0, "#fffaca");
      bell.addColorStop(0.48, "#ff96b9");
      bell.addColorStop(1, "#aa378d");
      ctx.beginPath();
      ctx.moveTo(47, 237);
      ctx.bezierCurveTo(47, 117, 209, 117, 209, 237);
      for (let i = 0; i < 6; i++) {
        const x = 209 - i * 27;
        ctx.quadraticCurveTo(x - 13, 260, x - 27, 237);
      }
      ctx.fillStyle = bell;
      ctx.fill();
      ctx.strokeStyle = "#fff2bc";
      ctx.lineWidth = 5;
      ctx.stroke();
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(128, 148);
        ctx.quadraticCurveTo(128 + i * 51, 170, 128 + i * 54, 237);
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      for (const [x, y, radius] of [
        [128, 94, 24],
        [64, 129, 9],
        [196, 123, 13],
        [50, 306, 13],
        [62, 341, 7],
        [201, 269, 6],
        [213, 302, 11],
      ]) {
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, turn);
        ctx.stroke();
        ctx.fillStyle = "#b5fffdb0";
        ctx.fill();
      }
    },
    "pearl-palace-jelly",
  );
  return new T.MeshBasicMaterial({ map, alphaTest: 0.45 });
}

export function lancet(
  parent: T.Group,
  glass: T.Material,
  gold: T.Material,
  x: number,
  z: number,
  angle: number,
  width = 1.8,
) {
  const frame = group(parent, x, -3.72, z);
  frame.rotation.y = angle;
  panel(frame, glass, 0, 0, 0.255, width, 3.92);
  block(frame, indigo, 0, -1.88, 0.29, width + 0.15, 0.19, 0.21);
  block(frame, gold, 0, -1.768, 0.3, width + 0.28, 0.05, 0.26);
  for (const side of sides) {
    const jamb = side * width * 0.49;
    bar(frame, jade, [jamb, -1.74, 0.26], [jamb, 0.76, 0.26], 0.073);
    curve(
      frame,
      gold,
      [
        [jamb, 0.73, 0.28],
        [jamb * 0.88, 1.19, 0.28],
        [jamb * 0.32, 1.69, 0.28],
        [0, 2, 0.28],
      ],
      0.044,
      7,
    );
  }
  ball(frame, light, 0, 1.98, 0.32, 0.074, 0.14, 0.07);
  panel(frame, aura, 0, 0.32, 0.325, width + 0.5, 3.3);
}

export function shellMedallion(
  root: T.Group,
  gold: T.Material,
  x: number,
  z: number,
  angle: number,
) {
  const plaque = group(root, x, -3.69, z);
  plaque.rotation.y = angle;
  block(plaque, indigo, 0, 0, 0.241, 1.63, 3.98, 0.046);
  for (const sign of sides) {
    block(plaque, gold, sign * 0.815, 0, 0.277, 0.07, 4, 0.064);
    curve(
      plaque,
      gold,
      [
        [-0.8, sign * 1.83, 0.28],
        [-0.71, sign * 1.27, 0.28],
        [0, sign * 0.91, 0.28],
        [0.71, sign * 1.27, 0.28],
        [0.8, sign * 1.83, 0.28],
      ],
      0.032,
      12,
    );
    star(plaque, light, 0, sign * 1.49, 0.28, 0.23);
  }
  for (let i = -4; i <= 4; i++) {
    const leaf = group(plaque, 0, -0.45, 0.324);
    leaf.rotation.z = i * 0.265;
    const length = 1.18 - 0.026 * i * i;
    ball(
      leaf,
      i % 2 ? celadon : pearl,
      0,
      length / 2,
      0,
      0.145,
      length / 2,
      0.07,
    );
  }
  ring(plaque, gold, 0, -0.43, 0.39, 0.254, 0.04, false, 16);
  ball(plaque, pink, 0, -0.43, 0.392, 0.22, 0.22, 0.132);
  panel(plaque, aura, 0, -0.31, 0.41, 1.55, 1.55);
}

export function masonry(
  root: T.Group,
  gold: T.Material,
  floor: number,
  walls: Wall[],
) {
  const height = -1 - floor;
  for (const { x, z, width, depth } of walls) {
    const wall = group(root, x, 0, z);
    if (depth > width) {
      wall.rotation.y = Math.PI / 2;
    }
    const length = Math.max(width, depth);
    const thickness = Math.min(width, depth);
    block(wall, celadon, 0, floor + height / 2, 0, length, height, thickness);
    block(wall, indigo, 0, floor + 0.39, 0, length, 0.78, thickness + 0.18);
    block(wall, jade, 0, -1.265, 0, length, 0.52, thickness + 0.19);
    for (const y of [floor + 0.17, floor + 0.78, -1.53]) {
      block(wall, gold, 0, y, 0, length, 0.07, thickness + 0.24);
    }
    block(wall, light, 0, -1.375, 0, length, 0.034, thickness + 0.21);
  }
}

function shell(root: T.Group, gold: T.Material, floor: number) {
  masonry(root, gold, floor, palaceWalls);
  const span = palaceHalfWidth * 2;
  const roof = group(root, 0, -1, (gateZ + backZ) / 2);
  const length = gateZ - backZ;
  block(roof, indigo, 0, 0.02, 0, span + 1.1, 0.18, length + 1.1);
  block(roof, gold, 0, 0.035, 0, span + 1.25, 0.069, length + 1.25);
  for (const side of sides) {
    block(
      roof,
      jade,
      side * palaceHalfWidth,
      0.14,
      0,
      0.55,
      0.21,
      length + 0.55,
    );
    block(
      roof,
      gold,
      side * palaceHalfWidth,
      0.24,
      0,
      0.56,
      0.055,
      length + 0.58,
    );
  }
}

function vault(root: T.Group, gold: T.Material) {
  for (const z of [-3.71, -1.34, 3.8, 6.96]) {
    const rib = group(root, 0, 0, z);
    for (const side of sides) {
      const end = side * galleryX;
      const pier = group(rib, end, -4.77, 0);
      block(pier, jade, 0, 0, 0, 0.53, 3.61, 0.54);
      block(pier, pearl, 0, 0, 0, 0.57, 3.35, 0.41);
      for (const height of [-1.63, 1.52, 1.8]) {
        block(pier, gold, 0, height, 0, 0.68, 0.11, 0.64);
      }
      ball(pier, light, -0.3 * side, 1.2, 0, 0.09, 0.19, 0.09);
      const sweep: Point[] = [
        [end, -2.96, 0],
        [end * 0.84, -2.01, 0],
        [end * 0.46, -1.48, 0],
        [0, -1.18, 0],
      ];
      curve(rib, jade, sweep, 0.137, 12);
      curve(
        rib,
        gold,
        sweep.map(([x, y, z]): Point => [x, y - 0.115, z]),
        0.044,
        12,
      );
    }
    ball(rib, gold, 0, -1.24, 0, 0.25, 0.23, 0.25);
    ball(rib, light, 0, -1.5, 0, 0.138, 0.23, 0.138);
  }
}

// A wall-mounted harp and coral garden mark the west and east galleries.
// Both sit within the collision margin, leaving the full aisle clear.
function harp(root: T.Group, gold: T.Material) {
  curve(
    root,
    gold,
    [
      [-1.28, 1.55, 0],
      [-1.27, -0.5, 0],
      [-0.84, -1.26, 0],
      [0.2, -1.44, 0],
      [0.96, 0.28, 0],
      [1.35, 1.7, 0],
    ],
    0.125,
  );
  curve(
    root,
    gold,
    [
      [-1.28, 1.45, 0],
      [-0.5, 0.92, 0],
      [0.4, 0.98, 0],
      [1.35, 1.7, 0],
    ],
    0.097,
  );
  for (let i = 0; i < 11; i++) {
    const x = -1.06 + i * 0.196;
    const top = 0.89 + x * x * 0.45;
    const bottom = x < -0.8 ? -1.1 : Math.max(-1.39, x * 2.4 - 1.9);
    bar(root, light, [x, bottom, 0], [x, top, 0], 0.017);
    ball(root, pink, x, top, 0.084, 0.058);
  }
  star(root, light, -1.29, 1.52, 0.09, 0.22);
}

function coralGarden(root: T.Group, gold: T.Material) {
  const coral = surface(0xff706d);
  for (let i = -2; i <= 2; i++) {
    const branch = group(root, i * 0.35, -1.6, 0);
    branch.rotation.z = -i * 0.16;
    branch.scale.setScalar(1 - Math.abs(i) * 0.134);
    curve(
      branch,
      coral,
      [
        [0, 0, 0],
        [0.11, 1.02, 0],
        [-0.07, 2.1, 0],
        [0, 2.93, 0],
      ],
      0.083,
      11,
    );
    for (let j = 0; j < 4; j++) {
      const h = 0.57 + j * 0.48;
      const x = j % 2 ? 0.29 : -0.34;
      curve(
        branch,
        coral,
        [
          [0, h, 0],
          [x, h + 0.26, 0.03],
          [x, h + 0.63, 0.07],
        ],
        0.056,
        6,
      );
      ball(branch, j % 2 ? light : pink, x, h + 0.66, 0.07, 0.102);
    }
    ball(branch, gold, 0, 2.89, 0, 0.156);
    ball(branch, pink, 0, 3.04, 0, 0.143);
  }
}

function wing(root: T.Group, gold: T.Material, side: number, floor: number) {
  const x = side * mosaicX;
  const niche = group(root, x, -3.85, innerGateZ + 0.31);
  block(niche, indigo, 0, 0, -0.05, 3.52, 3.92, 0.08);
  for (const sign of sides) {
    block(niche, gold, sign * 1.76, 0, 0, 0.08, 4.03, 0.12);
    block(niche, gold, 0, sign * 1.96, 0, 3.55, 0.08, 0.12);
  }
  panel(niche, aura, 0, 0, 0, 3.61, 4.4);
  const exhibit = group(niche, 0, 0, 0.117);
  if (side < 0) {
    harp(exhibit, gold);
  } else {
    coralGarden(exhibit, gold);
  }
  const mosaic = group(root, x, floor + 0.033, mosaicZ);
  mosaic.rotation.x = -Math.PI / 2;
  mosaic.scale.z = 0.23;
  ring(mosaic, gold, 0, 0, 0, 1.75, 0.046);
  ring(mosaic, jade, 0, 0, 0, 1.58, 0.072);
  star(mosaic, jade, 0, 0, 0, 1.47);
  star(mosaic, gold, 0, 0, 0.074, 0.9);
}

export function galleries(root: T.Group, gold: T.Material, floor: number) {
  shell(root, gold, floor);
  vault(root, gold);
  const glass = moonGlass();
  for (const side of sides) {
    wing(root, gold, side, floor);
    for (const face of sides) {
      const angle = (face * Math.PI) / 2;
      for (const z of [-8.04, -2.55, 6.45]) {
        lancet(root, glass, gold, side * palaceHalfWidth, z, angle);
      }
      for (const z of [-14.23, -5.61]) {
        shellMedallion(root, gold, side * palaceHalfWidth, z, angle);
      }
      for (const z of [-2.84, 5.79]) {
        lancet(root, glass, gold, side * galleryX, z, angle, 1.54);
      }
      const front = face > 0 ? 0 : Math.PI;
      lancet(root, glass, gold, side * 6.77, gateZ, front, 1.57);
      lancet(root, glass, gold, side * 2.36, backZ, front, 1.66);
    }
    lancet(root, glass, gold, side * 5.9, innerGateZ, Math.PI);
  }
  for (const angle of [0, Math.PI]) {
    lancet(root, glass, gold, 0, backZ, angle, 2.37);
  }
  return glass;
}
