import * as T from "three";
import {
  Scenery,
  ball,
  block,
  bronze,
  candle,
  cherry,
  cone,
  cube,
  fir,
  gold,
  ivory,
  lamp,
  lantern,
  lightSprite,
  masonry,
  paint,
  pebble,
  randomSequence,
  ring,
  rod,
  shadow,
  snow,
  standard,
  star,
  starMap,
  timber,
  vec,
} from "./art";
import { pine } from "./pines";

const navy = standard(0x132b56);
const obsidian = standard(0x251427);
const carrot = standard(0xff6a16);
const jamb = masonry(0.36, 1.35);
const stone = masonry(1.6, 1.95);
const roof = standard(0x303765);
const walls = masonry(2.2, 2.4, 0xcac0d3);

function powder() {
  const rand = randomSequence(66287);
  const tex = paint(1024, (ctx) => {
    const pixels = ctx.createImageData(1024, 1024);
    for (let i = 0; i < pixels.data.length; i += 4) {
      const noise = (rand() + rand() - 1) * 21;
      pixels.data[i] = 222 + noise;
      pixels.data[i + 1] = 230 + noise;
      pixels.data[i + 2] = 255 + noise;
      pixels.data[i + 3] = 255;
    }
    ctx.putImageData(pixels, 0, 0);
    for (let i = 0; i < 420; i++) {
      const x = rand() * 1024;
      const y = rand() * 1024;
      const r = rand() * 65 + 15;
      const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, rand() < 0.55 ? "#7875bb18" : "#ffffff55");
      grad.addColorStop(1, "#e3e1ff00");
      ctx.fillStyle = grad;
      ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
  });
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(5, 5);
  const floor = new T.Mesh(
    new T.PlaneGeometry(32, 38),
    new T.MeshStandardMaterial({
      map: tex,
      bumpMap: tex,
      bumpScale: 0.065,
      roughness: 0.7,
    }),
  );
  floor.rotation.x = -Math.PI * 0.5;
  floor.position.set(0, -0.008, 0);
  floor.receiveShadow = true;
  return floor;
}

function vault() {
  const shape = new T.Shape();
  shape.moveTo(-2.95, 0);
  shape.bezierCurveTo(-2.95, 1.3, -1.7, 2.53, 0, 3.2);
  shape.bezierCurveTo(1.7, 2.53, 2.95, 1.3, 2.95, 0);
  shape.lineTo(3.55, 0);
  shape.bezierCurveTo(3.55, 1.62, 2, 3.03, 0, 3.78);
  shape.bezierCurveTo(-2, 3.03, -3.55, 1.62, -3.55, 0);
  shape.closePath();
  return new T.ExtrudeGeometry(shape, {
    depth: 0.88,
    bevelSize: 0.046,
    bevelThickness: 0.05,
    bevelSegments: 2,
  });
}
const arch = vault();
const archStone = standard(0xbd9e94);
const frame = standard(0x9b786d);
const lanternBase = masonry(0.23, 0.36);
const goldTrim = new T.TorusGeometry(1, 0.052, 6, 42);

function wreath(
  s: Scenery,
  x: number,
  y: number,
  z: number,
  rand: () => number,
) {
  for (let j = 0; j < 68; j++) {
    const t = j / 67;
    const xx = x + 6.6 * (t - 0.5);
    const yy = y - 0.5 * Math.sin(Math.PI * t) + rand() * 0.12;
    s.put(pebble, fir, xx, yy, z, 0.18, 0.17, 0.21, 0, 0, rand() * 0.8);
    if (j % 2 === 0) {
      s.put(pebble, snow, xx, yy + 0.138, z, 0.19, 0.075, 0.22);
    }
    if (j % 4 === 0) {
      s.put(
        pebble,
        j % 8 === 0 ? cherry : candle,
        xx,
        yy - 0.08,
        z + 0.173,
        0.067,
      );
    }
  }
  for (const a of [-1, 1]) {
    s.put(
      ball,
      cherry,
      x + a * 0.23,
      y - 0.52,
      z + 0.28,
      0.29,
      0.2,
      0.11,
      0,
      0,
      a * 0.33,
    );
    s.put(
      cube,
      cherry,
      x + a * 0.21,
      y - 0.85,
      z + 0.26,
      0.21,
      0.64,
      0.06,
      0,
      0,
      a * 0.38,
    );
  }
  s.put(ball, gold, x, y - 0.56, z + 0.4, 0.12);
}

function portal(s: Scenery, x: number, z: number, kind: number) {
  const surround = kind === 1 ? navy : timber;
  for (const sign of [-1, 1]) {
    s.put(block, frame, x + sign * 1.87, 1.79, z + 0.12, 0.34, 3.6, 0.41);
    s.put(rod, gold, x + sign * 1.61, 1.72, z + 0.22, 0.046, 3.44, 0.046);
    s.put(block, surround, x + sign * 1.72, 1.76, z - 0.77, 0.22, 3.54, 1.81);
    for (const y of [0.27, 1.44, 3.21]) {
      s.put(block, bronze, x + sign * 1.58, y, z - 0.75, 0.09, 0.13, 1.76);
    }
    lantern(s, x + sign * 2.15, 2.38, z + 0.24, 1.15);
  }
  s.put(goldTrim, frame, x, 3.51, z + 0.11, 1.86, 1.86, 2.8);
  s.put(goldTrim, candle, x, 3.51, z + 0.25, 1.63, 1.63, 0.8);
  s.put(rod, surround, x, 3.51, z + 0.22, 1.54, 0.1, 1.54, Math.PI / 2);
  s.put(ring, gold, x, 3.51, z + 0.3, 0.89);
  s.put(star, candle, x, 3.51, z + 0.31, 0.67, 0.79, 0.4);
}

function gallery(set: Scenery, sign: number, rand: () => number) {
  set.frame
    .makeRotationY(-sign * Math.PI * 0.5)
    .setPosition(14.55 * sign, 0, 1.5);
  const frameStart = set.frame.clone();
  for (let i = -2; i <= 2; i++) {
    set.frame.copy(frameStart);
    if (i === -2 * sign) {
      const offset = new T.Matrix4().makeTranslation(-sign * 2.772, 0, 0);
      set.frame.multiply(offset).scale(vec(0.72, 1, 1));
    }
    const x = i * 6.6;
    if (i === 0) {
      set.put(cube, stone, x, 5.13, -1.6, 6.6, 3.34, 1.42);
      for (const side of [-1, 1]) {
        set.put(cube, stone, x + side * 2.48, 1.73, -1.6, 1.64, 3.46, 1.42);
      }
    } else {
      set.put(cube, stone, x, 3.39, -1.6, 6.6, 6.8, 1.42);
    }
    set.put(cube, walls, x, 9.1, -2.16, 6.6, 4.8, 2.31);
    set.put(block, ivory, x, 7.19, -0.75, 6.6, 0.37, 2.74);
    set.put(block, snow, x, 7.47, -0.74, 6.66, 0.25, 2.79);
    set.put(cube, roof, x, 12, -2.16, 6.6, 2.7, 3.54, 0.42);
    set.put(block, snow, x, 12.37, -1.52, 6.6, 0.26, 4.6, 1.026);
    set.put(arch, archStone, x, 3.33, -0.36);
    set.put(arch, frame, x, 3.32, 0.08, 0.936, 0.955, 0.37);
    for (const a of [-1, 1]) {
      const px = x + 1.37 * a;
      set.put(block, bronze, px, 9.38, -0.97, 1.3, 2.96, 0.21);
      set.put(cube, lamp, px, 9.38, -0.84, 1, 2.67, 0.05);
      set.put(rod, bronze, px, 9.38, -0.778, 0.052, 2.78, 0.052);
      set.put(cube, bronze, px, 9.81, -0.77, 1.06, 0.092, 0.08);
      if (!i) {
        continue;
      }
      set.put(block, bronze, px, 2.73, -0.84, 1.75, 3.85, 0.29);
      set.put(cube, lamp, px, 2.76, -0.68, 1.44, 3.47, 0.07);
      for (let j = 0; j < 3; j++) {
        for (const slope of [-1, 1]) {
          set.put(
            cube,
            bronze,
            px,
            1.63 + 1.13 * j,
            -0.615,
            1.85,
            0.048,
            0.045,
            0,
            0,
            slope * 0.67,
          );
        }
      }
      set.put(block, ivory, px, 0.89, -0.59, 2, 0.34, 0.77);
      set.put(ball, snow, px, 1.095, -0.51, 1.06, 0.174, 0.47);
    }
    if (!i) {
      portal(set, x, -0.69, sign === -1 ? 1 : 2);
    }
    const p = x - 3.3;
    set.put(rod, jamb, p, 1.75, 0, 0.49, 3.5, 0.49);
    for (const [h, r, length] of [
      [0.33, 0.68, 0.67],
      [0.75, 0.562, 0.25],
      [2.98, 0.56, 0.19],
      [3.3, 0.685, 0.46],
    ]) {
      set.put(rod, ivory, p, h, 0, r, length, r);
    }
    set.put(rod, bronze, p, 4.53, 0.73, 0.053, 1.98, 0.053);
    lantern(set, p, 3.47, 0.77, 1.26);
    wreath(set, x, 7.07, 0.59, rand);
    set.put(cube, navy, p, 5.84, 0.56, 1.08, 2.94, 0.07);
    for (const a of [-1, 1]) {
      set.put(cube, gold, p + a * 0.49, 5.84, 0.613, 0.033, 2.89, 0.025);
    }
    set.put(star, gold, p, 5.7, 0.64, 0.43, 0.65, 0.3);
  }
  set.frame.identity();
}

function gift(
  set: Scenery,
  x: number,
  z: number,
  a: number,
  size: number,
  tint: T.Material,
) {
  set.put(block, tint, x, 0.45 * size, z, size, 0.91 * size, size, 0, a);
  set.put(
    block,
    tint,
    x,
    0.88 * size,
    z,
    size * 1.06,
    0.18 * size,
    size * 1.06,
    0,
    a,
  );
  for (const sign of [-1, 1]) {
    set.put(
      cube,
      gold,
      x,
      0.49 * size,
      z,
      0.15 * size,
      0.99 * size,
      1.09 * size,
      0,
      a + ((sign + 1) * Math.PI) / 4,
    );
    set.put(
      ring,
      gold,
      x + sign * 0.12 * size,
      size,
      z,
      0.15 * size,
      0.088 * size,
      0.45 * size,
      0,
      a,
      sign * 0.59,
    );
  }
}

function snowman(set: Scenery, x: number, z: number) {
  set.frame.makeRotationY(-0.44).setPosition(x, 0, z);
  for (const [y, r] of [
    [0.48, 0.61],
    [1.16, 0.464],
    [1.83, 0.385],
  ]) {
    set.put(ball, snow, 0, y, 0, r, r * 0.94, r);
  }
  for (const a of [-1, 1]) {
    set.put(ball, obsidian, 0.147 * a, 1.89, 0.36, 0.047);
    set.beam(vec(0.34 * a, 1.24, 0), vec(0.86 * a, 1.58, 0.11), 0.038, timber);
    set.beam(
      vec(0.71 * a, 1.48, 0.085),
      vec(0.78 * a, 1.76, 0.04),
      0.024,
      timber,
    );
  }
  for (let i = -2; i <= 2; i++) {
    set.put(pebble, obsidian, i * 0.067, 1.675 + i * i * 0.018, 0.354, 0.022);
  }
  for (let i = 0; i < 3; i++) {
    set.put(pebble, bronze, 0, 1.3 - i * 0.172, 0.452, 0.057);
  }
  set.put(cone, carrot, 0, 1.8, 0.51, 0.076, 0.4, 0.076, Math.PI * 0.5);
  set.put(rod, navy, 0, 2.14, 0, 0.51, 0.081, 0.51, 0, 0, -0.11);
  set.put(rod, navy, 0.026, 2.34, 0, 0.318, 0.43, 0.318, 0, 0, -0.11);
  set.put(rod, cherry, 0.014, 2.26, 0, 0.324, 0.117, 0.324, 0, 0, -0.11);
  set.put(ball, snow, 0.054, 2.559, 0, 0.31, 0.06, 0.31);
  set.put(ball, cherry, 0, 1.529, 0, 0.437, 0.159, 0.417);
  set.put(
    block,
    cherry,
    -0.278,
    1.251,
    0.363,
    0.19,
    0.6,
    0.095,
    0,
    -0.4,
    -0.23,
  );
  set.frame.identity();
}

export const outsideBlocks = [
  [7.85, 3.56, 2.42],
  [4.47, 5.23, 0.83],
  [-9, -5, 1.46],
  [8, -7, 1.45],
  [-9.74, 10.66, 1.75],
  [10.23, 12.1, 1.91],
  [-5.9, 8.5, 0.67],
  [5.9, 8.5, 0.67],
  [-6, 14, 0.67],
  [6, 14, 0.67],
];

export function createGrounds() {
  const root = new T.Group();
  const set = new Scenery();
  const rand = randomSequence(76931);
  root.add(powder());
  gallery(set, -1, rand);
  gallery(set, 1, rand);
  function ambient(x: number, z: number, s: number) {
    const patch = shadow(s * 2.9, s * 2.45, 0.58);
    patch.position.set(x, 0.012, z);
    root.add(patch);
  }
  for (const [x, z, r] of outsideBlocks) {
    ambient(x, z, r * 1.65);
  }
  for (const [x, z, h] of [
    [7.85, 3.56, 9.42],
    [-9, -5, 7.55],
    [8, -7, 6.76],
    [-9.74, 10.66, 6.66],
    [10.23, 12.1, 7.36],
  ]) {
    pine(set, x, z, h, h > 9, Math.floor(h * 831));
    for (let j = 0; j < 10; j++) {
      const a = j * 0.628;
      set.put(
        ball,
        snow,
        x + Math.sin(a) * 1.31,
        0.04,
        z + Math.cos(a) * 1.31,
        1,
        0.22 + rand() * 0.21,
        1,
      );
    }
  }
  const light = lightSprite(0xffb837, 2.3, 0.88);
  light.position.set(7.85, 9.56, 3.69);
  const glint = lightSprite(0xffeaaa, 2.2, 0.9, starMap);
  glint.position.copy(light.position);
  root.add(glint, light);
  snowman(set, 4.47, 5.23);
  for (let j = 0; j < 10; j++) {
    const a = j * 0.47 - 0.8;
    gift(
      set,
      7.85 + Math.sin(a) * 2.12,
      3.56 + Math.cos(a) * 2.12,
      a,
      0.41 + rand() * 0.57,
      [cherry, navy, fir][j % 3],
    );
  }
  for (const side of [-1, 1]) {
    for (let j = 0; j < 24; j++) {
      if (Math.abs(-11 + j * 1.23 - 1.5) < 3.2) {
        continue;
      }
      set.put(
        ball,
        snow,
        side * (13.67 + rand() * 0.52),
        0,
        -11 + j * 1.23,
        1.27,
        0.28 + rand() * 0.49,
        1.78,
      );
    }
    for (const z of [8.5, 14]) {
      const x = side * (z === 14 ? 6 : 5.9);
      set.put(block, lanternBase, x, 0.52, z, 0.85, 1.08, 0.85);
      set.put(block, ivory, x, 1.048, z, 1, 0.18, 1);
      set.put(block, snow, x, 1.18, z, 1.06, 0.15, 1.06);
      lantern(set, x, 1.63, z, 1.37);
      const flare = lightSprite(0xff983a, 2.65, 0.78);
      flare.position.set(x, 1.63, z + 0.17);
      root.add(flare);
    }
    for (let j = 0; j < 15; j++) {
      const x = side * (5 + rand() * 9);
      const z = -10.59 - rand();
      set.put(ball, snow, x, 0.23, z, 2, 0.41 + rand() * 0.66, 1.46);
    }
  }
  for (let j = -5; j <= 5; j++) {
    if (Math.abs(j) <= 1) {
      continue;
    }
    set.put(block, stone, j * 3, 1.04, 18.86, 3, 2.18, 0.85);
    set.put(block, snow, j * 3, 2.19, 18.86, 3.06, 0.23, 0.96);
    pine(set, j * 3.4, 21 + rand() * 3, 5 + rand() * 6, false, 23 + j);
    if (j % 2 === 0) {
      lantern(set, j * 3, 2.71, 18.86, 1.46);
    }
  }
  set.frame.makeRotationY(Math.PI).setPosition(0, 0, 18.86);
  set.put(arch, archStone, 0, 3.6, -0.43, 1.11, 0.89, 1);
  set.put(arch, bronze, 0, 3.61, -0.48, 1.07, 0.85, 1.14);
  wreath(set, 0, 7.07, 0.54, rand);
  for (const side of [-1, 1]) {
    const x = side * 3.93;
    set.put(cube, stone, x, 1.83, 0, 1.21, 3.68, 1.22);
    set.put(block, ivory, x, 3.61, 0, 1.61, 0.38, 1.51);
    set.put(block, snow, x, 3.86, 0, 1.66, 0.18, 1.55);
    lantern(set, x, 4.52, 0, 1.94);
    lantern(set, x, 2.41, 0.84, 1.45);
    set.put(star, candle, 0, 6.83, side * 0.74, 0.51, 0.69, 0.24);
  }
  set.bake(root);
  return root;
}
