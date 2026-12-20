import * as T from "three";
import { railway } from "../land";
import { markLantern } from "../lanterns";
import { doors, home, platformHeight as platformLevel } from "./journey";
import { candle, ivory, masonry, timber } from "../art";
import {
  bake,
  ball,
  bar,
  block,
  cylinder,
  group,
  lit,
  mesh,
  painting,
  panel,
  radial,
  rng,
  ring,
  star,
  surface,
  turn,
  type Point,
} from "../rooms/workshop";

const stairWidth = 3.7;
const entranceX = 25.5;
const stairCentre = 94;
const firstStep = 24;
const topStep = 4;
const run = firstStep - topStep;
const treadCount = 72;
const railOffset = stairWidth / 2 - 0.1;
const canopyPosts = [7.6, 11.85, 16.1, 20.35, 24.6];
const brass = surface(0xffbf60, 0.57, 0.34);
brass.emissive.set(0x431d07);
const slate = surface(0x242742, 0.35);
const enamel = surface(0x126367, 0.28);
const stone = masonry(1.3, 1.3, 0xe3c7bf);
const carpet = surface(0x991935);
carpet.emissive.set(0x280611);
const halo = radial(0xffac45, 0.32);
const pool = radial(0xffab5a, 0.38);

// A single backlit enamel sheet keeps the Cyrillic readable at night.
const words = ["Станция", home, "К поезду", "К поезду", "К выходу"] as const;
const signs = new T.MeshBasicMaterial({
  map: painting(1024, 1024, (pen) => {
    words.forEach((text, index) => {
      pen.save();
      pen.translate(512, (index + 0.5) * 200);
      const gradient = pen.createLinearGradient(0, -100, 0, 100);
      gradient.addColorStop(0, "#27565d");
      gradient.addColorStop(0.52, "#0e293e");
      gradient.addColorStop(1, "#122235");
      pen.fillStyle = gradient;
      pen.fillRect(-512, -100, 1024, 200);
      pen.strokeStyle = "#f8be68";
      pen.lineWidth = 6;
      pen.strokeRect(-503, -91, 1006, 182);
      pen.lineWidth = 2;
      pen.strokeRect(-491, -80, 982, 160);
      pen.fillStyle = "#fff0bc";
      pen.textAlign = "center";
      pen.textBaseline = "middle";
      pen.font = "bold 124px Alegreya, Georgia, serif";
      const direction = index === 3 ? -1 : index >= 2 ? 1 : 0;
      pen.fillText(text, -direction * 62, -3, direction ? 660 : 830);
      if (direction) {
        pen.scale(direction, 1);
        pen.translate(360, 0);
        pen.fill(new Path2D("M-77 -11H14V-44L77 0 14 44V11H-77Z"));
      } else {
        for (const side of [-1, 1]) {
          pen.save();
          pen.translate(side * 451, 0);
          pen.fill(new Path2D("M0 -43 6 -6 33 0 6 6 0 43 -6 6 -33 0 -6 -6Z"));
          pen.restore();
        }
      }
      pen.restore();
    });
  }),
});
function sign(
  parent: T.Group,
  id: number,
  position: Point,
  width: number,
  yaw: number,
) {
  const frame = group(parent, ...position);
  frame.rotation.y = yaw;
  const height = (width * 200) / 1024;
  block(frame, brass, 0, 0, 0, width + 0.085, height + 0.09, 0.1);
  const plate = new T.PlaneGeometry(width, height);
  const uv = plate.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setY(i, 1 - ((id + 1 - uv.getY(i)) * 200) / 1024);
  }
  mesh(frame, plate, signs, 0, 0, 0.052);
}

function light(parent: T.Group, x: number, y: number, z: number, scale = 1) {
  const lantern = group(parent, x, y, z);
  lantern.scale.setScalar(scale);
  const bulb = cylinder(lantern, candle, 0, 0, 0, 0.21, 0.153, 0.41, 6);
  cylinder(lantern, slate, 0, 0.314, 0, 0.063, 0.3, 0.185, 6);
  for (const h of [-0.236, 0.21]) {
    cylinder(lantern, brass, 0, h, 0, 0.239, 0.217, 0.066, 6);
  }
  for (let i = 0; i < 6; i++) {
    const a = (turn * i) / 6;
    const s = Math.sin(a);
    const c = Math.cos(a);
    bar(
      lantern,
      slate,
      [0.157 * s, -0.23, 0.157 * c],
      [0.215 * s, 0.23, 0.215 * c],
      0.017,
    );
  }
  ball(lantern, brass, 0, 0.435, 0, 0.064);
  const front = panel(lantern, halo, 0, 0, 0, 1.87, 1.87);
  const side = panel(lantern, halo, 0, 0, 0, 1.87, 1.87);
  side.rotation.y = Math.PI / 2;
  markLantern(bulb, front, side);
}

function slidingDoor(root: T.Group, side: number) {
  const leaf = group(root, entranceX, 0, 91.57);
  block(leaf, enamel, 0, 1.825, 0, 1.25, 3.65, 0.115);
  for (const edge of [-1, 1]) {
    block(leaf, brass, edge * 0.56, 1.825, -0.065, 0.04, 3.62, 0.035);
  }
  for (const y of [0.19, 1.49, 3.41]) {
    block(leaf, brass, 0, y, -0.074, 1.12, 0.056, 0.026);
  }
  block(leaf, slate, 0, 2.45, -0.067, 0.94, 1.67, 0.036);
  block(leaf, candle, 0, 2.45, -0.091, 0.82, 1.55, 0.014);
  for (const flip of [-1, 1]) {
    for (const half of [-1, 1]) {
      bar(
        leaf,
        enamel,
        [0, 2.45 + flip * 0.78, -0.109],
        [half * 0.41, 2.45, -0.109],
        0.037,
      );
    }
  }
  star(leaf, brass, 0, 0.83, -0.097, 0.31).rotation.y = Math.PI;
  ball(leaf, brass, -side * 0.36, 1.27, -0.127, 0.097);
  bake(leaf);
  return (opening: number) => {
    leaf.position.x = entranceX + side * (0.625 + 1.25 * opening);
  };
}

function pavilion(parent: T.Group) {
  const gate = group(parent, entranceX, 0, 91.5);
  block(gate, stone, 0, -0.1, 2.375, 5, 0.2, 4.75);
  block(gate, carpet, 0, 0.008, 1.75, 2.29, 0.016, 3.5);
  for (const side of [-1, 1]) {
    block(gate, stone, side * 1.875, 1.85, 0.024, 1.25, 3.7, 0.52);
    block(gate, ivory, side * 1.34, 1.825, -0.271, 0.18, 3.65, 0.19);
    block(gate, brass, side * 1.25, 1.825, -0.353, 0.053, 3.65, 0.057);
    block(gate, slate, side * 1.86, 2.36, -0.36, 0.37, 0.69, 0.24);
    light(gate, side * 1.86, 2.44, -0.62, 1.31);
    block(gate, brass, side * 1.077, 0.023, 1.71, 0.034, 0.012, 3.41);
    for (const y of [0.24, 3.51]) {
      block(gate, ivory, side * 1.89, y, 0.03, 1.32, 0.265, 0.79);
    }
    block(gate, stone, side * 2.236, 0.75, 4.45, 0.51, 1.54, 0.5);
    light(gate, side * 2.236, 1.78, 4.45);
  }
  block(gate, stone, 0, 4.175, 0.026, 5, 1.05, 0.69);
  block(gate, enamel, 0, 4.79, 0, 5.32, 0.21, 0.99);
  block(gate, brass, 0, 4.88, 0, 5.39, 0.068, 1.04);
  sign(gate, 0, [0, 4.17, -0.373], 4.49, Math.PI);
  block(gate, stone, 0, 0.465, 4.55, 4.59, 0.97, 0.37);
  block(gate, ivory, 0, 0.985, 4.55, 4.59, 0.112, 0.45);
  block(gate, stone, 2.275, 0.465, 2.43, 0.4, 0.97, 4.15);
  block(gate, ivory, 2.275, 0.985, 2.43, 0.48, 0.112, 4.15);
  for (const x of [-1.52, 1.52]) {
    block(gate, slate, x, 1.61, 4.57, 0.085, 1.5, 0.085);
  }
  sign(gate, 2, [0, 2.24, 4.45], 3.71, Math.PI);
  panel(gate, pool, 0, 0.013, -0.18, 5, 2.8).rotation.x = -Math.PI / 2;
}

// The brackets carry the stair stringers. Their footprints match the
// three stone supports under the open staircase.
function supports(parent: T.Group) {
  for (const x of [8, 14, 20]) {
    const h = ((firstStep - x) * platformLevel) / run - 0.44;
    block(parent, stone, x, h / 2 - 0.04, stairCentre, 0.82, h, 2.88);
    for (const y of [0.19, h - 0.28]) {
      block(parent, ivory, x, y, stairCentre, 1, 0.5, 3.2);
      block(parent, brass, x, y + 0.19, stairCentre, 1.02, 0.066, 3.22);
    }
    for (const side of [-1, 1]) {
      const z = stairCentre + side * 1.52;
      bar(parent, slate, [x, h - 2.6, z], [x - 2.46, h + 2.32, z], 0.139);
      bar(parent, slate, [x, h - 2.6, z], [x + 1.94, h - 1.82, z], 0.11);
      block(parent, enamel, x, h / 2, z, 0.39, h - 0.64, 0.13);
      star(parent, brass, x, h / 2, z + side * 0.075, 0.25);
    }
  }
}

function twist() {
  const profile = new T.CylinderGeometry(0.054, 0.054, 1, 4, 8);
  const position = profile.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i);
    const x = position.getX(i);
    const z = position.getZ(i);
    const a = turn * y * 0.69;
    const flare = 1 + 1.4 * Math.abs(y);
    position.setXYZ(
      i,
      (x * Math.cos(a) - z * Math.sin(a)) * flare,
      y,
      (x * Math.sin(a) + z * Math.cos(a)) * flare,
    );
  }
  profile.computeVertexNormals();
  return profile;
}

function staircase(parent: T.Group) {
  supports(parent);
  const width = run / treadCount;
  const rise = platformLevel / treadCount;
  const angle = -Math.atan2(platformLevel, run);
  const length = Math.hypot(run, platformLevel);
  const spindle = twist();
  const centreX = (firstStep + topStep) / 2;
  const centreY = platformLevel / 2;
  block(
    parent,
    slate,
    centreX,
    centreY - 0.42,
    stairCentre,
    length,
    0.51,
    stairWidth,
  ).rotation.z = angle;
  // Centre each tread on the continuous walking plane, so the feet
  // deviate by less than half a riser without jolting the camera.
  for (let i = 0; i < treadCount; i++) {
    const x = firstStep - (i + 0.5) * width;
    const y = (i + 0.5) * rise;
    block(
      parent,
      ivory,
      x,
      y - 0.184,
      stairCentre,
      width + 0.006,
      0.368,
      stairWidth,
    );
    block(
      parent,
      carpet,
      x + 0.008,
      y - 0.134,
      stairCentre,
      width + 0.014,
      0.285,
      2.29,
    );
    block(
      parent,
      brass,
      x + width / 2,
      y - 0.012,
      stairCentre,
      0.051,
      0.039,
      2.36,
    );
  }
  for (const side of [-1, 1]) {
    const z = stairCentre + side * railOffset;
    block(
      parent,
      enamel,
      centreX,
      centreY - 0.164,
      z,
      length,
      0.381,
      0.23,
    ).rotation.z = angle;
    for (const height of [-0.29, 0.02, 1.03]) {
      bar(
        parent,
        brass,
        [firstStep, height, z],
        [topStep, platformLevel + height, z],
        height === 1.03 ? 0.078 : 0.038,
      );
    }
    for (let i = 0; i <= 36; i++) {
      const x = firstStep - (run * i) / 36;
      const y = (platformLevel * i) / 36;
      if (i % 6 === 0) {
        block(parent, slate, x, y + 0.49, z, 0.182, 1.22, 0.182);
        for (const h of [0.18, 0.88, 1.075]) {
          block(parent, brass, x, y + h, z, 0.224, 0.074, 0.224);
        }
        light(parent, x, y + 1.36, z, 0.85);
      } else {
        mesh(parent, spindle, slate, x, y + 0.5, z);
        ball(parent, brass, x, y + 0.51, z, 0.077, 0.13, 0.077);
      }
    }
  }
}

function rail(parent: T.Group, a: number, b: number, z: number) {
  const n = Math.ceil((b - a) / 0.38);
  for (let i = 0; i <= n; i++) {
    const x = a + ((b - a) * i) / n;
    block(parent, slate, x, 0.52, z, 0.068, 1.04, 0.068);
  }
  for (const y of [0.19, 1.015]) {
    bar(parent, brass, [a, y, z], [b, y, z], 0.058);
  }
}

function landing(parent: T.Group) {
  // The return stair runs under the right-hand corner of the landing.
  block(parent, stone, 3, -0.36, 94.075, 2, 0.72, 3.85);
  block(parent, stone, 3.95, -0.36, 95.925, 3.9, 0.72, 0.15);
  block(parent, carpet, 3.035, 0.009, 94, 1.93, 0.018, 2.29);
  block(parent, carpet, 3.38, 0.007, 95.66, 1.2, 0.014, 1.68);
  rail(parent, 2.08, 4, 92.24);
  for (const x of [2.26, 3.86]) {
    block(parent, slate, x, 1.89, 92.25, 0.093, 1.92, 0.093);
  }
  sign(parent, 4, [3.07, 2.72, 92.35], 2.08, 0);
  const side = group(parent, 2.1, 0, 96);
  side.rotation.y = Math.PI / 2;
  rail(side, -6.2, 3.76, 0);
  for (const z of [-0.75, 2]) {
    block(side, slate, z, 1.44, 0, 0.11, 2.91, 0.11);
  }
  sign(side, 3, [0.625, 2.8, 0.079], 3.08, 0);
  const outer = group(parent, 25.39, 0, 96);
  outer.rotation.y = -Math.PI / 2;
  rail(outer, 0, 4.76, 0);
  rail(parent, 5.9, 25.38, 96.085);
  for (const x of [2.1, 25.39]) {
    const z = platformEdge(x) - 0.25;
    block(parent, slate, x, 1.114, z, 0.187, 2.228, 0.187);
    light(parent, x, 2.47, z, 1.12);
  }
}

// Staggered terracotta tiles use world-space UVs so the pattern stays
// straight where the outer coping narrows towards the engine.
function paving() {
  const rand = rng(991);
  const map = painting(768, 768, (pen) => {
    pen.fillStyle = "#382637";
    pen.fillRect(0, 0, 768, 768);
    const hues = ["#845653", "#975e52", "#bc7758", "#a76c56", "#b66b4d"];
    for (let row = 0; row < 12; row++) {
      for (let column = -1; column < 6; column++) {
        const x = column * 128 + (row % 2) * 64;
        const y = row * 64;
        pen.fillStyle = hues[Math.floor(rand() * hues.length)];
        pen.beginPath();
        pen.roundRect(x + 1.5, y + 1.5, 125, 61, 4);
        pen.fill();
        pen.fillStyle = "#ffdea94a";
        pen.fillRect(x + 4, y + 2, 120, 2);
        pen.fillRect(x + 2, y + 5, 2, 53);
      }
    }
    for (let i = 0; i < 14000; i++) {
      pen.fillStyle = i % 2 ? "#ffe39929" : "#3722332e";
      pen.fillRect(rand() * 768, rand() * 768, rand() * 4 + 1, 2);
    }
  });
  return new T.MeshStandardMaterial({
    map,
    bumpMap: map,
    bumpScale: 0.038,
    roughness: 0.71,
  });
}

function platformEdge(x: number) {
  return railway.centre + Math.sqrt(railway.radius ** 2 - x ** 2) - 1.48;
}

// Continuous curved coping, inset safety line and slab. Reshape the
// outer row itself; rotating rectangular strips would leave wedge gaps.
function coping(
  parent: T.Group,
  material: T.Material,
  baseY: number,
  height: number,
  near?: number,
  far = 0,
) {
  const shape = new T.BoxGeometry(1, 1, 1, 48);
  const pos = shape.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = 2 + (pos.getX(i) + 0.5) * 23.5;
    const edge = platformEdge(x);
    const z =
      pos.getZ(i) > 0 ? edge - far : near === undefined ? 96 : edge - near;
    pos.setXYZ(i, x, pos.getY(i) * height, z);
    if (shape.attributes.normal.getY(i) > 0) {
      shape.attributes.uv.setXY(i, x / 5.6, z / 5.6);
    }
  }
  shape.computeVertexNormals();
  mesh(parent, shape, material, 0, baseY, 0);
}

function deck(parent: T.Group) {
  coping(parent, stone, -0.48, 0.93);
  coping(parent, paving(), -0.034, 0.068, undefined, 0.49);
  coping(parent, ivory, -0.094, 0.188, 0.49);
  coping(parent, brass, 0.005, 0.018, 0.54, 0.445);
  coping(parent, enamel, -0.24, 0.12, 0.15, -0.01);
  for (let i = 0; i < 47; i++) {
    const x = 2.25 + i / 2;
    const end = platformEdge(x) - 0.49;
    block(
      parent,
      brass,
      x,
      0.012,
      end + 0.248,
      0.111,
      0.016,
      0.186,
    ).rotation.y = Math.asin(x / railway.radius);
  }
  for (const x of [3.8, 7.6, 11.85, 16.1, 20.35, 24.6]) {
    const edge = platformEdge(x);
    block(parent, slate, x, -0.74, (96 + edge) / 2, 0.32, 0.55, edge - 96);
    // Tie into the spandrel above the crown of the stone arch.
    bar(parent, slate, [x, -0.88, 96.2], [x, -2.71, edge - 0.29], 0.23);
    bar(parent, brass, [x, -0.88, 96.27], [x, -1.02, edge - 0.29], 0.06);
  }
}

function bench(parent: T.Group, x: number) {
  const seat = group(parent, x, 0, 96.7);
  for (const foot of [-1.12, 1.12]) {
    block(seat, slate, foot, 0.245, 0, 0.13, 0.47, 0.47);
    block(seat, slate, foot, 0.74, -0.23, 0.099, 0.78, 0.09);
    block(seat, brass, foot, 0.707, 0.021, 0.093, 0.061, 0.59);
    block(seat, slate, foot, 0.54, 0.24, 0.069, 0.289, 0.065);
  }
  for (const z of [-0.205, 0, 0.205]) {
    block(seat, timber, 0, 0.457, z, 2.78, 0.117, 0.19);
  }
  for (const y of [0.71, 0.923]) {
    block(seat, timber, 0, y, -0.165, 2.78, 0.184, 0.064);
  }
  block(seat, brass, 0, 1.049, -0.165, 2.83, 0.043, 0.079);
}

function canopy(parent: T.Group) {
  const centre = 16.1;
  for (const x of canopyPosts) {
    const support = group(parent, x, 0, 96.34);
    cylinder(support, enamel, 0, 1.82, 0, 0.117, 0.163, 3.64, 10);
    for (const y of [0.14, 0.41, 2.22, 3.32]) {
      cylinder(
        support,
        brass,
        0,
        y,
        0,
        0.189,
        0.203,
        y === 0.14 ? 0.27 : 0.081,
        10,
      );
    }
    bar(support, slate, [0, 3.46, -0.35], [0, 3.46, 2.93], 0.083);
    bar(support, enamel, [0, 2.16, 0], [0, 3.46, 2.44], 0.086);
    for (const offset of [0.71, 1.41, 1.98]) {
      const r = 0.46 - 0.18 * offset;
      ring(support, brass, 0, 3.4 - r, offset, r, 0.034, false, 20).rotation.y =
        Math.PI / 2;
    }
    bar(support, brass, [0, 3.4, 2.5], [0, 3.15, 2.5], 0.028);
    light(support, 0, 2.817, 2.5, 0.89);
    panel(support, pool, 0, 0.025, 2.29, 3.85, 3.81).rotation.x = -Math.PI / 2;
  }
  for (let i = 1; i < canopyPosts.length; i++) {
    const x = (canopyPosts[i - 1] + canopyPosts[i]) / 2;
    bench(parent, x);
    for (const direction of [-1, 1]) {
      const point = x + direction * 2.125;
      bar(parent, enamel, [point, 2.25, 96.34], [x, 3.54, 96.34], 0.068);
      ring(
        parent,
        brass,
        x + 1.48 * direction,
        3.031,
        96.34,
        0.358,
        0.031,
        false,
        24,
      );
    }
  }
  block(parent, enamel, centre, 3.51, 96.34, 18.27, 0.235, 0.32);
  for (const side of [-1, 1]) {
    const z = 97.58 + side * 0.909;
    const pitch = -side * 0.31;
    block(parent, enamel, centre, 3.91, z, 18.42, 0.14, 1.95).rotation.x =
      -pitch;
    for (let i = -16; i <= 16; i++) {
      block(
        parent,
        slate,
        centre + i * 0.563,
        4.012,
        z,
        0.049,
        0.061,
        1.953,
      ).rotation.x = -pitch;
    }
    block(parent, slate, centre, 3.5, 97.58 + side * 1.813, 18.47, 0.193, 0.2);
    block(
      parent,
      brass,
      centre,
      3.61,
      97.58 + side * 1.813,
      18.52,
      0.046,
      0.224,
    );
  }
  block(parent, brass, centre, 4.29, 97.58, 18.5, 0.113, 0.161);
  for (const x of [7.03, 25.17]) {
    for (const end of [-1, 1]) {
      bar(
        parent,
        brass,
        [x, 4.27, 97.58],
        [x, 3.63, 97.58 + end * 1.85],
        0.067,
      );
    }
    star(parent, brass, x, 4.52, 97.58, 0.284).rotation.y = Math.PI / 2;
  }
  sign(parent, 1, [14.1, 2.414, 96.16], 5.81, Math.PI);
  sign(parent, 1, [13.975, 2.414, 96.63], 3.78, 0);
  for (const x of [12.51, 15.44]) {
    block(parent, brass, x, 3.136, 96.395, 0.075, 0.769, 0.469);
  }
}

function clock(parent: T.Group) {
  const dial = group(parent, 9.725, 2.51, 96.36);
  const porcelain = lit(0xffdf8d, 1.3);
  cylinder(dial, slate, 0, 0, 0, 0.724, 0.724, 0.237, 48).rotation.x =
    Math.PI / 2;
  cylinder(dial, porcelain, 0, 0, 0, 0.659, 0.659, 0.276, 48).rotation.x =
    Math.PI / 2;
  for (const side of [-1, 1]) {
    const face = group(dial, 0, 0, 0.142 * side);
    face.rotation.y = side < 0 ? Math.PI : 0;
    ring(face, brass, 0, 0, 0, 0.665, 0.053);
    for (let i = 0; i < 12; i++) {
      const angle = (turn * i) / 12;
      const pivot = group(face);
      pivot.rotation.z = angle;
      block(
        pivot,
        slate,
        0,
        0.536,
        0.008,
        i % 3 ? 0.036 : 0.064,
        i % 3 ? 0.097 : 0.142,
        0.022,
      );
    }
    bar(face, slate, [0, 0, 0.022], [-0.258, 0.203, 0.022], 0.039);
    bar(face, slate, [0, 0, 0.024], [0.346, 0.251, 0.024], 0.029);
    ball(face, brass, 0, 0, 0.057, 0.076);
  }
  block(dial, brass, 0, 0.854, 0, 0.092, 0.336, 0.082);
}

function beacons(parent: T.Group) {
  const light = lit(0x61ffe7, 2.3);
  const glow = radial(0x61ffe7, 0.74);
  const stops = group(parent, 0, platformLevel, 0);
  for (const station of doors) {
    const a = station / railway.radius;
    const x = railway.radius * Math.sin(a);
    const marker = group(stops, x, 0.036, platformEdge(x) - 1.12);
    marker.rotation.y = a;
    ring(marker, light, 0, 0, 0, 0.645, 0.026, true, 40);
    star(marker, light, 0, 0, 0, 0.455).rotation.x = -Math.PI / 2;
    panel(marker, glow, 0, 0.024, 0, 2.63, 2.49).rotation.x = -Math.PI / 2;
  }
  bake(stops);
  return (time: number, docked: boolean) => {
    stops.visible = docked;
    if (docked) {
      glow.opacity = 0.54 + 0.28 * Math.sin(time * 3.1);
    }
  };
}

export function platform() {
  const root = new T.Group();
  root.name = home;
  const fixed = group(root);
  pavilion(fixed);
  const post = group(fixed, 2.77, 0, 51.25);
  post.rotation.y = 0.25;
  cylinder(post, timber, 0, 1.35, 0, 0.102, 0.145, 2.7, 10);
  cylinder(post, brass, 0, 1.49, 0, 0.16, 0.16, 0.094, 12);
  light(post, 0, 2.86, 0, 0.96);
  sign(post, 3, [0, 2.05, -0.13], 3.72, Math.PI);
  staircase(fixed);
  const upper = group(fixed, 0, platformLevel, 0);
  landing(upper);
  deck(upper);
  canopy(upper);
  clock(upper);
  bake(fixed);
  const left = slidingDoor(root, -1);
  const right = slidingDoor(root, 1);
  const signal = beacons(root);
  function update(time: number, opening: number, docked: boolean) {
    left(opening);
    right(opening);
    signal(time, docked);
  }
  update(0, 0, false);
  return { root, update };
}
