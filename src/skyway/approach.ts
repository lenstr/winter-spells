import { distance, type Point } from "../land";
import { roadAt, roadGap } from "./road";

type Clear = (p: Point) => boolean;
type Step = { point: Point; previous?: Step; cost: number };

function unobstructed(from: Point, to: Point, free: Clear) {
  const count = Math.ceil(distance(from, to) / 0.21);
  for (let k = 1; k < count; k++) {
    const t = k / count;
    if (
      !free({
        x: from.x + (to.x - from.x) * t,
        z: from.z + (to.z - from.z) * t,
      })
    ) {
      return false;
    }
  }
  return free(to);
}

// Remove grid corners only after checking the whole shortcut. The
// compass moves continuously between waypoints, including across slopes.
function shortcuts(step: Step, free: Clear) {
  const hops = [];
  let at: Step | undefined = step;
  while (at) {
    hops.push(at.point);
    at = at.previous;
  }
  const path = [];
  let current = hops.length - 1;
  while (current > 0) {
    let next = Math.max(0, current - 12);
    while (
      next < current - 1 &&
      !unobstructed(hops[current], hops[next], free)
    ) {
      next++;
    }
    path.push(hops[next]);
    current = next;
  }
  return path;
}

const directions = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];

// Aim for any reachable point on the trail rather than a fixed X:
// the river can be between the player and the nearest bend. Search
// outward on demand, preferring steps that approach the centre line.
export function approach(from: Point, free: Clear): Point[] | undefined {
  const target = { x: from.x, z: roadAt(from.x).z };
  if (distance(from, target) < 0.001) {
    return [];
  }
  if (unobstructed(from, target, free)) {
    return [target];
  }
  const queue: Step[][] = [[{ point: from, cost: 0 }]];
  let first = 0;
  const seen = new Set<number>();
  const grid = 0.85;
  const key = ({ x, z }: Point) =>
    Math.round(x / grid) * 512 + Math.round(z / grid);
  seen.add(key(from));
  while (first < queue.length && seen.size < 24000) {
    const step = queue[first]?.pop();
    if (!step) {
      first++;
      continue;
    }
    const p = step.point;
    if (roadGap(p) < 1) {
      return shortcuts(
        { ...step, point: { x: p.x, z: roadAt(p.x).z }, previous: step },
        free,
      );
    }
    for (const [dx, dz] of directions) {
      const next = { x: p.x + dx * grid, z: p.z + dz * grid };
      const index = key(next);
      if (seen.has(index)) {
        continue;
      }
      if (!free(next)) {
        seen.add(index);
        continue;
      }
      if (!unobstructed(p, next, free)) {
        continue;
      }
      seen.add(index);
      const cost = step.cost + (dx && dz ? Math.SQRT2 : 1);
      const priority = Math.floor(cost + 2 * roadGap(next));
      (queue[priority] ??= []).push({ point: next, cost, previous: step });
      first = Math.min(first, priority);
    }
  }
}
