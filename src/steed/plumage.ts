import { Color, Vector3 } from "three";
import { Parts, rings, type Point } from "../character/model";

export const brass = 0xffc15d;
export const ink = 0x182349;

// The two birds can be in the same scene. Keep their dyes on their own
// vertices, leaving the shared cloth and metal materials untouched.
export const frost = {
  deep: 0x2d437f,
  accent: 0x28879f,
  light: 0x77c8dc,
  soft: 0xb9e8f4,
  pearl: 0xfff6dc,
  outer: [0x2d437f, 0x355792, 0x316a98],
  inner: [0x439cba, 0x418ba5, 0x5076aa],
  tip: 0xefffff,
  shoulder: 0xe4f6fd,
  mane: 0x638dbf,
  body: 0x49608a,
  flank: 0x50688d,
  fluff: 0xe9f9ff,
  collar: 0xeffaff,
  cheek: 0xfffaeb,
  iris: 0xffbc35,
  throat: 0xf2fbff,
  ruff: 0xd5eafc,
  blanket: 0xa22744,
  strap: 0x8c2639,
  veil: 0x71ddff,
  spark: 0xbffaff,
};
export type Dyes = typeof frost;

export const twilight: Dyes = {
  deep: 0x362460,
  accent: 0x7842ac,
  light: 0xa57adb,
  soft: 0xc2abe9,
  pearl: 0xffebcc,
  outer: [0x302254, 0x51277a, 0x65388a],
  inner: [0x844fa4, 0x844eb6, 0xb46cae],
  tip: 0xffca64,
  shoulder: 0xf3cbfe,
  mane: 0xf09d76,
  body: 0x462e64,
  flank: 0x513777,
  fluff: 0xf7caf1,
  collar: 0xf8d8ec,
  cheek: 0xf5c5ee,
  iris: 0x47e7e5,
  throat: 0xe5bbf1,
  ruff: 0xb087d4,
  blanket: 0x113960,
  strap: 0x114765,
  veil: 0xb886ff,
  spark: 0xffcfff,
};

const coverts = [0.12, 0.87, 1, 0.968, 0.724, 0.02];
const quill = [0.08, 0.62, 0.93, 1, 0.97, 0.92, 0.82, 0.705, 0.487, 0.008];

// A curved, closed vane with a pronounced keel. Colours follow the shaft so
// the markings survive folding, stretching and the bending of the wingtips.
export function plume(
  parts: Parts,
  base: Point,
  tip: Point,
  width: number,
  tint: number,
  surface: Point,
  bow: number,
  marked = false,
  tipColor = frost.tip,
) {
  const start = new Vector3(...base);
  const end = new Vector3(...tip);
  const axis = end.clone().sub(start).normalize();
  const across = axis
    .clone()
    .cross(new Vector3(...surface))
    .normalize();
  const normal = across.clone().cross(axis);
  const profile = marked ? quill : coverts;
  const sides = marked ? 8 : 6;
  const point = new Vector3();
  const geometry = rings(profile.length, sides, (a, row) => {
    const t = row / (profile.length - 1);
    const radius = width * profile[row];
    const edge = Math.sin(a);
    const back = Math.cos(a);
    const keel = 0.22 * back * Math.abs(back) - 0.19 * edge * edge;
    const curve = 4 * bow * t * (1 - t);
    return point
      .lerpVectors(start, end, t)
      .addScaledVector(across, radius * edge)
      .addScaledVector(normal, curve + radius * keel)
      .toArray();
  });
  parts.add(geometry, tint);
  const colors = geometry.getAttribute("color");
  const baseColor = new Color(tint);
  const pointColor = new Color(marked ? tipColor : tint);
  const band = new Color(0xffc570);
  const shade = new Color();
  for (let i = 0; i < colors.count; i++) {
    const row = Math.floor(i / sides);
    const shaft = i % (sides / 2) === 0;
    shade
      .copy(baseColor)
      .multiplyScalar(0.54 + (0.65 * row) / (profile.length - 1));
    if (marked && row === 6) {
      shade.lerp(band, shaft ? 1 : 0.37);
    }
    if (marked && row > 6) {
      shade.lerp(pointColor, (row - 6) * 0.3);
    }
    if (shaft) {
      shade.multiplyScalar(1.3);
    }
    colors.setXYZ(i, shade.r, shade.g, shade.b);
  }
}
