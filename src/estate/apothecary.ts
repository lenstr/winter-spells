import * as T from "three";
import {
  Scenery,
  block,
  bronze,
  candle,
  cherry,
  cube,
  fir,
  gold,
  lantern,
  lit,
  masonry,
  paint,
  pebble,
  randomSequence,
  ring,
  rod,
  standard,
  star,
  tau,
  timber,
  vec,
} from "../art";
import { fireplace } from "./hearth";

const oak = standard(0x743c29, 0.65);
const ebony = standard(0x301b26, 0.49);
const dark = standard(0x1b1123);
const navy = standard(0x242440);
const cream = standard(0xffdaa4);
const paper = standard(0xeebf82);
const winterWindow = lit(0x8bc3ff, 1.68);
const bottleColours = [0x239ca4, 0x327855, 0xb0305d, 0xc67316, 0x663899].map(
  (color) => {
    return new T.MeshStandardMaterial({
      color,
      roughness: 0.21,
      metalness: 0.22,
      emissive: color,
      emissiveIntensity: 0.18,
    });
  },
);
const flask = new T.LatheGeometry(
  [
    [0, 0],
    [0.69, 0],
    [0.9, 0.17],
    [1, 0.66],
    [0.96, 1.12],
    [0.44, 1.81],
    [0.37, 2.21],
    [0.48, 2.26],
    [0.48, 2.41],
    [0.3, 2.44],
    [0, 2.44],
  ].map(([r, y]) => new T.Vector2(r, y)),
  10,
);

function wovenRug() {
  const rand = randomSequence(8821);
  const texture = paint(1024, (ctx) => {
    ctx.translate(512, 512);
    ctx.fillStyle = "#872233";
    ctx.fillRect(-512, -512, 1024, 1024);
    function disc(radius: number, colour: string) {
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, tau);
      ctx.fillStyle = colour;
      ctx.fill();
    }
    function orbit(radius: number, colour: string, width: number) {
      ctx.strokeStyle = colour;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, tau);
      ctx.stroke();
    }
    const honey = "#f1bb65";
    const wine = "#982842";
    const blue = "#17294a";
    disc(495, blue);
    orbit(489, honey, 5);
    orbit(415, honey, 3);
    disc(404, wine);
    disc(367, blue);
    disc(304, wine);
    orbit(362, honey, 4);
    orbit(307, honey, 3);
    for (let i = 0; i < 60; i++) {
      ctx.rotate(tau / 60);
      ctx.fillStyle = i % 2 ? honey : "#b84032";
      ctx.beginPath();
      ctx.moveTo(0, 427);
      ctx.lineTo(-14, 452);
      ctx.lineTo(0, 476);
      ctx.lineTo(14, 452);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = honey;
      ctx.lineWidth = 3.1;
      ctx.beginPath();
      ctx.moveTo(0, 340);
      ctx.quadraticCurveTo(25, 305, 34, 340);
      ctx.stroke();
      ctx.fillStyle = honey;
      ctx.beginPath();
      ctx.ellipse(4, 338, 6, 14, 0.39, 0, tau);
      ctx.fill();
    }
    for (let j = 0; j < 12; j++) {
      ctx.rotate(tau / 12);
      ctx.beginPath();
      ctx.moveTo(0, 290);
      ctx.lineTo(-42, 142);
      ctx.lineTo(0, 23);
      ctx.lineTo(42, 142);
      ctx.closePath();
      ctx.fillStyle = blue;
      ctx.fill();
      ctx.strokeStyle = honey;
      ctx.stroke();
      ctx.fillStyle = honey;
      ctx.beginPath();
      ctx.ellipse(0, 185, 10, 26, 0, 0, tau);
      ctx.fill();
    }
    disc(37, honey);
    for (let i = 0; i < 72000; i++) {
      ctx.fillStyle = i % 2 ? "#ffd98219" : "#10062022";
      ctx.fillRect(
        rand() * 1024 - 512,
        rand() * 1024 - 512,
        rand() * 4 + 1,
        1.3,
      );
    }
  });
  const mat = new T.MeshStandardMaterial({
    map: texture,
    bumpMap: texture,
    bumpScale: 0.031,
    roughness: 0.96,
  });
  const rug = new T.Mesh(
    new T.CircleGeometry(2.176, 72).rotateX(-Math.PI / 2),
    mat,
  );
  rug.position.set(0, 0.006, 0.643);
  rug.receiveShadow = true;
  return rug;
}

function bottle(
  set: Scenery,
  x: number,
  y: number,
  z: number,
  r: number,
  tint: T.Material,
) {
  set.put(flask, tint, x, y, z, r, r * 1.14, r);
  set.put(rod, paper, x, y + r * 2.85, z, r * 0.31, r * 0.38, r * 0.31);
  set.put(rod, bronze, x, y + r * 2.66, z, r * 0.51, r * 0.12, r * 0.51);
  set.put(rod, cream, x, y + r * 0.89, z, r * 1.036, r * 0.7, r * 1.036);
  set.put(
    star,
    tint,
    x,
    y + r * 0.91,
    z + r * 1.07,
    r * 0.26,
    r * 0.31,
    r * 0.12,
  );
}

function wax(set: Scenery, x: number, y: number, z: number, h: number) {
  set.put(rod, gold, x, y + 0.026, z, 0.118, 0.052, 0.118);
  set.put(rod, cream, x, y + h * 0.5, z, 0.068, h, 0.068);
  set.put(pebble, candle, x, y + h + 0.067, z, 0.044, 0.102, 0.042);
}

function workbench(
  set: Scenery,
  x: number,
  y: number,
  z: number,
  width: number,
  rand: () => number,
) {
  set.put(block, oak, x, y + 0.5, z, width, 0.94, 0.68);
  set.put(block, ebony, x, y + 1, z, width + 0.139, 0.127, 0.76);
  for (const sign of [-1, 1]) {
    set.put(
      cube,
      bronze,
      x + sign * (width / 2 - 0.084),
      y + 0.518,
      z + 0.36,
      0.081,
      0.867,
      0.053,
    );
    for (let j = 0; j < 3; j++) {
      const fy = y + 0.25 + j * 0.247;
      const fx = x + sign * width * 0.218;
      set.put(block, timber, fx, fy, z + 0.361, width * 0.413, 0.209, 0.062);
      set.put(pebble, gold, fx, fy, z + 0.427, 0.045);
    }
    set.put(
      block,
      timber,
      x + sign * width * 0.485,
      y + 2.214,
      z - 0.08,
      0.09,
      2.43,
      0.464,
    );
  }
  set.put(cube, ebony, x, y + 2.21, z - 0.291, width, 2.42, 0.124);
  for (let row = 0; row < 5; row++) {
    const fy = y + 1.53 + 0.476 * row;
    set.put(block, oak, x, fy, z - 0.039, width + 0.087, 0.075, 0.55);
    set.put(cube, bronze, x, fy, z + 0.243, width + 0.069, 0.022, 0.036);
    if (row === 4) {
      continue;
    }
    for (let j = 0; j < width * 3.23 - 0.13; j++) {
      const radius = 0.069 + rand() * 0.061;
      const fx = x - width / 2 + 0.231 + j * 0.289;
      if (rand() > 0.22) {
        bottle(
          set,
          fx,
          fy + 0.046,
          z + rand() * 0.092,
          radius,
          bottleColours[Math.floor(rand() * 5)],
        );
      } else {
        const covers = [fir, navy, cherry, oak];
        for (let k = 0; k < 2; k++) {
          const height = 0.239 + rand() * 0.135;
          const bx = fx + k * 0.108;
          set.put(
            cube,
            covers[Math.floor(rand() * 4)],
            bx,
            fy + 0.043 + height / 2,
            z + 0.04,
            0.096,
            height,
            0.242,
          );
          for (const d of [0.22, 0.77]) {
            set.put(
              cube,
              gold,
              bx,
              fy + 0.043 + height * d,
              z + 0.168,
              0.091,
              0.018,
              0.021,
            );
          }
        }
      }
    }
  }
  for (const sign of [-1, 1]) {
    wax(set, x + sign * width * 0.337, y + 1.068, z + 0.183, 0.34);
  }
  bottle(set, x, y + 1.061, z + 0.116, 0.112, bottleColours[2]);
}

function herbs(set: Scenery, x: number, z: number, rand: () => number) {
  set.put(rod, bronze, x, 3.54, z, 0.016, 0.934, 0.016);
  set.put(rod, oak, x, 3.059, z, 0.061, 0.47, 0.061);
  set.put(rod, gold, x, 3.013, z, 0.079, 0.051, 0.079);
  for (let j = 0; j < 11; j++) {
    const a = rand() * tau;
    const r = 0.031 + rand() * 0.158;
    const ex = x + r * Math.sin(a);
    const ez = z + r * Math.cos(a);
    const ey = 2.41 + rand() * 0.366;
    set.beam(vec(x, 3.052, z), vec(ex, ey, ez), 0.012, fir);
    set.put(
      pebble,
      j % 3 === 0 ? cherry : fir,
      ex,
      ey,
      ez,
      0.047,
      0.183,
      0.046,
      0.57,
      a,
    );
  }
}

function interiorWindow(set: Scenery, x: number, z: number) {
  set.put(block, ebony, x, 1.836, z, 1.578, 2.084, 0.189);
  set.put(cube, winterWindow, x, 1.838, z + 0.106, 1.314, 1.797, 0.056);
  for (const i of [-1, 0, 1]) {
    set.put(cube, bronze, x + i * 0.434, 1.838, z + 0.155, 0.047, 1.812, 0.067);
    set.put(cube, timber, x, 1.838 + i * 0.55, z + 0.172, 1.385, 0.047, 0.077);
  }
  set.put(block, oak, x, 0.83, z + 0.105, 1.68, 0.15, 0.457);
  for (const side of [-1, 1]) {
    set.put(
      block,
      cherry,
      x + side * 0.764,
      2.08,
      z + 0.185,
      0.285,
      1.788,
      0.229,
      0,
      0,
      -0.13 * side,
    );
    set.put(
      cube,
      gold,
      x + side * 0.792,
      1.732,
      z + 0.188,
      0.324,
      0.097,
      0.278,
    );
    wax(set, x + side * 0.531, 0.911, z + 0.21, 0.233 + 0.08 * side);
  }
}

function rafters(set: Scenery) {
  for (const z of [-2.888, -0.37, 2.916]) {
    set.put(block, ebony, 0, 3.71, z, 6.818, 0.25, 0.247);
    for (const sign of [-1, 1]) {
      set.beam(vec(3.21 * sign, 3.512, z), vec(0, 6.386, z), 0.147, timber);
      set.beam(
        vec(3.21 * sign, 2.574, z),
        vec(sign * 2.218, 3.711, z),
        0.132,
        timber,
      );
      set.put(block, timber, sign * 3.231, 1.751, z, 0.224, 3.71, 0.27);
    }
  }
  for (const x of [-2.137, 2.137]) {
    set.put(rod, bronze, x, 3.28, -0.38, 0.022, 0.69, 0.022);
    lantern(set, x, 2.861, -0.38, 1.06);
  }
  for (let i = 0; i < 8; i++) {
    const x = i - 3.5;
    set.put(
      cube,
      i % 2 ? timber : oak,
      x * 0.853,
      6.42 - Math.abs(x) * 0.748,
      0,
      1.128,
      0.099,
      6.27,
      0,
      0,
      -Math.sign(x) * 0.717,
    );
  }
}

export function apothecary(cabin: T.Group) {
  const room = new T.Group();
  room.name = "Зельеварня";
  const set = new Scenery();
  const rand = randomSequence(732821);
  const planks = [oak, timber, standard(0x66332c)];
  for (let i = 0; i < 19; i++) {
    set.put(
      cube,
      planks[Math.floor(rand() * 3)],
      0,
      -0.049,
      (i - 9) * 0.334,
      6.939,
      0.094,
      0.332,
    );
  }
  const hearthstone = masonry(1.47, 1.72, 0xccad9b);
  set.put(block, hearthstone, 0, 0.021, -2.265, 3.027, 0.122, 1.677);
  set.put(cube, dark, 0, 1.14, -2.968, 2.46, 2.367, 0.144);
  set.put(block, hearthstone, 0, 3.49, -2.747, 2.86, 2.838, 0.613);
  set.put(block, ebony, 0, 2.338, -2.574, 3.116, 0.223, 0.99);
  set.put(cube, gold, 0, 2.404, -2.063, 3.139, 0.061, 0.041);
  set.put(rod, navy, 0, 3.044, -2.375, 0.467, 0.097, 0.467, Math.PI / 2);
  set.put(ring, gold, 0, 3.044, -2.306, 0.488);
  set.put(star, candle, 0, 3.044, -2.291, 0.318, 0.383, 0.26);
  for (const sign of [-1, 1]) {
    set.put(
      block,
      hearthstone,
      sign * 1.156,
      1.163,
      -2.618,
      0.371,
      2.188,
      0.76,
    );
    set.put(rod, bronze, sign * 0.914, 1.16, -2.163, 0.052, 2.168, 0.052);
    for (const y of [0.314, 1.733, 2.122]) {
      set.put(rod, gold, sign * 0.913, y, -2.161, 0.085, 0.082, 0.085);
    }
    for (let i = 0; i < 3; i++) {
      wax(set, sign * (0.78 + i * 0.194), 2.453, -2.319, 0.29 + rand() * 0.243);
    }
    set.put(block, timber, sign * 3.278, 0.323, 0, 0.391, 0.624, 6.127);
    workbench(set, sign * 2.372, 0, -2.556, 1.719, rand);
    set.frame.makeRotationY((-sign * Math.PI) / 2);
    workbench(set, -sign * 1.403, 0, -2.974, 1.667, rand);
    interiorWindow(set, sign * 1.373, -3.215);
    for (let i = 0; i < 3; i++) {
      herbs(set, -0.45 + i * 0.47, -2.07, rand);
    }
    set.frame.makeRotationY(Math.PI);
    interiorWindow(set, sign * 2.242, -2.946);
    set.put(block, ebony, sign * 1.089, 1.491, -3.035, 0.26, 3.083, 0.311);
    set.frame.identity();
  }
  rafters(set);
  set.bake(room);
  room.add(wovenRug());
  const hearth = fireplace(room);
  cabin.add(room);
  return { room, hearth };
}
