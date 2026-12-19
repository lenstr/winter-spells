import * as T from "three";
import {
  Scenery,
  block,
  bronze,
  cherry,
  cube,
  fir,
  gold,
  ivory,
  masonry,
  pebble,
  randomSequence,
  rod,
  snow,
  standard,
  star,
  tau,
  timber,
} from "../art";
import { lamps, roads, trees } from "./layout";

const shale = standard(0x5c5981);
const coarse = standard(0x857889);
const goldGrass = standard(0xcb9365);
const juniper = standard(0x1b684b);
const urnStone = masonry(1.7, 0.52, 0xa48d8c);
const planter = new T.CylinderGeometry(0.484, 0.298, 0.61, 12);
const bank = new T.IcosahedronGeometry(1, 0);
const straw = new T.ConeGeometry(1, 1, 3);
const disc = new T.SphereGeometry(1, 8, 4, 0, tau, 0, Math.PI * 0.52);
const sprig = new T.OctahedronGeometry(1);
const berry = standard(0xb90a26, 0.27, 0.17);
const fruit = new T.SphereGeometry(1, 9, 6);

function curledLeaf() {
  const profile = [
    [-1, 0],
    [-0.65, 0.44],
    [-0.61, 0.87],
    [-0.37, 0.67],
    [-0.12, 1],
    [0.09, 0.77],
    [0.44, 0.89],
    [0.56, 0.53],
    [1, 0],
  ];
  const points: number[] = [];
  const indices: number[] = [];
  for (const [i, [height, width]] of profile.entries()) {
    const bend = -0.69 * height ** 2 + 0.12;
    points.push(
      -width,
      height,
      bend,
      0,
      height,
      bend + width * 0.49,
      width,
      height,
      bend,
    );
    if (i > 0) {
      const offset = 3 * (i - 1);
      for (const start of [offset, offset + 1]) {
        indices.push(start, start + 1, start + 4, start, start + 4, start + 3);
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
const leaf = curledLeaf();
const myrtle = standard(0x125643, 0.41);
const bay = standard(0x284932, 0.46);
myrtle.side = bay.side = T.DoubleSide;

function holly(
  set: Scenery,
  rand: () => number,
  x: number,
  y: number,
  z: number,
  r: number,
  full: boolean,
) {
  const n = full ? 42 : 16;
  for (let i = 0; i < n; i++) {
    const a = rand() * tau;
    const dist = Math.sqrt(rand()) * r;
    const px = x + Math.sin(a) * dist;
    const pz = z + Math.cos(a) * dist;
    const py = y + 0.38 * (r - dist) + rand() * 0.126;
    const tilt = 0.28 + rand() * 1.42;
    set.put(
      full ? leaf : sprig,
      full ? (i % 2 ? myrtle : bay) : i % 2 ? juniper : fir,
      px,
      py,
      pz,
      0.106,
      r * 0.529,
      0.092,
      tilt,
      a + Math.PI,
      0.11,
    );
    if (i % 3 === 0) {
      set.put(
        disc,
        snow,
        px,
        py + r * 0.344,
        pz,
        r * 0.41,
        r * 0.164,
        r * 0.467,
        tilt * 0.26,
        a,
      );
    }
    if (i % 4 === 0) {
      for (const side of [-1, 1]) {
        set.put(
          full ? fruit : pebble,
          berry,
          px + 0.043 * side,
          py + (full ? 0.176 : 0.086),
          pz + 0.066,
          0.061,
        );
      }
    }
  }
}

function grass(set: Scenery, rand: () => number, x: number, z: number) {
  const k = 0.22 + rand() * 0.3;
  for (let j = 0; j < 14; j++) {
    const a = rand() * tau;
    const spread = rand() * 0.26;
    const h = k * (0.6 + rand() * 0.61);
    const px = x + Math.sin(a) * spread;
    const pz = z + Math.cos(a) * spread;
    const lean = 0.14 + rand() * 0.57;
    set.put(
      straw,
      j % 4 === 0 ? fir : goldGrass,
      px,
      h * 0.42,
      pz,
      0.018,
      h,
      0.031,
      lean,
      a,
    );
    if (j % 5 === 0) {
      const offset = h * 0.394 * Math.sin(lean);
      set.put(
        sprig,
        goldGrass,
        px + Math.sin(a) * offset,
        h * 0.422 * (1 + Math.cos(lean)),
        pz + Math.cos(a) * offset,
        0.026,
        0.077,
        0.032,
        lean,
        a,
      );
    }
  }
}

export function verge(root: T.Group) {
  const rand = randomSequence(81130);
  const patches = new Map<number, Scenery>();
  function meadow(x: number, z: number) {
    const quadrant = (x < 0 ? 1 : 0) + (z > 25 ? 2 : 0);
    if (!patches.has(quadrant)) {
      patches.set(quadrant, new Scenery());
    }
    return patches.get(quadrant)!;
  }
  for (const [x, z, height] of trees) {
    const set = meadow(x, z);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * tau;
      const r = height * (0.051 + rand() * 0.069);
      const px = x + Math.sin(a) * r;
      const pz = z + Math.cos(a) * r;
      const width = 0.32 + 0.64 * rand();
      set.put(
        disc,
        snow,
        px,
        -0.064,
        pz,
        width,
        0.143 + rand() * 0.218,
        width * 0.76,
        0,
        a,
      );
      if (i === 2 && rand() < 0.58) {
        set.put(
          bank,
          rand() < 0.55 ? shale : coarse,
          px,
          0.064,
          pz,
          0.515,
          0.421,
          0.369,
          0.08,
          a,
          0.19,
        );
        set.put(
          disc,
          snow,
          px - 0.032,
          0.298,
          pz,
          0.41,
          0.158,
          0.34,
          0.097,
          a,
          0.11,
        );
      }
      if (i === 4) {
        holly(set, rand, px, 0.171, pz, 0.448, false);
      }
    }
  }
  for (const route of roads) {
    for (let i = 2; i < route.length - 1; i += 3) {
      const { x, z } = route[i];
      const set = meadow(x, z);
      const tangent = route[i + 1].clone().sub(route[i]).normalize();
      const rot = Math.atan2(tangent.x, tangent.z);
      for (const sign of [-1, 1]) {
        const spread = (1.75 + 0.627 * rand()) * sign;
        const px = x + spread * tangent.z;
        const pz = z - spread * tangent.x;
        set.put(
          disc,
          snow,
          px,
          -0.064,
          pz,
          0.473 + rand() * 0.428,
          0.112 + rand() * 0.133,
          0.689 + rand() * 1.11,
          0,
          rot,
        );
        if (rand() < 0.28) {
          grass(set, rand, px, pz);
        }
      }
    }
  }
  for (const [x, z] of lamps) {
    const set = meadow(x, z);
    holly(set, rand, x + 0.239, 0.109, z + 0.186, 0.347, false);
    set.put(disc, snow, x - 0.328, 0.024, z - 0.1, 0.51, 0.171, 0.493);
  }
  for (const batch of patches.values()) {
    const shrubs = new T.Group();
    batch.bake(shrubs);
    // Foliage below knee height has contact shading in the terrain texture.
    for (const child of shrubs.children) {
      child.castShadow = false;
      child.layers.set(1);
    }
    root.add(shrubs);
  }
}

export const seats = [-6.38, 6.432, 14.55];
export function courtGarden(set: Scenery) {
  const rand = randomSequence(11277);
  for (const sign of [-1, 1]) {
    for (const z of [8.5, 14]) {
      const x = sign * (z === 14 ? 6 : 5.9);
      holly(set, rand, x, 0.21, z, 0.716, true);
      for (const side of [-1, 1]) {
        set.put(block, bronze, x + 0.421 * side, 0.718, z, 0.043, 0.147, 0.775);
        set.put(cube, gold, x, 0.718, z + 0.426 * side, 0.713, 0.048, 0.027);
      }
      set.put(rod, gold, x, 1.126, z, 0.566, 0.057, 0.566);
      set.put(star, gold, x, 0.611, z + 0.426, 0.173, 0.201, 0.37);
    }
    for (const z of seats) {
      set.frame
        .makeRotationY((-Math.PI / 2) * sign)
        .setPosition(12.33 * sign, 0, z);
      for (let j = 0; j < 4; j++) {
        set.put(block, timber, 0, 0.51, -0.28 + 0.19 * j, 2.236, 0.081, 0.18);
        set.put(
          block,
          timber,
          0,
          0.729 + 0.177 * j,
          -0.387,
          2.22,
          0.146,
          0.052,
          -0.062,
        );
      }
      set.put(block, snow, 0, 1.387, -0.387, 2.24, 0.12, 0.137);
      for (const side of [-1, 1]) {
        set.put(
          block,
          bronze,
          side * 0.934,
          0.653,
          -0.364,
          0.122,
          1.363,
          0.161,
        );
        set.put(block, bronze, side * 0.934, 0.256, 0.226, 0.134, 0.532, 0.118);
        set.put(rod, gold, side * 0.934, 0.357, 0.231, 0.109, 0.116, 0.109);
        const x = side * 1.795;
        set.put(planter, urnStone, x, 0.366, 0);
        set.put(rod, ivory, x, 0.661, 0, 0.527, 0.159, 0.527);
        set.put(rod, bronze, x, 0.564, 0, 0.471, 0.062, 0.471);
        set.put(rod, ivory, x, 0.083, 0, 0.383, 0.198, 0.383);
        holly(set, rand, x, 0.843, 0, 0.53, true);
      }
      set.frame.identity();
    }
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 13; i++) {
      const t = i / 12;
      const x = side * (4.17 - 0.87 * t);
      const z = -t * 12;
      const y = t * 4 + 1.092;
      set.put(pebble, fir, x, y, z, 0.118, 0.143, 0.186);
      set.put(pebble, cherry, x - 0.081 * side, y, z + 0.066, 0.079);
    }
  }
}
