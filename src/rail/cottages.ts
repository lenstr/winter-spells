import * as T from "three";
import { inscription } from "../academic/gallery";
import { markLantern } from "../lanterns";
import {
  ball,
  bar,
  block,
  cylinder,
  group,
  mesh,
  painting,
  panel,
  ring,
  star,
  turn,
} from "../rooms/workshop";
import type { Paint } from "./villageCraft";
import { furnish } from "./cottageInterior";

type Visitor = { x: number; z: number };
const front = 19.72 + 0.35 * Math.cos(3);
const lane = -7.9;

function upstairs(room: T.Group, p: Paint, tea: boolean) {
  const plaster = tea ? p.walls[1] : p.walls[0];
  const roof = tea ? p.tiles[1] : p.tiles[2];
  const trim = tea ? p.pine : p.slate;
  const height = tea ? 8.7 : 8.25;
  const rise = tea ? 3.5 : 4.7;
  block(room, plaster, 0, (height + 4.5) / 2, -3, 6.58, height - 4.5, 6);
  block(room, p.wood, 0, height, -3, 6.92, 0.34, 6.52);
  const gable = new T.Shape();
  gable.moveTo(-3.29, 0);
  gable.lineTo(3.29, 0);
  gable.lineTo(0, rise);
  gable.closePath();
  for (const rear of [false, true]) {
    const face = group(room, 0, 0, rear ? -6 : 0);
    if (rear) {
      face.rotation.y = Math.PI;
    }
    mesh(face, new T.ShapeGeometry(gable), plaster, 0, height, 0);
    for (const x of [-2, 0, 2]) {
      block(face, trim, x, 6.28, 0.074, 1.56, 2.52, 0.23);
      block(face, p.light, x, 6.28, 0.23, 1.2, 2.15, 0.11);
      block(face, p.iron, x, 6.28, 0.29, 0.12, 2.25, 0.12);
      block(face, p.iron, x, 6.5, 0.29, 1.25, 0.12, 0.12);
      block(face, p.wood, x, 5.23, 0.33, 1.74, 0.35, 0.64);
      for (let i = 0; i < 6; i++) {
        ball(face, p.pine, x + (i - 2.5) * 0.24, 5.43, 0.44, 0.19);
        ball(
          face,
          i % 2 ? p.pale : p.blossoms,
          x + (i - 2.5) * 0.24,
          5.53,
          0.61,
          0.143,
        );
      }
    }
    const y = height + 1.24;
    cylinder(face, trim, 0, y, 0.09, 0.99, 0.99, 0.38, 16).rotation.x =
      Math.PI / 2;
    cylinder(face, p.light, 0, y, 0.32, 0.76, 0.76, 0.18, 16).rotation.x =
      Math.PI / 2;
    ring(face, p.brass, 0, y, 0.42, 0.8, 0.072);
    star(face, trim, 0, y, 0.46, 0.74, tea ? 6 : 8);
    for (const s of [-1, 1]) {
      block(face, p.wood, s * 3.13, height / 2, 0.055, 0.25, height, 0.23);
      bar(
        face,
        p.wood,
        [s * 2.9, height, 0.065],
        [s * 0.69, height + rise * 0.72, 0.065],
        0.14,
      );
    }
  }
  for (const s of [-1, 1]) {
    const length = Math.hypot(3.29, rise) + 0.93;
    const angle = -s * Math.atan2(rise, 3.29);
    const y = height + rise * 0.46;
    block(room, roof, s * 1.77, y, -2.89, length, 0.37, 7.77).rotation.z =
      angle;
    block(room, p.iron, s * 1.77, y, 1, length, 0.46, 0.21).rotation.z = angle;
    block(room, p.brass, s * 1.77, y, 1.11, length, 0.084, 0.118).rotation.z =
      angle;
  }
  block(room, p.stone, -2.24, height + 1.5, -4.43, 0.84, 4.42, 0.84);
  block(room, p.iron, -2.24, height + 3.72, -4.43, 1.16, 0.33, 1.18);
}

function shopfront(room: T.Group, p: Paint, tea: boolean) {
  const trim = tea ? p.pine : p.slate;
  const title = tea ? "Чайная" : "Лавка чудес";
  block(room, trim, 0, 3.89, -0.09, 6.58, 1.32, 0.18);
  block(room, p.iron, 0, 3.26, 0.08, 6.59, 0.18, 0.36);
  for (const s of [-1, 1]) {
    const x = s * 2.27;
    block(room, trim, x, 1.6, -0.09, 2.04, 3.2, 0.18);
    block(room, p.brass, s * 1.33, 1.63, 0.02, 0.16, 3.26, 0.28);
    block(room, p.iron, x, 0.41, 0.026, 1.42, 0.52, 0.109);
    block(room, p.wood, x, 0.41, 0.098, 1.28, 0.39, 0.093);
    block(room, p.iron, x, 1.95, 0.025, 1.49, 2.18, 0.108);
    block(room, p.light, x, 1.95, 0.108, 1.24, 1.92, 0.062);
    block(room, trim, x, 1.95, 0.15, 0.097, 1.99, 0.076);
    block(room, trim, x, 2.08, 0.15, 1.34, 0.097, 0.076);
    block(room, p.brass, x, 0.89, 0.11, 1.62, 0.105, 0.23);
    star(room, p.brass, x, 2.08, 0.22, 0.33, 6);
    // Through the glass, a second grille is visible from the counter.
    block(room, p.light, x, 1.89, -0.193, 1.22, 1.84, 0.055);
    block(room, p.wood, x, 1.95, -0.236, 0.11, 1.95, 0.086);
    block(room, p.wood, x, 2.08, -0.236, 1.28, 0.103, 0.086);
    cylinder(room, p.iron, s * 2.76, 3.97, 0.41, 0.24, 0.25, 0.58, 6);
    markLantern(
      cylinder(room, p.lamp, s * 2.76, 3.88, 0.41, 0.26, 0.23, 0.42, 6),
      panel(room, p.halo, s * 2.76, 3.87, 0.69, 2.21, 2.21),
    );
  }
  block(room, p.brass, 0, 3.9, 0.13, 4.85, 1.06, 0.33);
  panel(room, inscription(title), 0, 3.9, 0.318, 4.72, 0.94);
  for (let i = -6; i <= 6; i++) {
    const stripe = i % 2 ? (tea ? p.pale : p.brass) : trim;
    block(room, stripe, i * 0.499, 4.75, 0.65, 0.5, 0.122, 1.53).rotation.x =
      0.31;
    block(room, stripe, i * 0.499, 4.39, 1.39, 0.5, 0.27, 0.112);
  }
  panel(room, p.shadow, 0, 0.012, 0.37, 9.52, 6).rotation.x = -Math.PI / 2;
}

// The southern wall opens onto a pedestrian lane, unlike the party wall
// on the north. Keep its flower boxes above the cobbled path.
function laneWindows(room: T.Group, p: Paint, tea: boolean) {
  const outward = tea ? -1 : 1;
  const trim = tea ? p.pine : p.slate;
  const side = group(room, 3.29 * outward, 0, -3);
  side.rotation.y = (outward * Math.PI) / 2;
  block(side, p.stone, 0, 0.37, 0, 6, 0.83, 0.174);
  block(side, p.wood, 0, 4.52, 0.045, 6.17, 0.23, 0.23);
  for (const s of [-1, 1]) {
    block(side, p.iron, s * 2.83, 4.21, 0.04, 0.18, 8.42, 0.19);
    for (const y of [2.67, 6.46]) {
      const x = s * 1.52;
      block(side, p.iron, x, y, 0.095, 1.52, 2.13, 0.14);
      block(side, p.light, x, y, 0.173, 1.3, 1.92, 0.082);
      block(side, p.wood, x, y, 0.232, 0.092, 2, 0.075);
      block(side, p.wood, x, y + 0.31, 0.232, 1.31, 0.091, 0.075);
      block(side, trim, x, y - 1.11, 0.16, 1.69, 0.33, 0.41);
      for (let i = 0; i < 6; i++) {
        const u = x + (i - 2.5) * 0.24;
        ball(side, p.pine, u, y - 0.92, 0.25, 0.183);
        ball(
          side,
          i % 3 === 0 ? p.pale : p.blossoms,
          u,
          y - 0.851,
          0.36,
          0.128,
        );
      }
    }
  }
}

function paintedDoor(tea: boolean) {
  const texture = painting(256, 640, (pen) => {
    const varnish = pen.createLinearGradient(0, 0, 256, 640);
    varnish.addColorStop(0, tea ? "#398873" : "#624785");
    varnish.addColorStop(1, tea ? "#153532" : "#221c48");
    pen.fillStyle = varnish;
    pen.fillRect(0, 0, 256, 640);
    pen.strokeStyle = "#f1b663";
    pen.lineWidth = 7;
    pen.strokeRect(12, 12, 232, 616);
    pen.strokeRect(33, 439, 190, 157);
    pen.fillStyle = "#a65c46";
    pen.fillRect(41, 447, 174, 141);
    pen.beginPath();
    pen.roundRect(32, 54, 192, 303, [96, 96, 7, 7]);
    const amber = pen.createLinearGradient(0, 54, 0, 357);
    amber.addColorStop(0, "#ffeda1");
    amber.addColorStop(1, "#e89155");
    pen.fillStyle = amber;
    pen.fill();
    pen.stroke();
    pen.save();
    pen.clip();
    pen.strokeStyle = "#753444";
    pen.lineWidth = 5;
    for (let i = -1; i < 6; i++) {
      pen.beginPath();
      pen.moveTo(20, 88 * i);
      pen.lineTo(236, 88 * i + 180);
      pen.moveTo(236, 88 * i);
      pen.lineTo(20, 88 * i + 180);
      pen.stroke();
    }
    pen.restore();
    for (const [x, y, r] of [
      [128, 205, 49],
      [128, 518, 37],
      [128, 399, 16],
    ]) {
      pen.fillStyle = "#ffe5a0";
      pen.beginPath();
      pen.arc(x, y, r, 0, turn);
      pen.fill();
      pen.stroke();
    }
  });
  return new T.MeshStandardMaterial({
    map: texture,
    emissiveMap: texture,
    emissive: 0x854231,
    roughness: 0.71,
  });
}

function storefront(root: T.Group, fixed: T.Group, p: Paint, side: number) {
  const tea = side < 0;
  const shell = group(fixed, side * front, 0, lane);
  const moving = group(root, side * front, 0, lane);
  moving.rotation.y = shell.rotation.y = (-side * Math.PI) / 2;
  upstairs(shell, p, tea);
  shopfront(shell, p, tea);
  laneWindows(shell, p, tea);
  const animate = furnish(shell, moving, p, tea);
  const colour = paintedDoor(tea);
  const left = block(moving, colour, -0.625, 1.605, -0.09, 1.25, 3.21, 0.094);
  const right = block(moving, colour, 0.625, 1.605, -0.09, 1.25, 3.21, 0.094);
  let opened = 0;
  let previous = 0;
  return (time: number, visitor?: Visitor) => {
    const elapsed = Math.max(0, Math.min(0.5, time - previous));
    previous = time;
    const depth = visitor ? side * visitor.x - front : -Infinity;
    const near =
      visitor &&
      depth >= -3.15 &&
      depth <= 6 &&
      Math.abs(visitor.z - lane) < 2.21;
    // Open before a walking visitor reaches the sill. The leaves recede
    // into the timber frame and remain there while the shop is occupied.
    opened = T.MathUtils.clamp(opened + (near ? 3.95 : -2.4) * elapsed, 0, 1);
    const offset = 0.625 + 1.26 * T.MathUtils.smoothstep(opened, 0, 1);
    left.position.x = -offset;
    right.position.x = offset;
    animate(time);
  };
}

export function* cottages(root: T.Group, fixed: T.Group, p: Paint) {
  const tea = storefront(root, fixed, p, -1);
  yield;
  const wonders = storefront(root, fixed, p, 1);
  return (time: number, visitor?: Visitor) => {
    tea(time, visitor);
    wonders(time, visitor);
  };
}
