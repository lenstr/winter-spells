import type { Point } from "../land";
import type { Obstacle, Wall } from "./kingdomPlan";

export const wingFront = 7.8;
export const wingRear = -23.75;
export const shoreWall = 16.8;
export const sharedWall = 8.2;
export const wingAxis = 12.4;
export const wingCrossings = [-3.9, -14.9];
export const loggiaCentre = (wingCrossings[0] + wingCrossings[1]) / 2;
// The inner strip of each arcade conceals a parallel passage.
export const divider = 11.25;
export const shellAxis = (sharedWall + divider) / 2;
export const archAxis = 13.95;
export const archRadius = 1.89;
export const outerBaffle = -6.75;
export const innerBaffle = -11.54;
export const guardLane = (outerBaffle + innerBaffle) / 2;
export const loggiaPosts = [wingCrossings[0], -7.55, -11.2, wingCrossings[1]];
export const cornerTowers = [
  { x: 15.62, z: 6.61, radius: 1.12, peak: 3.76 },
  { x: 15.62, z: -22.56, radius: 1.12, peak: 4.67 },
];

export const wingMosaics = [
  { id: "books", title: "Летучие книги", x: -wingAxis, z: 1.35, radius: 2.14 },
  { id: "gems", title: "Дождь самоцветов", x: wingAxis, z: 1.35, radius: 2.14 },
  {
    id: "whale",
    title: "Созвездие Кита",
    x: -wingAxis,
    z: -19.19,
    radius: 1.24,
  },
  {
    id: "waltz",
    title: "Вальс огоньков",
    x: wingAxis,
    z: -19.19,
    radius: 2.69,
  },
] as const;

export type WingMosaic = (typeof wingMosaics)[number];

export function wingMosaicAt({ x, z }: Point) {
  for (const mosaic of wingMosaics) {
    const dx = x - mosaic.x;
    const dz = z - mosaic.z;
    if (dx * dx + dz * dz <= mosaic.radius * mosaic.radius) {
      return mosaic;
    }
  }
}

// A low stone railing closes the open bays at the lake side. Its
// footprint is continuous for both a walking and a swimming visitor.
export const wingWalls: Wall[] = [];
export const wingBlocks: Obstacle[] = [];

for (const side of [-1, 1]) {
  function wall(z: number, left: number, right: number) {
    wingWalls.push({
      x: (side * (left + right)) / 2,
      z,
      width: right - left,
      depth: 0.46,
    });
  }

  function lengthwise(x: number, north: number, south: number) {
    wingWalls.push({
      x: side * x,
      z: (north + south) / 2,
      width: 0.46,
      depth: south - north,
    });
  }

  for (const z of [wingFront, wingRear]) {
    wall(z, sharedWall, shoreWall);
  }
  for (const z of wingCrossings) {
    wall(z, divider, archAxis - archRadius);
    wall(z, archAxis + archRadius, shoreWall);
  }
  lengthwise(divider, wingCrossings[1], wingCrossings[0]);
  wall(outerBaffle, divider, 13.92);
  wall(innerBaffle, 14.13, shoreWall);
  lengthwise(sharedWall, wingRear, -16.9);
  lengthwise(shoreWall, wingRear, wingCrossings[1]);
  lengthwise(shoreWall, wingCrossings[1], wingCrossings[0]);
  lengthwise(shoreWall, wingCrossings[0], wingFront);

  for (const { x, z, radius } of cornerTowers) {
    wingBlocks.push({ x: side * x, z, radius: radius * 1.19 });
  }
  for (const z of loggiaPosts) {
    wingBlocks.push({ x: side * shoreWall, z, radius: 0.39 });
  }
}

// Coordinates double as the centres of the pieces built in palaceWings.
export const readingTables = [
  { x: -10.37, z: 5.89, radius: 0.99 },
  { x: -14.84, z: -1.34, radius: 0.93 },
];
export const treasureCases = [
  { x: 11.36, z: 5.72, radius: 1.17 },
  { x: 14.93, z: -1.35, radius: 0.91 },
];
export const armillary = { x: -14.59, z: -19.22, radius: 1.43 };
export const telescope = { x: -10.13, z: -21.76, radius: 0.95 };
export const organ = { x: 9.83, z: -21.32, radius: 1.24 };
wingBlocks.push(
  ...readingTables,
  ...treasureCases,
  armillary,
  telescope,
  organ,
);
export const shelfBays = [-0.62, 1.5, 3.62];
for (const z of shelfBays) {
  for (const offset of [-0.55, 0.55]) {
    wingBlocks.push({ x: -16.3, z: z + offset, radius: 0.58 });
  }
}

export function wingInside({ x, z }: Point) {
  const horizontal = Math.abs(x);
  return (
    horizontal >= sharedWall &&
    horizontal < shoreWall &&
    z < wingFront &&
    z > wingRear
  );
}

export function wingRoom(point: Point) {
  if (!wingInside(point)) {
    return;
  }
  const west = point.x < 0;
  if (point.z > wingCrossings[0]) {
    return west ? "Библиотека течений" : "Жемчужная сокровищница";
  }
  if (point.z < wingCrossings[1]) {
    return west ? "Звёздная обсерватория" : "Бальный зал";
  }
  if (Math.abs(point.x) < divider) {
    return west ? "Тайный ход Кита" : "Тайный ход Жемчужины";
  }
  return west ? "Западная галерея" : "Восточная галерея";
}
