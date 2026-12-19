import * as T from "three";
import {
  Scenery,
  bronze,
  candle,
  cherry,
  cube,
  gold,
  ivory,
  masonry,
  pebble,
  randomSequence,
  snow,
  standard,
  star,
  timber,
} from "../art";
import { boughs } from "../estate/spruce";

const tile = standard(0x282f5e);
const coldGlass = standard(0xbde2ff, 0.19, 0.21);
coldGlass.userData.snowCover = true;
const wall = masonry(0.71, 0.95, 0xbaabba);
const icicle = new T.ConeGeometry(1, 1, 6).rotateX(Math.PI);
const sheet = new T.PlaneGeometry(1, 1);
const greenery = new T.MeshStandardMaterial({
  map: boughs(0.128),
  alphaTest: 0.385,
  side: T.DoubleSide,
});
const lintel = new T.Shape();
lintel.moveTo(-0.88, 0);
lintel.lineTo(0.88, 0);
lintel.lineTo(0.88, 1.22);
lintel.lineTo(0, 2.4);
lintel.lineTo(-0.88, 1.22);
lintel.closePath();
const attic = new T.ExtrudeGeometry(lintel, {
  bevelEnabled: false,
  depth: 1.88,
});

function dormer(set: Scenery, x: number, glass: T.Material) {
  set.put(attic, wall, x, 11.31, -1.96);
  set.put(cube, bronze, x, 12.15, -0.05, 1.094, 1.538, 0.15);
  set.put(cube, glass, x, 12.14, 0.034, 0.86, 1.298, 0.056);
  set.put(cube, bronze, x, 12.14, 0.08, 0.065, 1.384, 0.061);
  set.put(cube, bronze, x, 12.26, 0.088, 0.898, 0.078, 0.068);
  set.put(cube, ivory, x, 11.51, 0.089, 1.36, 0.132, 0.32);
  set.put(cube, snow, x, 11.602, 0.126, 1.354, 0.085, 0.317);
  for (const side of [-1, 1]) {
    const pitch = -0.944 * side;
    set.put(
      cube,
      tile,
      x + 0.493 * side,
      13.13,
      -0.84,
      1.78,
      0.234,
      2.437,
      0,
      0,
      pitch,
    );
    set.put(
      cube,
      gold,
      x + 0.493 * side,
      13.13,
      0.401,
      1.758,
      0.051,
      0.042,
      0,
      0,
      pitch,
    );
    set.put(
      cube,
      snow,
      x + 0.611 * side,
      13.215,
      -0.84,
      1.888,
      0.109,
      2.476,
      0,
      0,
      pitch,
    );
  }
  set.put(star, gold, x, 13.078, 0.089, 0.199, 0.277, 0.174);
  set.put(pebble, gold, x, 13.988, 0.221, 0.089, 0.21, 0.089);
}

function snowShelf(
  set: Scenery,
  x: number,
  height: number,
  z: number,
  rand: () => number,
) {
  for (let i = 0; i < 18; i++) {
    const dx = x + ((i + 0.5) * 6.6) / 18 - 3.3;
    const size = 0.29 + rand() * 0.16;
    set.put(
      pebble,
      snow,
      dx,
      height + 0.05,
      z,
      size,
      0.105 + rand() * 0.19,
      0.212,
      0,
      0,
      rand() * 0.3 - 0.15,
    );
    if (rand() < 0.45) {
      continue;
    }
    const length = 0.147 + rand() ** 3 * 0.52;
    const r = 0.041 + rand() * 0.034;
    set.put(
      icicle,
      coldGlass,
      dx,
      height - length * 0.5 - 0.051,
      z + 0.063,
      r,
      length,
      r,
      0.016,
      0,
      rand() * 0.068,
    );
    set.put(
      icicle,
      coldGlass,
      dx + 0.101,
      height - length * 0.27 - 0.079,
      z + 0.098,
      r * 0.57,
      length * 0.54,
      r * 0.57,
    );
  }
}

export function eaves(set: Scenery, x: number, glass: T.Material, bay: number) {
  const rand = randomSequence(55619 + bay * 359);
  const height = 11.297;
  const halfWidth = 2.451;
  const pitch = 0.817;
  const slope = halfWidth / Math.cos(pitch);
  for (const sign of [-1, 1]) {
    const z = -2.139 + (sign * halfWidth) / 2;
    const rise = height + 0.5 * halfWidth * Math.tan(pitch);
    set.put(cube, tile, x, rise, z, 6.602, 0.277, slope, sign * pitch);
    set.put(
      cube,
      snow,
      x,
      rise + 0.181,
      z + sign * 0.121,
      6.609,
      0.245,
      slope + 0.233,
      sign * pitch,
    );
  }
  set.put(cube, timber, x, 11.258, 0.189, 6.601, 0.29, 0.413);
  set.put(cube, gold, x, 11.181, 0.414, 6.61, 0.056, 0.068);
  set.put(cube, ivory, x, 11.063, -0.341, 6.61, 0.238, 1.451);
  set.put(cube, snow, x, 13.98, -2.14, 6.61, 0.233, 0.47);
  for (let i = -5; i <= 5; i++) {
    set.put(
      cube,
      bronze,
      x + i * 0.593,
      10.94,
      -0.302,
      0.271,
      0.463,
      1.14,
      0.246,
    );
  }
  snowShelf(set, x, 11.437, 0.437, rand);
  snowShelf(set, x, 7.503, 0.564, rand);
  if (bay % 2 === 0) {
    dormer(set, x, glass);
  } else {
    set.put(cube, wall, x, 13.54, -2.28, 1.09, 2.935, 0.93);
    set.put(cube, ivory, x, 14.84, -2.28, 1.313, 0.302, 1.175);
    set.put(cube, snow, x, 15.038, -2.28, 1.345, 0.143, 1.247);
  }
}

export function festiveSprigs(set: Scenery, x: number, y: number, z: number) {
  for (let i = 0; i < 41; i++) {
    const t = i / 40;
    const offset = t - 0.5;
    const side = offset < 0 ? -1 : 1;
    const px = x + 6.6 * offset;
    const py = y - 0.5 * Math.sin(Math.PI * t) + 0.05;
    const tilt = (i % 2 === 0 ? 0.93 : 1.46) * side;
    set.put(
      sheet,
      greenery,
      px,
      py - 0.071,
      z + 0.179,
      0.427,
      0.799,
      1,
      0.056,
      0.043,
      tilt,
    );
    if (i % 4 === 0) {
      set.put(pebble, cherry, px - 0.069, py + 0.046, z + 0.237, 0.084);
      set.put(pebble, cherry, px + 0.073, py + 0.03, z + 0.241, 0.084);
      set.put(pebble, cherry, px, py - 0.093, z + 0.282, 0.092);
    }
    if (i % 10 === 5) {
      set.put(star, candle, px, py - 0.27, z + 0.224, 0.129, 0.191, 0.093);
    }
  }
}
