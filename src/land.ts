import type { Place, Room } from "./rules";

export type Point = { x: number; z: number };
export const chambers = {
  hall: { x: 0, y: 4, z: -37.4, angle: 0 },
  stars: { x: -26, y: 0, z: 1.5, angle: Math.PI / 2 },
  bells: { x: 26, y: 0, z: 1.5, angle: -Math.PI / 2 },
} satisfies Record<Room, Point & { y: number; angle: number }>;

export const sites = {
  yard: { x: -1.78, z: 11.02, title: "Зимний двор", icon: "yard", angle: 0 },
  hall: { x: -1.49, z: -33.86, title: "Большой зал", icon: "hall", angle: 0 },
  stars: {
    x: -22.46,
    z: 2.99,
    title: "Обсерватория",
    icon: "stars",
    angle: Math.PI / 2,
  },
  bells: {
    x: 22.46,
    z: 0.01,
    title: "Колокольня",
    icon: "bells",
    angle: -Math.PI / 2,
  },
  owls: {
    x: -29,
    z: -15.3,
    title: "Совятня",
    icon: "wing",
    angle: Math.PI / 2,
  },
  garden: { x: 29, z: -15.3, title: "Сад", icon: "heart", angle: -Math.PI / 2 },
  perch: { x: 1.6, z: 23.6, title: "Иней", icon: "wing", angle: -2.35 },
  hut: { x: -16.92, z: 39.56, title: "Дом лесничего", icon: "hut", angle: 1.8 },
  brew: {
    x: -23.445,
    z: 42.47,
    title: "Зельеварня",
    icon: "potion",
    angle: Math.PI / 2,
  },
  lake: { x: 21, z: 39.5, title: "Лунный лёд", icon: "snow", angle: -1.86 },
  stones: {
    x: 0,
    z: 58.5,
    title: "Круг камней",
    icon: "crest",
    angle: Math.PI,
  },
  crystals: { x: -52, z: -20, title: "Кристаллы", icon: "spark", angle: 0 },
  mill: { x: 53, z: -14, title: "Мельница", icon: "wind", angle: 0 },
} as const;
export type Site = keyof typeof sites;
export const siteIds = Object.keys(sites) as Site[];
export const beacons = ["stones", "crystals", "mill"] as const;
export function distance(a: Point, b: Point) {
  return Math.hypot(a.x - b.x, a.z - b.z);
}
export function placeAt({ x, z }: Point): Place {
  if (Math.abs(x) < 10 && z < -28) {
    return "hall";
  }
  if (Math.abs(x) > 16.75 && Math.hypot(Math.abs(x) - 26, z - 1.5) < 10) {
    return x < 0 ? "stars" : "bells";
  }
  return "yard";
}
export function inCourtyard(p: Point) {
  return Math.abs(p.x) < 14.6 && p.z < 19 && p.z > -19.2;
}
export function staircase(z: number) {
  return Math.max(0, Math.min(4, -z / 3));
}
export function floorHeight(x: number, z: number) {
  if (Math.abs(x) < 32 && z >= -17 && z <= -12.72) {
    return 4;
  }
  if (Math.abs(x) > 11) {
    return 0;
  }
  return z <= -12 || Math.abs(x) < 4.03 + z / 12 ? staircase(z) : 0;
}

// The geometry uses local +Y before rotating down to the x/z ground plane.
const lakeShape = { x: 30, z: 42, radiusX: 15.15, radiusZ: 11.46 };
function shoreRadius(a: number) {
  return (
    1 +
    0.067 * Math.cos(3 * a) +
    0.05 * Math.sin(7 * a) +
    0.017 * Math.cos(13 * a)
  );
}
export function shoreline(a: number) {
  const scale = shoreRadius(a);
  return [
    lakeShape.radiusX * Math.cos(a) * scale,
    lakeShape.radiusZ * Math.sin(a) * scale,
  ];
}
export function onIce(point: Point) {
  const x = (point.x - lakeShape.x) / lakeShape.radiusX;
  const z = (lakeShape.z - point.z) / lakeShape.radiusZ;
  if (Math.abs(x) > 1.14 || Math.abs(z) > 1.14) {
    return false;
  }
  return Math.hypot(x, z) < shoreRadius(Math.atan2(z, x));
}

export function inCottage({ x, z }: Point) {
  return x >= -27.23 && x <= -20.64 && Math.abs(z - 42) < 3.64;
}
export function cottageDoor({ x, z }: Point) {
  return x >= -21.97 && x < -19.48 && Math.abs(z - 42) < 1.17;
}
export function inPassage(x: number, z: number) {
  return (
    cottageDoor({ x, z }) ||
    (z < -17.9 && z > -29 && Math.abs(x) < 1.55) ||
    (Math.abs(x) > 12.5 && Math.abs(x) < 19 && Math.abs(z - 1.5) < 1.8)
  );
}

// The three interiors, the courtyard, stairs and grounds share the same coordinates.
export function onFloor(x: number, z: number) {
  const ax = Math.abs(x);
  if (ax > 68 || z > 74 || z < -52) {
    return false;
  }
  // Cabin coordinates are measured from the centre of its floor, looking west.
  const forward = x + 24;
  const sideways = Math.abs(z - 42);
  if (forward > -3.97 && forward < 4.39 && sideways < 4.17) {
    return (
      (sideways < 0.815 && forward > 1.92) ||
      (sideways < 2.31 && forward > -1.02 && forward < 2.36)
    );
  }
  if (z > 19.65 || (ax > 37 && z > -11) || (ax > 46 && z > -35) || ax > 58) {
    return true;
  }
  if (z > 17.75) {
    return ax < 2.88;
  }
  if (Math.abs(z - 1.5) < 1.15 && ax < 20 && ax > 12) {
    return true;
  }
  if (ax > 7 && ax < 31.12 && z > -16.3 && z < -14.4) {
    return true;
  }
  if (ax > 13.28) {
    if (Math.hypot(ax - 26, z - 1.5) > 7.52) {
      return false;
    }
    if (x < 0) {
      return Math.hypot(x + 29, z - 1.5) >= 3.36;
    }
    return Math.hypot(x - 29, Math.abs(z - 1.5) - 4.35) >= 0.85;
  }
  if (z > 0.38) {
    return true;
  }
  if (z >= -12.18) {
    const rail = 4.2 + Math.min(0, z) / 12;
    return ax < rail - 0.54 || (ax > rail + 0.69 && z > -10.77);
  }
  if (z > -18.84) {
    return ax < 7.94 && Math.hypot(ax - 5.09, z + 19.91) > 1.95;
  }
  return (ax < 0.82 && z > -30.4) || Math.hypot(x, z + 37.4) < 8.26;
}

export function canSummon(x: number, z: number) {
  if (Math.abs(x + 24) < 5.9 && Math.abs(z - 42) < 5.65) {
    return false;
  }
  return (
    (Math.abs(x) < 11.6 && z > 1 && z < 16.8) || z > 22 || Math.abs(x) > 48
  );
}

// The extra margin gives the mount time to gain altitude before a roof.
export function clearance(x: number, z: number) {
  const ax = Math.abs(x);
  const spires = Math.max(0, Math.max(ax - 57, z + 37));
  const facade = Math.max(0, Math.max(ax - 35, z + 13));
  const halls = Math.max(0, Math.max(ax - 36, Math.abs(z - 1.5) - 10));
  return Math.max(
    14,
    44 - spires * 0.94,
    30 - facade * 0.85,
    23 - halls * 0.7,
    // Small spires over the round towers and both flanks of the gatehouse.
    29.7 - 0.77 * Math.hypot(ax - 26, z - 1.5),
    28.55 - 0.82 * Math.hypot(ax - 15.46, z - 17.92),
    // The railway bends inside the swept width of the wings in both corners.
    38.9 - 0.83 * Math.hypot(ax - 80, z - 83.5),
    21 - Math.hypot(x - 53, z + 25) * 0.4,
  );
}

export function pathways(obstacles: number[][]) {
  // Bucket the colliders once so walking and routing use identical tests.
  const buckets = new Map<number, number[][]>();
  const hash = (x: number, z: number) =>
    Math.floor(x / 4) + 64 * Math.floor(z / 4);
  for (const obstacle of obstacles) {
    const [x, z, r] = obstacle;
    const reach = r + 2.6;
    for (let i = x - reach; i < x + reach + 4; i += 4) {
      for (let j = z - reach; j < z + reach + 4; j += 4) {
        const id = hash(i, j);
        const bucket = buckets.get(id) ?? [];
        bucket.push(obstacle);
        buckets.set(id, bucket);
      }
    }
  }
  function free(x: number, z: number, margin = 0.28, height = 0) {
    if (!onFloor(x, z)) {
      return false;
    }
    const near = buckets.get(hash(x, z));
    return !near?.some((block) => {
      // The ground radius can be followed by pairs of height and radius.
      let radius = block[2];
      for (let i = 3; i < block.length && height > block[i]; i += 2) {
        radius = block[i + 1];
      }
      return (
        radius > 0 &&
        (block[0] - x) ** 2 + (block[1] - z) ** 2 < (radius + margin) ** 2
      );
    });
  }
  function clearLine(from: Point, to: Point, margin = 0.31) {
    const steps = Math.ceil(distance(from, to) / 0.07);
    for (let i = 1; i <= steps; i++) {
      const u = i / steps;
      const x = from.x + (to.x - from.x) * u;
      const z = from.z + (to.z - from.z) * u;
      if (
        !free(x, z, margin) ||
        !onFloor(x - 0.045, z) ||
        !onFloor(x + 0.045, z) ||
        !onFloor(x, z - 0.045) ||
        !onFloor(x, z + 0.045)
      ) {
        return false;
      }
    }
    return true;
  }

  function slide(next: Point, old: Point) {
    const from = { x: old.x, z: old.z };
    const count = Math.max(1, Math.ceil(distance(from, next) / 0.19));
    const dx = (next.x - from.x) / count;
    const dz = (next.z - from.z) / count;
    for (let i = 0; i < count; i++) {
      if (free(from.x + dx, from.z)) {
        from.x += dx;
      }
      if (free(from.x, from.z + dz)) {
        from.z += dz;
      }
    }
    next.x = from.x;
    next.z = from.z;
  }

  function nearest(position: Point, landing = false) {
    for (let i = 0; i <= 100; i++) {
      const radius = i * 0.6;
      const count = Math.max(1, Math.ceil(radius * 5));
      for (let j = 0; j < count; j++) {
        const a = (j * 2 * Math.PI) / count;
        const x = position.x + radius * Math.cos(a);
        const z = position.z + radius * Math.sin(a);
        if (landing && !canSummon(x, z)) {
          continue;
        }
        if (free(x, z, landing ? 1.32 : 0.28)) {
          return { x, z };
        }
      }
    }
    return { x: 0, z: 9 };
  }

  // Step off to the left when possible. The edge of a clearing may put that
  // side under a roof or beside a tree, so keep the rider in reach of takeoff.
  function dismount(landing: Point, heading: number) {
    for (const radius of [1.54, 1.08, 0.65]) {
      for (const turn of [0, 4, 1, -1, 3, -3, 2, -2]) {
        const direction = heading + (turn * Math.PI) / 4;
        const x = landing.x - Math.cos(direction) * radius;
        const z = landing.z + Math.sin(direction) * radius;
        if (
          canSummon(x, z) &&
          free(x, z, 0.65) &&
          clearLine(landing, { x, z })
        ) {
          return { x, z };
        }
      }
    }
    return { x: landing.x, z: landing.z };
  }

  // A half-metre grid is enough for the narrow passage under the clock.
  const width = 275;
  const length = 255;
  const encode = (x: number, z: number) =>
    (Math.round(z * 2) + 105) * width + Math.round(x * 2) + 137;
  const decode = (index: number) => ({
    x: ((index % width) - 137) / 2,
    z: (Math.floor(index / width) - 105) / 2,
  });
  const walkable = new Int8Array(width * length);
  function open(index: number) {
    if (!walkable[index]) {
      const { x, z } = decode(index);
      walkable[index] = free(x, z, 0.34) ? 1 : -1;
    }
    return walkable[index] > 0;
  }
  // A diagonal shortcut technically fits through the arcade, but runs along
  // the lantern plinths and puts them between the camera and the player.
  function route(from: Point, destination: Point) {
    const goal = nearest(destination);
    const outer = { x: 0, z: -17.76 };
    const inner = { x: 0, z: -29.62 };
    const crosses = (outside: Point, inside: Point) =>
      outside.z > outer.z &&
      inside.z < inner.z &&
      Math.hypot(inside.x, inside.z + 37.4) < 8.26;
    if (crosses(from, goal)) {
      return [...between(from, outer), inner, ...between(inner, goal)];
    }
    if (crosses(goal, from)) {
      return [...between(from, inner), outer, ...between(outer, goal)];
    }
    return between(from, goal);
  }

  function between(from: Point, goal: Point) {
    if (clearLine(from, goal)) {
      return [goal];
    }
    const queue = new Int32Array(width * length);
    const previous = new Int32Array(queue.length);
    const start = encode(from.x, from.z);
    const end = encode(goal.x, goal.z);
    let first = 0;
    let last = 1;
    queue[0] = start;
    previous[start] = -1;
    let best = start;
    let closest = Infinity;
    while (first < last) {
      const here = queue[first++];
      const p = decode(here);
      const gap = (p.x - goal.x) ** 2 + (p.z - goal.z) ** 2;
      if (gap < closest) {
        closest = gap;
        best = here;
      }
      if (here === end) {
        break;
      }
      for (const next of [here + 1, here - 1, here + width, here - width]) {
        if (previous[next] === 0 && open(next)) {
          previous[next] = here;
          queue[last++] = next;
        }
      }
    }
    const path: Point[] = [];
    for (let i = best; i !== start; i = previous[i]) {
      path.push(decode(i));
    }
    path.reverse();
    if (clearLine(decode(best), goal)) {
      path.push(goal);
    }
    const corners: Point[] = [];
    let anchor = from;
    for (let i = 0; i < path.length; i++) {
      if (i + 1 === path.length || !clearLine(anchor, path[i + 1])) {
        corners.push(path[i]);
        anchor = path[i];
      }
    }
    return corners;
  }
  return { free, slide, clearLine, route, nearest, dismount };
}
