import type { Point } from "../land";
import type { Obstacle, Wall } from "./kingdomPlan";

export const cottageHalfWidth = 4.1;
export const cottageHalfDepth = 3.8;
export const cottageHalfOpening = 1.7;
export const cottageFront = 17.5;
export const cottageThickness = 0.3;
const center = cottageFront - cottageHalfDepth;
export const openCottages = [
  { x: -13.8, z: center, name: "Чайная у прилива" },
  { x: 13.8, z: center, name: "Дом звездочёта" },
];

export const neighbors = [
  { x: -22.9, z: 3.0, yaw: 0.29 },
  { x: -23.6, z: -6.4, yaw: 1.42 },
  { x: -22.7, z: -16.4, yaw: 0.72 },
  { x: 22.8, z: 7.8, yaw: -0.54 },
  { x: 23.2, z: -2.7, yaw: -1.32 },
  { x: 22.1, z: -23.4, yaw: -0.62 },
];

export const cottageSites: Obstacle[] = [
  ...openCottages.map(({ x, z }) => ({ x, z, radius: 5.65 })),
  ...neighbors.map(({ x, z }) => ({ x, z, radius: 3.3 })),
];

// The mesh, movement and route planner all use these same five segments.
// Only the two houses in the front row have a walkable interior.
const jambWidth = cottageHalfWidth - cottageHalfOpening;
export const cottageWalls: Wall[] = openCottages.flatMap(({ x, z }) => [
  {
    x,
    z: z - cottageHalfDepth,
    width: cottageHalfWidth * 2,
    depth: cottageThickness,
  },
  ...[-1, 1].flatMap((side) => [
    {
      x: x + side * cottageHalfWidth,
      z,
      width: cottageThickness,
      depth: cottageHalfDepth * 2,
    },
    {
      x: x + side * (cottageHalfOpening + jambWidth / 2),
      z: cottageFront,
      width: jambWidth,
      depth: cottageThickness,
    },
  ]),
]);

export const tables = [
  { x: -2.4, z: -1.3, radius: 0.87 },
  { x: 2.47, z: 0.67, radius: 0.84 },
];

export const villageBlocks: Obstacle[] = [
  ...neighbors.map(({ x, z }) => ({ x, z, radius: 2.88 })),
  ...openCottages.flatMap((home) => [
    ...tables.map(({ x, z, radius }) => ({
      x: home.x + x,
      z: home.z + z,
      radius,
    })),
    { x: home.x, z: home.z - 3.45, radius: 1.03 },
  ]),
];

export function cottageAt(point: Point) {
  return openCottages.find(
    ({ x, z }) =>
      Math.abs(point.x - x) < cottageHalfWidth &&
      Math.abs(point.z - z) < cottageHalfDepth,
  )?.name;
}
