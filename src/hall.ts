import * as T from "three";
import { inscription } from "./academic/gallery";
import type { House } from "./houses";
import { secretDoors } from "./quarters";
import { secretShelf } from "./secretShelf";
import {
  Scenery,
  ball,
  block,
  bronze,
  candle,
  cube,
  gold,
  ivory,
  lamp,
  lantern,
  lit,
  masonry,
  paint,
  plane,
  randomSequence,
  ring,
  rod,
  standard,
  star,
  tau,
  timber,
  vec,
} from "./art";

export { secretBookPosition } from "./secretShelf";

const indigo = standard(0x212348, 0.52);
const coverColors = [
  0xa22237, 0x214788, 0x14746a, 0x522655, 0x983f1e, 0x392136,
].map((c) => standard(c, 0.46));
// Each sliding bookcase keeps its own pivot. Within a case the spines
// have identical shading, so a single draw can carry all six colours.
const binding = standard(0xffffff, 0.46);
const spines = coverColors.map(({ color }) => ({
  material: binding,
  tint: color,
}));
const paper = standard(0xffe6b6);
const inset = standard(0x261423);
const flame = lit(0xffb533, 6);
const brassRing = new T.TorusGeometry(1, 0.012, 8, 90);
const clearGlass = new T.CylinderGeometry(0.3, 0.2, 1, 7);

function bookRow(
  set: Scenery,
  rand: () => number,
  y: number,
  left: number,
  right: number,
) {
  let edge = left;
  while (edge < right - 0.06) {
    const w = Math.min(0.08 + 0.2 * rand(), right - edge);
    const x = edge + w * 0.5;
    const h = 0.29 + rand() * 0.27;
    const color = spines[Math.floor(rand() * spines.length)];
    set.put(cube, color, x, y + 0.05 + h * 0.5, 0.34, w, h, 0.32);
    for (const row of [0.22, 0.84]) {
      set.put(cube, gold, x, y + 0.05 + h * row, 0.509, w * 0.86, 0.019, 0.012);
    }
    edge += w + 0.036;
  }
}

function library(set: Scenery, rand: () => number, sliding?: Scenery) {
  if (sliding) {
    set.put(cube, inset, 0, 4.6, -0.08, 4.6, 2.8, 0.35);
    for (const side of [-1, 1]) {
      set.put(cube, inset, side * 1.77, 1.6, -0.08, 1.06, 3.2, 0.35);
      set.put(block, timber, side * 1.31, 1.6, 0.32, 0.13, 3.2, 0.56);
    }
  } else {
    set.put(cube, inset, 0, 3, -0.08, 4.6, 6, 0.35);
  }

  for (let i = 0; i < 8; i++) {
    const y = 0.39 + i * 0.68;
    if (sliding && i < 4) {
      for (const side of [-1, 1]) {
        const x = side * 1.75;
        set.put(cube, timber, x, y, 0.28, 0.84, 0.11, 0.52);
        set.put(cube, gold, x, y, 0.556, 0.84, 0.018, 0.02);
        bookRow(set, rand, y, x - 0.36, x + 0.36);
      }
      sliding.put(cube, timber, 0, y, 0.28, 2.45, 0.11, 0.52);
      sliding.put(cube, gold, 0, y, 0.556, 2.45, 0.018, 0.02);
      if (i === 1) {
        bookRow(sliding, rand, y, -1.17, -0.26);
        bookRow(sliding, rand, y, 0.26, 1.17);
      } else {
        bookRow(sliding, rand, y, -1.17, 1.17);
      }
    } else {
      const height = sliding ? y + 0.15 : y;
      set.put(cube, timber, 0, height, 0.28, 4.4, 0.11, 0.52);
      set.put(cube, gold, 0, height, 0.556, 4.4, 0.018, 0.02);
      bookRow(set, rand, height, -2.05, 2.05);
    }
  }
  for (const a of [-1, 1]) {
    set.put(block, timber, a * 2.15, 3, 0.32, 0.26, 6, 0.56);
    set.put(rod, gold, a * 2.15, 3, 0.61, 0.038, 5.5, 0.038);
  }
  set.put(block, bronze, 0, 5.88, 0.21, 4.76, 0.29, 0.82);
}

// Only the fixed bays have reading ledges. Keep the hinges on the other
// shelves and the full walking circle (radius 8.26 m) clear of furniture.
function copyingDesk(set: Scenery, side: number) {
  set.put(block, timber, 0, 0.928, 0.739, 2.67, 0.118, 0.589);
  set.put(cube, gold, 0, 0.933, 1.038, 2.57, 0.023, 0.021);
  for (const sign of [-1, 1]) {
    const x = sign * 1.054;
    set.put(rod, bronze, x, 0.436, 0.863, 0.055, 0.873, 0.055);
    for (const y of [0.087, 0.793]) {
      set.put(rod, gold, x, y, 0.863, 0.077, 0.078, 0.077);
    }
    // Two pages open along the book's spine.
    set.put(
      cube,
      indigo,
      sign * 0.192,
      1.031,
      0.782,
      0.393,
      0.043,
      0.446,
      0,
      0,
      sign * 0.16,
    );
    set.put(
      cube,
      paper,
      sign * 0.183,
      1.092,
      0.782,
      0.362,
      0.079,
      0.417,
      0,
      0,
      sign * 0.16,
    );
    for (let line = 0; line < 6; line++) {
      const length = line === 5 ? 0.137 : 0.255;
      set.put(
        cube,
        bronze,
        sign * 0.18,
        1.133,
        0.681 + line * 0.046,
        length,
        0.004,
        0.012,
        0,
        0,
        sign * 0.16,
      );
    }
  }
  const ink = side * 0.704;
  set.put(rod, indigo, ink, 1.067, 0.746, 0.097, 0.16, 0.097);
  set.put(rod, gold, ink, 1.162, 0.746, 0.073, 0.046, 0.073);
  set.beam(
    vec(ink, 1.162, 0.746),
    vec(ink + side * 0.368, 1.89, 0.746),
    0.012,
    gold,
  );
  set.put(
    ball,
    paper,
    ink + side * 0.259,
    1.674,
    0.746,
    0.079,
    0.29,
    0.027,
    0,
    0,
    -side * 0.47,
  );
  for (let i = 0; i < 3; i++) {
    const y = i === 2 ? 1.179 : 1.057;
    const z = i === 2 ? 0.785 : 0.714 + i * 0.143;
    set.put(rod, paper, -ink, y, z, 0.068, 0.569, 0.068, 0, 0, Math.PI / 2);
    set.put(rod, bronze, -ink, y, z, 0.072, 0.066, 0.072, 0, 0, Math.PI / 2);
    set.put(ball, gold, -ink, y + 0.026, z + 0.061, 0.035);
  }
}

function libraryLadder(set: Scenery, side: number) {
  const x = side * 1.628;
  const depth = (height: number) => 1.021 - 0.074 * height;
  for (const direction of [-1, 1]) {
    const rail = x + direction * 0.274;
    set.beam(
      vec(rail, 0, depth(0)),
      vec(rail, 5.79, depth(5.79)),
      0.049,
      timber,
    );
    for (const height of [0.086, 1.18, 4.93, 5.73]) {
      set.put(rod, gold, rail, height, depth(height), 0.062, 0.096, 0.062);
    }
  }
  for (let i = 0; i < 16; i++) {
    const y = 0.274 + i * 0.346;
    set.put(cube, bronze, x, y, depth(y), 0.56, 0.072, 0.144);
    set.put(cube, gold, x, y, depth(y) + 0.074, 0.483, 0.017, 0.012);
  }
}

function clerestory(set: Scenery) {
  // The pointed wooden ribs spring from the shelf pilasters. The gold
  // collar just below each window catches the light from the chandelier.
  set.put(cube, gold, 0, 5.889, 0.891, 5.05, 0.076, 0.031);
  set.put(cube, timber, 0, 6.328, 0.415, 5.062, 0.112, 1.038);
  for (let i = -7; i <= 7; i++) {
    set.put(
      cube,
      i % 2 ? gold : timber,
      i * 0.285,
      5.782,
      0.684,
      0.137,
      0.236,
      0.261,
    );
  }
  for (const s of [-1, 1]) {
    const spring = vec(s * 2.04, 6.39, 0.803);
    const bend = vec(s * 1.78, 9.229, 0.789);
    const shoulder = vec(s * 1.23, 10.035, 0.752);
    const crown = vec(0, 10.69, 0.725);
    set.beam(spring, bend, 0.128, timber);
    set.beam(bend, shoulder, 0.128, timber);
    set.beam(shoulder, crown, 0.128, timber);
    set.put(rod, gold, spring.x, 6.47, 0.803, 0.206, 0.186, 0.206);
    set.put(rod, gold, bend.x, bend.y, bend.z, 0.158, 0.097, 0.158);
  }
  set.put(star, gold, 0, 10.181, 0.834, 0.327, 0.496, 0.081);
}

function flyingBook(i: number) {
  const root = new T.Group();
  const jewel = new T.Mesh(star, candle);
  jewel.scale.setScalar(0.168);
  jewel.position.z = 0.12;
  root.add(jewel);
  const wings = [-1, 1].map((side) => {
    const wing = new T.Group();
    const set = new Scenery();
    set.put(block, coverColors[i % 3], 0.29 * side, 0, 0, 0.6, 0.77, 0.1);
    set.put(block, paper, 0.28 * side, 0.019, -0.079, 0.54, 0.69, 0.072);
    for (const dy of [-1, 1]) {
      set.put(cube, gold, 0.3 * side, 0.31 * dy, 0.061, 0.46, 0.025, 0.02);
    }
    set.put(star, gold, 0.32 * side, 0, 0.064, 0.125, 0.18, 0.16);
    set.bake(wing);
    root.add(wing);
    return wing;
  });
  const spine = new T.Mesh(rod, gold);
  spine.scale.set(0.055, 0.784, 0.055);
  root.add(spine);
  function update(time: number, activity: number) {
    const phase = (i * tau) / 5;
    const a = phase + 0.33 * Math.sin(0.88 * time + phase) + time * 0.192;
    root.position.set(
      5.36 * Math.sin(a),
      2.69 + 1.23 * Math.sin(time * 1.24 + phase * 2),
      -2.8 + 1.85 * Math.cos(a),
    );
    root.rotation.z = 0.27 * Math.sin(time * 2.2 + i) + activity * 3.1;
    root.rotation.y = -root.position.x * 0.091;
    root.position.y += 0.8 * activity;
    root.scale.setScalar(Math.max(0.01, 1 - activity ** 2));
    root.visible = activity < 0.98;
    wings.forEach(
      (wing, j) =>
        (wing.rotation.y =
          (j * 2 - 1) * (0.33 + 0.47 * Math.sin(5.3 * time + i))),
    );
  }
  return { root, update };
}

function floor() {
  const tex = paint(1024, (ctx) => {
    const rand = randomSequence(562772);
    ctx.fillStyle = "#22142a";
    ctx.fillRect(0, 0, 1024, 1024);
    for (let y = 0; y < 16; y++) {
      for (let x = -1; x <= 4; x++) {
        const left = x * 256 + (y % 2) * 128;
        ctx.fillStyle = `hsl(${21 + rand() * 10},38%,${20 + rand() * 15}%)`;
        ctx.fillRect(left, y * 64, 254, 62);
        for (let i = 0; i < 32; i++) {
          ctx.fillStyle = rand() < 0.52 ? "#361b232e" : "#efbd8121";
          ctx.fillRect(
            left + rand() * 104,
            y * 64 + rand() * 61,
            rand() * 155,
            rand() * 2.2,
          );
        }
      }
    }
  });
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(4, 4);
  const ground = new T.Mesh(
    new T.CircleGeometry(10.3, 96),
    new T.MeshStandardMaterial({
      map: tex,
      roughness: 0.43,
      bumpMap: tex,
      bumpScale: 0.1,
    }),
  );
  ground.rotation.x = -Math.PI * 0.5;
  ground.receiveShadow = true;
  return ground;
}

export function createHall() {
  const rand = randomSequence(38567);
  const root = new T.Group();
  const set = new Scenery();
  const wall = masonry(1.38, 2.84);
  const shelves: ReturnType<typeof secretShelf>[] = [];
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12;
    set.frame
      .makeRotationY(-a)
      .setPosition(9.56 * Math.sin(a), 0, -9.56 * Math.cos(a));

    const door = secretDoors.find((entry) => entry.section === i);
    if (door) {
      const sliding = new Scenery();
      library(set, rand, sliding);
      shelves.push(secretShelf(root, set, wall, sliding, door.house));
    } else if (i === 0) {
      set.put(cube, wall, 0, 8.2, -0.38, 5.24, 7.6, 0.64);
      set.put(block, bronze, 0, 5.07, 0.075, 3.99, 0.82, 0.26);
      set.put(
        plane,
        inscription("Учебное крыло"),
        0,
        5.07,
        0.21,
        3.91,
        0.739,
        1,
      );
      for (const side of [-1, 1]) {
        set.put(cube, wall, side * 2.11, 2.2, -0.38, 1.02, 4.4, 0.64);
        set.put(rod, gold, side * 1.682, 2.2, 0.067, 0.073, 4.4, 0.073);
        lantern(set, side * 1.979, 2.79, 0.381, 1.34);
      }
    } else if (i === 6) {
      set.put(cube, wall, 0, 8.06, -0.38, 5.24, 7.88, 0.64);
      set.put(block, bronze, 0, 4.64, 0.076, 3.78, 0.75, 0.26);
      set.put(plane, inscription("Двор замка"), 0, 4.64, 0.212, 3.69, 0.654, 1);
      set.put(star, candle, 0, 5.426, 0.38, 0.312);
      for (const sign of [-1, 1]) {
        set.put(cube, wall, sign * 2.04, 2.06, -0.38, 1.17, 4.12, 0.64);
        set.put(rod, gold, sign * 1.51, 2.09, 0.17, 0.065, 4.2, 0.065);
        lantern(set, sign * 1.98, 2.73, 0.42, 1.56);
      }
    } else {
      set.put(cube, wall, 0, 6, -0.38, 5.24, 12, 0.64);
      library(set, rand);
      const side = i < 6 ? -1 : 1;
      if (i === 2 || i === 10) {
        libraryLadder(set, side);
      } else {
        copyingDesk(set, side);
      }
    }
    clerestory(set);
    set.put(rod, ivory, 2.5, 5, 0.22, 0.33, 10, 0.33);
    for (const y of [0.34, 5.8, 6.52, 10]) {
      set.put(rod, bronze, 2.5, y, 0.22, 0.47, 0.34, 0.47);
    }
    set.put(block, bronze, 0, 6.08, 0.41, 5.4, 0.42, 0.94);
    lantern(set, 2.5, 4.59, 0.78, 1.54);
    for (const side of [-1, 1]) {
      set.put(block, inset, side * 0.67, 8.52, 0.12, 1, 3.71, 0.24);
      set.put(block, lamp, side * 0.67, 8.52, 0.26, 0.78, 3.45, 0.12);
      set.put(cube, bronze, side * 0.67, 8.52, 0.35, 0.08, 3.5, 0.06);
      for (let j = 0; j <= 4; j++) {
        set.put(
          cube,
          bronze,
          side * 0.67,
          6.97 + j * 0.76,
          0.35,
          0.88,
          0.068,
          0.07,
        );
      }
    }
    set.put(cube, indigo, 2.45, 7.56, 1, 1.39, 4.5, 0.06);
    set.put(star, gold, 2.45, 6.96, 1.09, 0.53, 0.74, 0.3);
    set.put(cube, bronze, 0, 10.82, 4.93, 0.36, 0.48, 10, -0.31);
    set.put(star, gold, 0, 0.021, 3.6, 0.38, 0.77, 0.08, -Math.PI / 2);
  }
  set.frame.identity();
  set.put(rod, indigo, 0, 12.42, 0, 10.66, 0.35, 10.66);
  set.put(rod, indigo, 0, 0.004, 0, 5.32, 0.014, 5.32);
  set.put(star, gold, 0, 0.017, 0, 4.27, 4.27, 0.032, -Math.PI / 2);
  for (const r of [2.28, 4.42, 5.16, 5.34, 6.68]) {
    set.put(brassRing, gold, 0, 0.016, 0, r, r, 0.8, -Math.PI / 2);
  }
  for (let i = 0; i < 90; i++) {
    const a = rand() * tau;
    const r = 1 + rand() * 7.2;
    const x = Math.sin(a) * r,
      z = Math.cos(a) * r,
      y = 5.39 + rand() * 5.32;
    set.put(rod, paper, x, y, z, 0.056, 0.39, 0.056);
    set.put(ball, flame, x, y + 0.27, z, 0.042, 0.101, 0.042);
  }
  for (let i = 0; i < 3; i++) {
    const r = 3.64 - i * 0.86;
    const y = 7.21 + i * 1.36;
    set.put(ring, gold, 0, y, 0, r, r, r, Math.PI / 2);
    for (let j = 0; j < 12; j++) {
      const a = (j * tau) / 12;
      const x = r * Math.sin(a),
        z = r * Math.cos(a);
      set.put(clearGlass, candle, x, y + 0.29, z, 0.44, 0.49, 0.44);
      if (j % 3 === 0) {
        set.beam(vec(x, y, z), vec(0, 12, 0), 0.035, gold);
      }
    }
  }
  set.bake(root);
  root.add(floor());
  const books = Array.from({ length: 5 }, (_, i) => flyingBook(i));
  const targets = books.map((book) => book.root);
  root.add(...targets);
  return {
    root,
    targets,
    secrets(time: number, active: House["id"] | undefined, amount: number) {
      for (const shelf of shelves) {
        shelf.update(time, shelf.id === active ? amount : 0);
      }
    },
    update(time: number, activity: number[]) {
      books.forEach((book, i) => book.update(time, activity[i] ?? 0));
    },
  };
}
