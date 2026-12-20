import type { Point } from "../land";
import { randomSequence } from "../random";
import { farmSites } from "./road";

export type Farm = (typeof farmSites)[number];

export function clearingEdge(farm: Farm, x: number, z: number) {
  return Math.max(Math.abs(x - farm.x) - 41, Math.abs(z - farm.z) - 22);
}

// Local +Z points into the pasture. Farms south of the road turn through
// half a revolution. Share both the orientation and the random house poses
// with the walker, before the detailed models have even loaded.
export function farmLayout(farm: Farm) {
  const random = randomSequence(farm.x * 91);
  const side = random() < 0.5 ? 1 : -1;
  const millX = -side * 26;
  const millZ = random() > 0.5 ? -7 : 8;
  const offsets = farm.mill ? [32, 17, 2] : [32, 17, 2, -14, -30];
  const plots = offsets.map((offset, i) => {
    const z = -10 - random() * 3.8;
    const yaw = (random() - 0.5) * 0.82;
    return {
      x: side * offset,
      z,
      yaw,
      variant: i === 0 ? 3 : (i + farm.x) % 3,
    };
  });
  const pasture = { x: side * 16, z: 10.2 };
  const crops = { x: millX, z: !farm.mill || millZ < 0 ? 11 : -11 };
  const garden = gardenLayout(farm.x, plots, side);
  return { side, millX, millZ, pasture, crops, plots, garden };
}

function gardenLayout(seed: number, homes: Point[], side: number) {
  const random = randomSequence(seed * 784);
  const gates = [];
  const trees = [];
  const beds = [];
  for (const home of homes) {
    gates.push({ x: home.x - 2.27 * side, z: -2.14 });
    const offset = home.x - 7.52 * side;
    if (offset > -38 && offset < 38) {
      trees.push({ x: offset, z: home.z + 2.7, scale: 0.81 + random() * 0.32 });
    }
    const flowers = Array.from({ length: 6 }, () => 1.28 + random() * 0.3);
    beds.push({ x: home.x + 3.99 * side, z: -3.6, flowers });
  }
  for (const z of [5, 11, 17]) {
    const x = side * (35.5 + random() * 1.42);
    trees.push({ x, z, scale: 0.73 + random() * 0.38 });
  }
  for (const x of [-36, 36]) {
    gates.push({ x, z: 2.32 });
  }
  return { gates, trees, beds };
}

export type Garden = ReturnType<typeof gardenLayout>;

const yards = farmSites.map((farm) => ({
  ...farm,
  ...farmLayout(farm),
  flip: farm.z > 0 ? -1 : 1,
}));

export function yardAt(x: number, z: number) {
  return yards.find(
    (farm) => Math.abs(x - farm.x) <= 43 && Math.abs(z - farm.z) <= 22,
  );
}

export function farmObstacle(
  farm: (typeof yards)[number],
  x: number,
  z: number,
  margin: number,
  height: number,
) {
  const u = (x - farm.x) * farm.flip;
  const v = (z - farm.z) * farm.flip;
  function circle(cx: number, cz: number, radius: number) {
    return (u - cx) ** 2 + (v - cz) ** 2 < (radius + margin) ** 2;
  }
  function box(center: Point, width: number, depth: number) {
    return (
      Math.abs(u - center.x) < width + margin &&
      Math.abs(v - center.z) < depth + margin
    );
  }
  if (
    farm.mill &&
    height < 21.4 &&
    circle(farm.millX, farm.millZ, height > 4 ? 5.91 : 5.4)
  ) {
    return true;
  }
  if (height > 10.1) {
    return false;
  }
  for (const plot of farm.plots) {
    if (
      Math.abs(u - plot.x) > 7 + margin ||
      Math.abs(v - plot.z) > 7 + margin
    ) {
      continue;
    }
    if (plot.variant === 2) {
      if (circle(plot.x, plot.z, 4.12)) {
        return true;
      }
      continue;
    }
    const cos = Math.cos(plot.yaw);
    const sin = Math.sin(plot.yaw);
    const dx = (u - plot.x) * cos - (v - plot.z) * sin;
    const dz = (u - plot.x) * sin + (v - plot.z) * cos;
    const crosswise = plot.variant === 1;
    const width = crosswise ? 4.3 : 3.97;
    const depth = crosswise ? 3.92 : 3.65;
    if (Math.abs(dx) < width + margin && Math.abs(dz) < depth + margin) {
      return true;
    }
    if (Math.abs(dx) < 1.5 + margin && dz > 0 && dz < depth + 0.9 + margin) {
      return true;
    }
  }
  if (height > 8) {
    return false;
  }
  for (const tree of farm.garden.trees) {
    if (circle(tree.x, tree.z, tree.scale * (height < 2.6 ? 0.47 : 1.88))) {
      return true;
    }
  }
  for (const post of farm.garden.gates) {
    if (height < 5.38 && circle(post.x, post.z, height < 3.6 ? 0.25 : 0.51)) {
      return true;
    }
  }
  if (height > 2.6) {
    return false;
  }
  if (box(farm.pasture, 14.66, 8.67)) {
    return true;
  }
  for (let i = 0; i < 3; i++) {
    if (circle(-farm.side * 7.7, 6 + i * 3.58, 1.42)) {
      return true;
    }
  }
  for (const bed of farm.garden.beds) {
    if (height < 1.9 && box(bed, 2.84, 0.86)) {
      return true;
    }
  }
  // Crops are low enough to walk through, but not a landing site.
  return margin > 0.7 && box(farm.crops, 8.93, 7);
}
