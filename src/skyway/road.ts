import { MathUtils } from "three";
import type { Point } from "../land";

const { smoothstep, lerp } = MathUtils;
const { sin, cos, abs } = Math;
export const meadowTown = 1200;
export const port = 1800;
export const outerBank = 390;
// Each clearing sits on the inside of a bend in the river. Keep the
// pastures on the side facing the flight path.
export const farmSites = [
  { x: 244, z: 25, y: 3.3, stock: "cow", mill: true },
  { x: 369, z: -37, y: 5.5, stock: "sheep", mill: false },
  { x: 520, z: 26, y: 4.2, stock: "sheep", mill: true },
  { x: 670, z: -25, y: 3.6, stock: "cow", mill: true },
  { x: 818, z: 18, y: 5.1, stock: "cow", mill: false },
  { x: 999, z: -16, y: 4.8, stock: "sheep", mill: true },
  { x: 1458, z: 14, y: 4.3, stock: "cow", mill: true },
  { x: 1570, z: -14, y: 3.4, stock: "sheep", mill: false },
  { x: 1683, z: 14, y: 3.8, stock: "sheep", mill: true },
] as const;
// Feed the river from the eastern pass, bend round the flower town
// and join the harbour upstream of the stone quay. The alpine lake
// stands just above the town's existing large, flat foundation.
export function channel(x: number) {
  const turn = smoothstep(x, 1350, 1570);
  const bay = smoothstep(x, 1530, 1660);
  const bend = 44 * sin(x * 0.021) + 10 * cos(x * 0.053);
  const detour = 1 - smoothstep(abs(x - meadowTown), 86, 225);
  const river = lerp(bend, 81 + bend * 0.34, detour);
  const centre = lerp(river, -86 + 16 * sin(x * 0.041), turn);
  const width = 8.8 + 2.8 * cos(x * 0.046) + 12 * sin(x * 0.012) ** 8;
  const shore = -48 + 12 * sin(x * 0.054) + 8 * sin(x * 0.127);
  const dock = 1 - smoothstep(abs(x - port), 54, 89);
  const low = lerp(centre - width, -outerBank, bay);
  const high = lerp(centre + width, lerp(shore, -13, dock), bay);
  // Keep the entire estuary above the old harbour water (-0.47) and
  // below the quay (-0.16), including the approach from the west.
  return { low, high, level: lerp(0.23, -0.42, turn) };
}

export const gates = {
  castle: { x: 68, z: 20 },
  west: { x: meadowTown - 52, z: -1 },
  east: { x: meadowTown + 52, z: -1 },
  harbour: { x: port - 52, z: -21 },
};
export type Gate = keyof typeof gates;

// Level sections through villages are joined by smooth curves. Sample
// the same centreline for the road mesh, the walkers and the terrain cut.
const lanes = [
  { x: 48, y: 0, z: 20 },
  { x: 105, y: 0, z: 20 },
  ...farmSites.flatMap((site) => {
    const z = site.z + 0.5 * Math.sign(site.z);
    const y = site.y + 0.049;
    return [
      { x: site.x - 37, y, z },
      { x: site.x + 37, y, z },
    ];
  }),
  { x: gates.west.x - 4, y: 0, z: gates.west.z },
  { x: gates.east.x + 4, y: 0, z: gates.east.z },
  { x: gates.harbour.x - 4, y: 0, z: gates.harbour.z },
  { x: gates.harbour.x, y: 0, z: gates.harbour.z },
].sort((a, b) => a.x - b.x);
export function roadAt(x: number) {
  const i = lanes.findIndex((k) => k.x >= x);
  const a = lanes[i < 0 ? lanes.length - 1 : Math.max(0, i - 1)];
  const b = i < 1 ? a : lanes[i];
  const t = a === b ? 0 : smoothstep(x, a.x, b.x);
  const z = lerp(a.z, b.z, t);
  const y = lerp(a.y, b.y, t);
  const river = channel(x);
  const bridge =
    (x > 190 &&
      x < 1724 &&
      y > 0.6 &&
      z > river.low - 5 &&
      z < river.high + 5) ||
    (x >= 1724 && x <= gates.harbour.x);
  return { z, y, bridge };
}

export function countryLane(x: number) {
  return (
    x >= 48 &&
    (x <= gates.west.x || (x >= gates.east.x && x <= gates.harbour.x))
  );
}

export function roadGap(p: Point) {
  return abs(p.z - roadAt(p.x).z);
}

// Keep the walkable shoulder clear of the actual signposts. A bridge
// has its own railings and there is no sign inside a farmyard.
export const signPosts = [
  68, 188, 419, 612, 762, 936, 1068, 1136, 1263, 1404, 1622,
].flatMap((x, i) => {
  const { y, z, bridge } = roadAt(x);
  if (bridge || farmSites.some((farm) => abs(farm.x - x) < 41)) {
    return [];
  }
  const side = i % 2 === 0 ? -1 : 1;
  return [{ x, y, z: z + side * 3.93, side }];
});
