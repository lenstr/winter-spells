import * as T from "three";
import { block as rounded, lightSprite, starMap } from "./art";
import type { House } from "./houses";
import { doorTrim } from "./lounges/arches";
import { lantern, candle } from "./rooms/decor";
import { palette, type Palette } from "./rooms/materials";
import {
  bake,
  ball,
  bar,
  block,
  curve,
  group,
  mesh,
  painting,
  panel,
  ring,
  rng,
  star,
  surface,
  turn,
  type Point,
} from "./rooms/workshop";

const theme = {
  wing: { lining: 0xffb949, fabric: 0xbd3036, rays: 12, glass: "#ef854b" },
  grove: { lining: 0xa2dc83, fabric: 0x16705b, rays: 10, glass: "#3bb197" },
  star: { lining: 0xf1a5ff, fabric: 0x73429a, rays: 8, glass: "#9d81ff" },
  tide: { lining: 0x6ee6ff, fabric: 0x1c548d, rays: 16, glass: "#49b7ec" },
};

// The four wings share the same wood, stone and metal textures.
let finishes: Palette | undefined;
export function fabrics(house: House) {
  const p = (finishes ??= palette());
  p.stone.map!.repeat.set(3.2, 2.4);
  const design = theme[house.id];
  const velvet = surface(design.fabric, 0.06, 0.91);
  velvet.userData.fabric = true;
  const lining = surface(design.lining);
  const motif = new Path2D(house.sign);
  const medallion = painting(768, 768, (ctx) => {
    ctx.translate(384, 384);
    const pile = ctx.createRadialGradient(0, 0, 20, 0, 0, 390);
    pile.addColorStop(0, house.velvet);
    pile.addColorStop(0.84, "#181531");
    pile.addColorStop(1, house.velvet);
    ctx.fillStyle = pile;
    ctx.fillRect(-384, -384, 768, 768);
    ctx.strokeStyle = "#f1bc60";
    for (const radius of [129, 137, 284, 292, 350, 362, 376]) {
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, turn);
      ctx.lineWidth = radius === 362 ? 8 : 3;
      ctx.stroke();
    }
    const petal = new Path2D("M0 151Q-56 211 0 270Q56 211 0 151Z");
    for (let i = 0; i < design.rays; i++) {
      ctx.rotate(turn / design.rays);
      ctx.fillStyle = house.velvet;
      ctx.fill(petal);
      ctx.stroke(petal);
      ctx.fillStyle = "#ffe4a3";
      ctx.fill(new Path2D("M0 169L7 215L0 248L-7 215Z"));
      for (let j = 0; j < 4; j++) {
        ctx.rotate(turn / (4 * design.rays));
        ctx.fill(new Path2D("M0 297L6 320L0 343L-6 320Z"));
      }
      ctx.rotate(-turn / design.rays);
    }
    ctx.save();
    ctx.scale(4.6, 4.6);
    ctx.translate(-24, -24);
    ctx.fill(motif);
    ctx.restore();
    const random = rng(43);
    for (let i = 0; i < 13500; i++) {
      ctx.fillStyle = i % 2 ? "#ffffff14" : "#1d122344";
      ctx.fillRect(random() * 768 - 384, random() * 768 - 384, 1.3, 3);
    }
  });
  const carpet = new T.MeshStandardMaterial({
    map: medallion,
    roughness: 0.87,
    emissiveMap: medallion,
    emissive: 0x493326,
  });
  carpet.userData.fabric = true;

  const glass = painting(384, 576, (ctx) => {
    const lead = new Path2D("M9 568V210Q9 89 192 7Q375 89 375 210V568Z");
    const sky = ctx.createLinearGradient(0, 0, 0, 576);
    sky.addColorStop(0, "#15244c");
    sky.addColorStop(0.6, design.glass);
    sky.addColorStop(1, house.velvet);
    ctx.fillStyle = sky;
    ctx.fill(lead);
    ctx.strokeStyle = "#ffcc72";
    ctx.lineWidth = 12;
    ctx.stroke(lead);
    ctx.clip(lead);
    ctx.strokeStyle = "#170e32a6";
    ctx.lineWidth = 5;
    for (let i = -6; i < 7; i++) {
      ctx.beginPath();
      ctx.moveTo(0, i * 96);
      ctx.lineTo(384, i * 96 + 480);
      ctx.moveTo(384, i * 96);
      ctx.lineTo(0, i * 96 + 480);
      ctx.stroke();
    }
    ctx.translate(192, 271);
    ctx.strokeStyle = "#ffe59e";
    ctx.fillStyle = house.velvet;
    for (const radius of [147, 113]) {
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, turn);
      if (radius === 113) {
        ctx.fill();
      }
      ctx.stroke();
    }
    ctx.fillStyle = "#fff0b6";
    for (let i = 0; i < design.rays; i++) {
      ctx.rotate(turn / design.rays);
      ctx.fill(new Path2D("M0 119L6 130L0 141L-6 130Z"));
    }
    ctx.scale(4.2, 4.2);
    ctx.translate(-24, -24);
    ctx.fill(motif);
  });
  const window = new T.MeshBasicMaterial({ map: glass, alphaTest: 0.35 });
  return { ...p, velvet, lining, carpet, window };
}

export type Decor = ReturnType<typeof fabrics>;
const round = new T.CircleGeometry(1, 64);
function cushion(
  parent: T.Group,
  material: T.Material,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) {
  const result = mesh(parent, rounded, material, x, y, z);
  result.scale.set(w, h, d);
  return result;
}

export function armchair(
  room: T.Group,
  p: Decor,
  z: number,
  angle: number,
  x = -2.38,
) {
  const chair = group(room, x, 0, z);
  chair.rotation.y = angle;
  panel(chair, p.shade, 0, 0.023, 0, 2.1, 1.9).rotation.x = -Math.PI / 2;
  for (const s of [-1, 1]) {
    for (const end of [-1, 1]) {
      bar(
        chair,
        p.wood,
        [s * 0.49, 0, end * 0.454],
        [s * 0.423, 0.309, end * 0.419],
        0.071,
      );
      ball(chair, p.brass, s * 0.48, 0.071, end * 0.45, 0.082, 0.052, 0.082);
    }
    cushion(chair, p.velvet, s * 0.47, 0.69, 0, 0.216, 0.56, 0.969);
    cushion(
      chair,
      p.velvet,
      s * 0.492,
      1.2,
      -0.309,
      0.18,
      0.979,
      0.45,
    ).rotation.x = -0.16;
    bar(
      chair,
      p.velvet,
      [s * 0.47, 0.934, -0.36],
      [s * 0.47, 0.879, 0.47],
      0.127,
    );
    ball(chair, p.lining, s * 0.47, 0.879, 0.485, 0.095, 0.095, 0.044);
    ring(chair, p.gold, s * 0.47, 0.879, 0.499, 0.093, 0.012);
    star(chair, p.brass, s * 0.47, 0.879, 0.533, 0.061, 4);
  }
  cushion(chair, p.wood, 0, 0.301, 0, 1.142, 0.179, 1.066);
  cushion(chair, p.velvet, 0, 0.488, 0.081, 0.903, 0.258, 0.89);
  const back = group(chair, 0, 1.069, -0.417);
  back.rotation.x = -0.115;
  cushion(back, p.velvet, 0, 0, 0, 1.06, 1.314, 0.211);
  ball(back, p.velvet, 0, 0.531, 0, 0.51, 0.289, 0.117);
  for (const s of [-1, 1]) {
    curve(
      back,
      p.gold,
      [
        [s * 0.47, -0.44, 0.106],
        [s * 0.447, 0.561, 0.106],
        [s * 0.238, 0.714, 0.087],
        [0, 0.756, 0.07],
      ],
      0.016,
      10,
    );
  }
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 3; j++) {
      ball(
        back,
        p.brass,
        (j - 1) * 0.229 + 0.086 * (i % 2),
        i * 0.204 - 0.177,
        0.11,
        0.029,
        0.029,
        0.016,
      );
    }
  }
  const brocade = mesh(back, round, p.carpet, 0, 0.135, -0.108);
  brocade.scale.setScalar(0.299);
  brocade.rotation.y = Math.PI;
  cushion(chair, p.lining, 0, 0.767, -0.121, 0.613, 0.344, 0.239).rotation.x =
    -0.22;
  star(chair, p.brass, 0, 0.774, 0.007, 0.102);
}

export function wayfinding(
  room: T.Group,
  p: Decor,
  house: House,
  upstairs: boolean,
  side = upstairs ? 1 : -1,
) {
  doorTrim(room, p, house, upstairs);
  const panelMap = painting(768, 208, (ctx) => {
    ctx.fillStyle = house.velvet;
    ctx.fillRect(0, 0, 768, 208);
    ctx.strokeStyle = "#f8c56d";
    for (const border of [8, 20]) {
      ctx.lineWidth = border === 8 ? 8 : 3;
      ctx.strokeRect(border, border, 768 - 2 * border, 208 - 2 * border);
    }
    ctx.fillStyle = "#fff1bc";
    ctx.font = "bold 112px Alegreya, Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(upstairs ? "Мальчики" : "Девочки", 342, 108, 590);
    ctx.translate(677, 104);
    ctx.rotate(
      upstairs
        ? side > 0
          ? -Math.PI / 4
          : (-3 * Math.PI) / 4
        : side < 0
          ? 0
          : Math.PI,
    );
    ctx.fill(new Path2D("M-41 -9H11V-30L42 0L11 30V9H-41Z"));
  });
  const sign = upstairs
    ? group(room, side * 2.13, 2.55, -2)
    : group(room, side * 2.36, 1.61, -10.845);
  if (upstairs) {
    sign.rotation.y = -0.42 * side;
    bar(sign, p.wood, [0, -1.48, 0], [0, 0.27, 0], 0.057);
    ball(sign, p.gold, 0, 0.328, 0, 0.079);
  }
  cushion(sign, p.wood, 0, 0, 0, 1.85, 0.556, 0.12);
  panel(
    sign,
    new T.MeshBasicMaterial({ map: panelMap }),
    0,
    0,
    0.063,
    1.78,
    0.481,
  );
}

function railing(
  room: T.Group,
  p: Decor,
  from: Point,
  to: Point,
  count: number,
) {
  const start = new T.Vector3(...from);
  const end = new T.Vector3(...to);
  for (const height of [0.238, 0.941, 0.992]) {
    const a = start.clone();
    const b = end.clone();
    a.y += height;
    b.y += height;
    bar(
      room,
      height === 0.941 ? p.brass : p.wood,
      a.toArray(),
      b.toArray(),
      height === 0.992 ? 0.065 : 0.038,
    );
  }
  for (let i = 0; i < count; i++) {
    const { x, y, z } = start.clone().lerp(end, i / count);
    const post = i % 4 === 0;
    block(
      room,
      p.beams,
      x,
      y + 0.444,
      z,
      post ? 0.17 : 0.052,
      1.13,
      post ? 0.17 : 0.052,
    );
    if (post) {
      ball(room, p.gold, x, y + 1.105, z, 0.101);
      block(room, p.brass, x, y + 0.858, z, 0.2, 0.064, 0.2);
      block(room, p.wood, x, y + 0.156, z, 0.204, 0.29, 0.204);
    } else {
      ball(room, p.brass, x, y + 0.59, z, 0.047, 0.113, 0.047);
    }
  }
}

export function stairs(parent: T.Group, p: Decor, side = 1) {
  const room = group(parent);
  room.scale.x = side;
  block(room, p.wood, -3.16, 4.1, -10.916, 3.28, 0.235, 0.169);
  block(room, p.wood, 1.64, 4.056, -9.75, 6.32, 0.288, 2.5);
  block(room, p.brass, 1.64, 4.108, -8.495, 6.32, 0.049, 0.02);
  block(room, p.velvet, 1.63, 4.205, -9.69, 5.94, 0.01, 1.65);
  for (const z of [-8.98, -10.4]) {
    block(room, p.lining, 1.63, 4.212, z, 5.91, 0.007, 0.029);
  }
  const steps = 24;
  const depth = 6.5 / steps;
  const rise = 4.2 / steps;
  for (let i = 0; i < steps; i++) {
    // The travel surface is a smooth slope through the middle of each tread.
    const y = rise * (i + 0.5);
    const riser = Math.min(rise, y);
    const z = -2 - depth * (i + 0.5);
    block(room, p.wood, 3.45, y / 2, z, 2.7, y, depth);
    block(room, p.dark, 3.45, y - 0.032, z + depth / 2, 2.697, 0.064, 0.041);
    block(
      room,
      p.velvet,
      3.45,
      y - riser / 2 + 0.006,
      z + 0.013,
      1.823,
      riser,
      depth + 0.029,
    );
    for (const side of [-1, 1]) {
      const x = 3.45 + side * 0.82;
      block(room, p.lining, x, y + 0.009, z + 0.01, 0.042, 0.007, depth);
      block(
        room,
        p.lining,
        x,
        y - riser / 2,
        z + depth / 2 + 0.03,
        0.042,
        riser,
        0.008,
      );
    }
    bar(
      room,
      p.brass,
      [2.45, y + 0.019, z - depth / 2 + 0.018],
      [4.45, y + 0.019, z - depth / 2 + 0.018],
      0.023,
    );
  }
  railing(room, p, [2.13, 0, -2], [2.13, 4.2, -8.5], steps);
  railing(room, p, [2.13, 4.2, -8.5], [-1.48, 4.2, -8.5], 12);
  railing(room, p, [-1.48, 4.2, -8.5], [-1.48, 4.2, -11], 8);
  bar(room, p.wood, [4.686, 1.016, -2], [4.686, 5.216, -8.5], 0.058);
  bar(room, p.brass, [2.09, 0.027, -2], [2.09, 4.227, -8.5], 0.073);
  // Fielded panels on the tall, closed stringer below the stairs.
  for (let i = 0; i < 6; i++) {
    const height = 0.46 + 0.57 * i;
    const z = -3.43 - i * 0.89;
    block(room, p.dark, 2.09, 0.16 + height / 2, z, 0.045, height, 0.792);
    block(
      room,
      p.beams,
      2.061,
      0.16 + height / 2,
      z,
      0.044,
      height - 0.108,
      0.687,
    );
    if (i > 1) {
      star(room, p.brass, 2.032, 0.16 + height / 2, z, 0.226, 4).rotation.y =
        -Math.PI / 2;
    }
  }
}

function shell(room: T.Group, p: Decor) {
  block(room, p.dark, 0, -0.112, -5.5, 9.6, 0.2, 11);
  for (let row = 0; row < 32; row++) {
    const x = -4.65 + 0.3 * row;
    const seam = 1.6 + (row % 4) * 1.61;
    for (const [a, b] of [
      [0, seam],
      [seam, seam + 3.45],
      [seam + 3.45, 11],
    ]) {
      block(room, p.wood, x, -0.026, -(a + b) / 2, 0.297, 0.052, b - a - 0.005);
    }
  }
  block(room, p.midnight, 0, 8.29, -5.5, 9.6, 0.18, 11);
  block(room, p.stone, 0, 5.7, 0.13, 9.6, 5, 0.26);
  for (const side of [-1, 1]) {
    block(room, p.stone, 3 * side, 1.6, 0.13, 3.6, 3.2, 0.26);
    block(room, p.beams, 1.31 * side, 1.615, -0.039, 0.213, 3.23, 0.213);
    block(room, p.stone, 4.93 * side, 4.1, -5.5, 0.26, 8.2, 11);
    block(room, p.beams, 4.775 * side, 0.585, -5.5, 0.084, 1.17, 11);
    for (const y of [0.15, 1.185, 7.86]) {
      block(room, p.wood, 4.714 * side, y, -5.5, 0.169, 0.158, 11);
      block(room, p.brass, 4.62 * side, y, -5.5, 0.031, 0.045, 11);
    }
    for (const z of [-1.868, -5.25, -8.962]) {
      const bay = group(room, 4.734 * side, 5.29, z);
      bay.rotation.y = (-side * Math.PI) / 2;
      if (side === -1 && z === -5.25) {
        bay.position.x = -4.25;
      }
      panel(bay, p.window, 0, 0, 0.025, 1.966, 2.945);
      block(bay, p.wood, 0, -1.468, 0, 2.148, 0.153, 0.22);
      for (const s of [-1, 1]) {
        bar(bay, p.wood, [s * 0.991, -1.442, 0], [s * 0.991, 0.38, 0], 0.068);
        curve(
          bay,
          p.wood,
          [
            [s * 0.991, 0.38, 0],
            [s * 0.766, 1, 0],
            [0, 1.49, 0],
          ],
          0.068,
          9,
        );
      }
    }
  }
  block(room, p.wood, 0, 3.325, -0.037, 2.9, 0.24, 0.23);
  panel(room, p.window, 0, 5.308, -0.04, 2.14, 3.21).rotation.y = Math.PI;
  for (const z of [-0.29, -3.563, -7.026, -10.81]) {
    block(room, p.wood, 0, 7.958, z, 9.6, 0.341, 0.312);
    for (const s of [-1, 1]) {
      block(room, p.beams, 4.64 * s, 4, z, 0.23, 8, 0.237);
      curve(
        room,
        p.wood,
        [
          [s * 4.617, 5.44, z],
          [s * 4.36, 6.49, z],
          [s * 3.13, 7.45, z],
          [s * 1.12, 7.875, z],
        ],
        0.118,
        13,
      );
      block(room, p.brass, s * 4.636, 5.511, z, 0.34, 0.148, 0.348);
    }
  }
  for (const x of [-3.23, -1.52, 0, 1.52, 3.23]) {
    block(room, p.wood, x, 8.103, -5.5, 0.113, 0.145, 11);
  }
}

function books(room: T.Group, p: Decor, z: number) {
  const shelf = group(room, -4.79, 0, z);
  shelf.rotation.y = Math.PI / 2;
  const random = rng(Math.abs(z) * 100);
  block(shelf, p.dark, 0, 1.76, 0.07, 2.52, 3.52, 0.151);
  for (const s of [-1, 1]) {
    block(shelf, p.beams, s * 1.173, 1.743, 0.169, 0.136, 3.49, 0.365);
  }
  const colours = [p.velvet, p.green, p.midnight, p.ribbon, p.brass, p.dark];
  for (let row = 0; row < 6; row++) {
    const y = 0.156 + row * 0.657;
    block(shelf, p.wood, 0, y, 0.174, 2.539, 0.086, 0.376);
    block(shelf, p.brass, 0, y, 0.369, 2.528, 0.018, 0.018);
    if (row === 5) {
      break;
    }
    let x = -1.071;
    while (x < 0.948) {
      const w = 0.089 + random() * 0.093;
      const h = 0.36 + random() * 0.19;
      const book = colours[Math.floor(random() * colours.length)];
      const depth = 0.201 + random() * 0.029;
      block(shelf, book, x + w / 2, y + 0.044 + h / 2, depth, w, h, 0.205);
      for (const band of [0.19, 0.83]) {
        block(
          shelf,
          p.gold,
          x + w / 2,
          y + 0.044 + h * band,
          depth + 0.104,
          w,
          0.013,
          0.009,
        );
      }
      x += w + 0.013;
    }
  }
}

export function addHearth(root: T.Group, p: Decor, side: number, z: number) {
  const structure = group(root);
  fireplace(structure, p, side, z);
  bake(structure);
  return embers(root, side, z);
}

function fireplace(room: T.Group, p: Decor, side: number, z: number) {
  const chimney = group(room, side * 4.8, 0, z);
  chimney.rotation.y = (-side * Math.PI) / 2;
  block(chimney, p.stone, 0, 4.981, 0.237, 2.316, 6.42, 0.474);
  block(chimney, p.iron, 0, 0.935, 0.125, 2.441, 1.81, 0.25);
  block(chimney, p.stoneTrim, 0, 0.134, 0.51, 2.898, 0.268, 1.02);
  block(chimney, p.dark, 0, 0.26, 0.511, 2.704, 0.049, 0.923);
  for (const s of [-1, 1]) {
    block(chimney, p.stoneTrim, s * 1.133, 1, 0.407, 0.403, 1.68, 0.814);
    block(chimney, p.beams, s * 1.164, 1.042, 0.791, 0.216, 1.54, 0.173);
    for (const y of [0.39, 1.63]) {
      block(chimney, p.brass, s * 1.162, y, 0.779, 0.361, 0.125, 0.25);
    }
    curve(
      chimney,
      p.wood,
      [
        [s * 1.126, 1.101, 0.741],
        [s * 0.891, 1.464, 0.741],
        [0, 1.698, 0.741],
      ],
      0.104,
      9,
    );
    for (let i = 0; i < 3; i++) {
      candle(
        chimney,
        p,
        s * (0.59 + 0.274 * i),
        2.026,
        0.765,
        0.294 + 0.172 * (i % 2),
      );
    }
  }
  block(chimney, p.wood, 0, 1.809, 0.427, 2.75, 0.232, 0.854);
  block(chimney, p.gold, 0, 1.866, 0.441, 2.79, 0.028, 0.903);
  block(chimney, p.dark, 0, 1.968, 0.502, 2.88, 0.116, 1.004);
  star(chimney, p.gold, 0, 1.798, 0.899, 0.19);
  mesh(chimney, round, p.carpet, 0, 2.814, 0.522).scale.setScalar(0.719);
  ring(chimney, p.gold, 0, 2.814, 0.538, 0.717, 0.041);
  ring(chimney, p.brass, 0, 2.814, 0.538, 0.779, 0.027);
  for (let i = 0; i < 4; i++) {
    const height = 0.36 + i * 0.055;
    const z = 0.326 + i * 0.109;
    bar(
      chimney,
      p.wood,
      [-0.772, height, z],
      [0.772, 0.595 - 0.058 * i, z],
      0.089,
    );
  }
  for (const x of [-0.778, 0.778]) {
    bar(chimney, p.iron, [x, 0.29, 0.825], [x, 0.762, 0.825], 0.049);
    ball(chimney, p.gold, x, 0.768, 0.825, 0.064);
  }
  for (const y of [0.4, 0.57]) {
    bar(chimney, p.iron, [-0.788, y, 0.825], [0.788, y, 0.825], 0.023);
  }
  panel(chimney, p.glow, 0, 0.835, 0.855, 4.1, 3.46);
  panel(chimney, p.glow, 0, 0.027, 1.152, 4.85, 4.89).rotation.x = -Math.PI / 2;
}

function embers(root: T.Group, side: number, z: number) {
  const hearth = group(root, side * 4.163, 0.43, z);
  hearth.rotation.y = (-side * Math.PI) / 2;
  const tongue = new T.LatheGeometry(
    [
      new T.Vector2(0, 0),
      new T.Vector2(0.11, 0.096),
      new T.Vector2(0.148, 0.26),
      new T.Vector2(0.089, 0.543),
      new T.Vector2(0.042, 0.79),
      new T.Vector2(0, 1),
    ],
    8,
  );
  const position = tongue.getAttribute("position");
  const colors = [];
  for (let i = 0; i < position.count; i++) {
    const t = position.getY(i);
    position.setX(i, position.getX(i) + Math.sin(t * 7) * 0.064 * t);
    colors.push(
      4.4 - 3.1 * t,
      2.94 * (1 - t) ** 3 + 0.069,
      0.73 * (1 - t) ** 6,
    );
  }
  tongue.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  const flames = new T.InstancedMesh(
    tongue,
    new T.MeshBasicMaterial({ vertexColors: true }),
    19,
  );
  const halo = lightSprite(0xff741a, 2.71, 0.73);
  halo.position.set(0, 0.417, 0.28);
  const sparks = new T.BufferGeometry();
  const flecks = new T.Float32BufferAttribute(new Float32Array(33 * 3), 3);
  sparks.setAttribute("position", flecks);
  const points = new T.Points(
    sparks,
    new T.PointsMaterial({
      size: 0.056,
      map: starMap,
      color: 0xffc349,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  flames.boundingSphere = new T.Sphere(new T.Vector3(0, 0.56, 0), 1.41);
  sparks.boundingSphere = flames.boundingSphere;
  hearth.add(flames, points, halo);
  const transform = new T.Object3D();
  return function update(time: number) {
    for (let i = 0; i < flames.count; i++) {
      const x = 1.44 * (i / (flames.count - 1) - 0.5);
      const phase = time * 6.4 + 3.83 * i;
      const h =
        0.895 -
        0.497 * Math.abs(x) +
        0.155 * Math.sin(phase) +
        0.137 * Math.cos(phase * 1.63);
      transform.position.set(x, 0, 0.134 * Math.sin(i * 3.48));
      transform.scale.set(0.81, h, 0.736);
      transform.rotation.z = 0.108 * Math.sin(phase * 0.83);
      transform.updateMatrix();
      flames.setMatrixAt(i, transform.matrix);
    }
    flames.instanceMatrix.needsUpdate = true;
    halo.material.opacity =
      0.73 + 0.093 * Math.sin(time * 7.2) + 0.044 * Math.sin(time * 13.47);
    for (let i = 0; i < flecks.count; i++) {
      const t = (time * (0.575 + (i % 5) * 0.092) + i * 0.611) % 1;
      const x = 0.61 * Math.sin(i * 9.85) + 0.068 * Math.sin(i + t * 6);
      flecks.setXYZ(i, x, 0.153 + t * 1.242, 0.092 * Math.cos(i));
    }
    flecks.needsUpdate = true;
  };
}

export function commonRoom(house: House) {
  const root = new T.Group();
  root.name = "Гостиная · " + house.name;
  const room = group(root);
  const p = fabrics(house);
  shell(room, p);
  stairs(room, p);
  wayfinding(room, p, house, false);
  wayfinding(room, p, house, true);
  // Keep the flight court clear. The reading seats tuck into the corners.
  books(room, p, -1.89);
  books(room, p, -8.836);
  const rug = mesh(room, round, p.carpet, -0.856, 0.014, -5.27);
  rug.scale.setScalar(2.91);
  rug.rotation.x = -Math.PI / 2;
  armchair(room, p, -2.25, 2.37, -3.61);
  armchair(room, p, -8.44, 0.78, -3.61);
  for (const z of [-3.563, -7.026]) {
    for (const s of [-1, 1]) {
      const y = s === -1 ? 3.05 : z === -3.563 ? 3.71 : 5.97;
      lantern(room, p, s * 4.283, y, z, 0.716);
      bar(
        room,
        p.iron,
        [s * 4.283, y + 1.174, z],
        [s * 4.657, y + 1.174, z],
        0.039,
      );
    }
  }
  bake(room);
  const update = addHearth(root, p, -1, -5.25);
  update(0);
  return { root, update };
}
