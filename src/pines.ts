import * as T from "three";
import {
  Scenery,
  fir,
  snow,
  pebble,
  rod,
  star,
  candle,
  gold,
  timber,
  randomSequence,
  tau,
  standard,
  cherry,
  lit,
  vec,
} from "./art";

const needles = standard(0x0b292d);
const blossom = lit(0xffae3a, 4.5);
const ivoryLight = lit(0xffdc77, 3.45);

// A drooping spray has a soft crest, a serrated fringe and its own cap of snow.
function spray(cap: boolean) {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const n = 10;
  const w = 4;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const width =
      (cap ? 0.91 : 1) * (1 - (t - 0.25) ** 2 * 1.65) * (i % 2 ? 0.79 : 1);
    for (let j = 0; j <= w; j++) {
      const side = (j * 2) / w - 1;
      const edge = Math.abs(side);
      const x = side * width;
      const y =
        1.6 * (1 - t) ** 2 + 0.13 * t - 0.35 * edge * edge + (cap ? 0.19 : 0);
      const z = t * 0.98 + 0.02 + edge * width * 0.09 - (cap ? 0.05 : 0);
      pos.push(x, y, z);
      uv.push(side * 0.5 + 0.5, t);
      if (i > 0 && j > 0) {
        const k = i * (w + 1) + j;
        idx.push(k - w - 2, k - 1, k, k - w - 2, k, k - w - 1);
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}
const foliage = spray(false);
const icing = spray(true);
const doubleSnow = snow.clone();
doubleSnow.side = T.DoubleSide;
needles.side = fir.side = T.DoubleSide;

export function pine(
  s: Scenery,
  x: number,
  z: number,
  h: number,
  festive: boolean,
  seed: number,
) {
  const rand = randomSequence(seed);
  const levels = festive ? 13 : 9;
  const width = h * (festive ? 0.312 : 0.266);
  s.put(rod, timber, x, h * 0.4, z, h * 0.033, h * 0.8, h * 0.033);
  for (let i = 0; i < levels; i++) {
    const a = i / levels;
    const y = h * (0.12 + a * 0.84);
    const r = width * (1 - a * 0.92);
    const count = Math.floor((festive ? 20 : 14) - a * 8);
    for (let j = 0; j < count; j++) {
      const rot = ((j + rand() * 0.28) * tau) / count + i * 1.98;
      const length = r * (0.87 + rand() * 0.2);
      const w = (length * 4.65) / count;
      const dy = h * 0.045 * rand();
      const depth = h * (0.092 - 0.05 * a);
      const pitch = (rand() - 0.5) * 0.11;
      s.put(
        foliage,
        rand() < 0.4 ? needles : fir,
        x,
        y + dy,
        z,
        w,
        depth,
        length,
        pitch,
        rot,
      );
      if (rand() < (festive ? 0.71 : 0.88)) {
        s.put(icing, doubleSnow, x, y + dy, z, w, depth, length, pitch, rot);
      }
      if (festive && j % 2 === 0) {
        const bx = x + Math.sin(rot) * length * 0.97;
        const bz = z + Math.cos(rot) * length * 0.97;
        const by = y + dy - pitch * length;
        s.put(pebble, rand() < 0.53 ? cherry : gold, bx, by - 0.11, bz, 0.107);
        s.put(rod, gold, bx, by - 0.03, bz, 0.025, 0.13, 0.025);
      }
    }
  }
  if (!festive) {
    return;
  }
  let previous = vec();
  for (let i = 0; i < 325; i++) {
    const t = i / 325;
    const a = t * tau * 7.5;
    const r = width * (1.026 - t * 0.91);
    const y = h * (0.125 + 0.83 * t + 0.011 * Math.cos(a * 6));
    const bulb = vec(x + r * Math.sin(a), y, z + r * Math.cos(a));
    s.put(
      pebble,
      i % 3 === 0 ? ivoryLight : blossom,
      bulb.x,
      y,
      bulb.z,
      0.043 + (i % 6 === 0 ? 0.025 : 0),
    );
    if (i > 0) {
      s.beam(previous, bulb, 0.012, gold);
    }
    if (i % 13 === 0 && t < 0.75) {
      s.put(star, candle, bulb.x, y - 0.18, bulb.z, 0.18, 0.22, 0.2, 0, a);
    }
    previous = bulb;
  }
  s.put(star, gold, x, h * 1.012, z, 0.63, 0.74, 0.54, 0, -0.52);
  s.put(
    star,
    ivoryLight,
    x - 0.04,
    h * 1.012,
    z + 0.07,
    0.56,
    0.67,
    0.5,
    0,
    -0.52,
  );
}
