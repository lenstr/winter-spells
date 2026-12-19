import type { TownObstacle } from "./townPlan";

// Keep the plan usable by navigation and tests without loading Three.js.
export const boulevardLights = [-45, -29, 29, 45].flatMap((x) =>
  [-43.6, -49.8].map((z) => ({ x, z })),
);

export const streetObstacles: TownObstacle[] = boulevardLights.map(
  ({ x, z }) => ({
    x,
    z,
    radius: 0.53,
  }),
);
