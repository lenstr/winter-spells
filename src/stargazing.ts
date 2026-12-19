import { distance, floorHeight, type Point } from "./land";
import { stars } from "./rules";

// The stairs and trees can hide a star that is nearby in plan view. Each
// lookout has a clear line for the wand, and room for the following camera.
const perches = [
  [-1.32, 7.88],
  [-0.59, 5.33],
  [-4.479, 2.4],
  [10.62, -5.061],
  [-0.95, -2.496],
  [-1.29, -14.5],
  [3.42, 11.31],
  [-0.87, 11.716],
  [-6.707, 4.897],
];

export const lookouts = perches.map(([x, z], i) => {
  const [tx, y, tz] = stars[i];
  const gap = Math.hypot(x - tx, z - tz);
  const angle = Math.atan2(x - tx, z - tz) + 0.29;
  const level = floorHeight(x, z) + 2.16;
  const tilt = Math.atan2(y - level, gap + 5.25);
  return { x, z, angle, tilt };
});

export function findStar(pos: Point, caught: number[]) {
  let index = -1;
  let length = Infinity;
  for (const [i, stop] of lookouts.entries()) {
    if (caught.includes(i)) {
      continue;
    }
    const metres = distance(pos, stop);
    if (metres < length) {
      length = metres;
      index = i;
    }
  }
  return index;
}
