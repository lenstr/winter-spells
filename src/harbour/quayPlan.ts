import type { TownObstacle } from "../rail/townPlan";

export const stalls = [
  { x: -47, z: -13.6, facing: 1 },
  { x: -47, z: -4.8, facing: 1 },
  { x: -32, z: -13.6, facing: -1 },
  { x: -32, z: -4.8, facing: -1 },
];

export const reefs = [
  { x: 31.7, z: -14.8, radius: 2.78 },
  { x: 46.4, z: -13.6, radius: 3.52 },
  { x: 31.9, z: -3.2, radius: 2.49 },
  { x: 47.2, z: -3.7, radius: 2.62 },
  { x: 38.2, z: 3.31, radius: 4.59 },
];

export const pearlDais = { x: -38, z: 3, radius: 3.17 };
export const beaconFoot = { x: -10, z: -34, radius: 3.76 };

export const benches = [-48, -28.9, 29.3, 48.3].map((x) => ({
  x,
  z: 5.5,
  halfX: 1.75,
  halfZ: 0.63,
}));

export const harbourLights = [-51, -39, -28, -18, -4, 4, 20, 29, 39, 50].map(
  (x) => ({ x, z: x === -51 ? -24.55 : -24.25, radius: 0.43 }),
);

export const quayObstacles: TownObstacle[] = [
  ...stalls.map(({ x, z }) => ({ x, z, halfX: 1.67, halfZ: 3.1 })),
  ...reefs,
  pearlDais,
  beaconFoot,
  ...benches,
  ...harbourLights,
];
