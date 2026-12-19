import { Color, Vector3 } from "three";
import { Parts, rings, type Point } from "../character/model";

export const ink = 0x182349;
export const indigo = 0x2d437f;
export const teal = 0x28879f;
export const azure = 0x77c8dc;
export const ice = 0xb9e8f4;
export const ivory = 0xfff6dc;
export const brass = 0xffc15d;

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
  const pointColor = new Color(marked ? 0xefffff : tint);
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
