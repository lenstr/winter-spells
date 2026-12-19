import type { Point } from "../land";

export type TownObstacle = Point &
  ({ radius: number } | { halfX: number; halfZ: number });

export const landmarks = {
  platform: {
    x: 0,
    z: 14.5,
    angle: Math.PI,
    title: "К поезду",
    icon: "express",
  },
  fountain: { x: 0, z: 6, angle: 0, title: "Фонтан", icon: "waves" },
  tea: {
    x: -22.03,
    z: -7.9,
    angle: Math.PI / 2,
    title: "Чайная",
    icon: "potion",
  },
  wonders: {
    x: 22.03,
    z: -7.9,
    angle: -Math.PI / 2,
    title: "Лавка чудес",
    icon: "wand",
  },
  mill: { x: 1.75, z: -21, angle: 0.54, title: "Мельница", icon: "wind" },
  market: { x: -37, z: -3, angle: 0, title: "Цветочный рынок", icon: "spring" },
  garden: { x: 37, z: -3, angle: 0, title: "Сад бабочек", icon: "heart" },
  lanterns: { x: 0, z: -45, angle: 0, title: "Аллея фонарей", icon: "spark" },
  balloons: {
    x: 0,
    z: -61,
    angle: 0,
    title: "Воздушные шары",
    icon: "compass",
  },
};
export type Landmark = keyof typeof landmarks;
export const townStops = Object.keys(landmarks) as Landmark[];
export const townBounds = { west: -52, east: 52, north: -74, south: 16.87 };

function squareObstacles() {
  const obstacles: TownObstacle[] = [
    { x: 0, z: 0, radius: 3.01 },
    { x: -3.6, z: -29, radius: 4.85 },
  ];
  for (const side of [-1, 1]) {
    // Walk into the two storefronts via the open part of the front wall.
    const front = 19.72 + 0.35 * Math.cos(3);
    for (const edge of [-1, 1]) {
      obstacles.push({
        x: side * (front + 2.99),
        z: -7.9 + edge * 2.7,
        halfX: 3.17,
        halfZ: 0.6,
      });
      obstacles.push({
        x: side * front,
        z: -7.9 + edge * 1.72,
        halfX: 0.18,
        halfZ: 0.47,
      });
    }
    obstacles.push({ x: side * 24.85, z: -7.9, halfX: 0.85, halfZ: 3.4 });
    for (const i of [0, 1, 3, 4]) {
      obstacles.push({
        x: side * 17.84,
        z: i === 1 ? -11.48 : -17.2 + 8.13 * i,
        radius: 0.78,
      });
      if (i === 1) {
        continue;
      }
      obstacles.push({
        x: side * (22.73 + 0.35 * Math.cos(i * 3)),
        z: -14.5 + 6.6 * i,
        halfX: 3.52,
        halfZ: 3.39,
      });
    }
    for (const i of [1, 2]) {
      obstacles.push({
        x: side * (3.68 + 7.13 * i),
        z: -23.4 - 1.9 * i,
        halfX: 3.92,
        halfZ: 3.74,
      });
    }
  }
  return obstacles;
}

function touches(x: number, z: number, object: TownObstacle, padding: number) {
  const dx = Math.abs(x - object.x);
  const dz = Math.abs(z - object.z);
  if ("radius" in object) {
    return dx ** 2 + dz ** 2 < (object.radius + padding) ** 2;
  }
  return dx < object.halfX + padding && dz < object.halfZ + padding;
}

// Half-metre cells for finding a way around buildings. Walking itself is
// continuous and tests against the actual footprints, not grid squares.
const { west, east, north, south } = townBounds;
const walkingRadius = 0.39;
const platformStart = 11.88;
const platformHalfWidth = 19.05;
const resolution = 2;
const width = (east - west) * resolution + 1;
const height = Math.floor((south - north) * resolution) + 1;
const cells = width * height;
const bucketSize = 6;
const columns = Math.ceil((east - west) / bucketSize) + 2;
function bucket(x: number, z: number) {
  return (
    Math.floor((z - north) / bucketSize) * columns +
    Math.floor((x - west) / bucketSize)
  );
}
function decode(key: number): Point {
  return {
    x: (key % width) / resolution + west,
    z: Math.floor(key / width) / resolution + north,
  };
}

export class TownPlan {
  private readonly obstacles: TownObstacle[];
  private bins = new Map<number, TownObstacle[]>();
  private free = new Int8Array(cells);
  private parents = new Int32Array(cells);
  private queue = new Int32Array(cells);
  private lastGoal = -1;

  constructor(extra: TownObstacle[] = [], square = squareObstacles()) {
    this.obstacles = [...square, ...extra];
    for (const object of this.obstacles) {
      const horizontal =
        ("radius" in object ? object.radius : object.halfX) + 0.75;
      const vertical =
        ("radius" in object ? object.radius : object.halfZ) + 0.75;
      const start = bucket(object.x - horizontal, object.z - vertical);
      const end = bucket(object.x + horizontal, object.z + vertical);
      const steps =
        Math.floor((object.x + horizontal - west) / bucketSize) -
        Math.floor((object.x - horizontal - west) / bucketSize);
      for (let row = start; row <= end; row += columns) {
        for (let i = 0; i <= steps; i++) {
          const list = this.bins.get(row + i) ?? [];
          list.push(object);
          this.bins.set(row + i, list);
        }
      }
    }
  }

  allows(x: number, z: number, padding = walkingRadius) {
    if (
      x < west ||
      x > east ||
      z < north ||
      z > south ||
      (Math.abs(x) > platformHalfWidth && z > platformStart)
    ) {
      return false;
    }
    const nearby = this.bins.get(bucket(x, z));
    return !nearby || !nearby.some((object) => touches(x, z, object, padding));
  }

  private clear(key: number) {
    if (!this.free[key]) {
      const p = decode(key);
      this.free[key] = this.allows(p.x, p.z, 0.54) ? 1 : -1;
    }
    return this.free[key] === 1;
  }

  // Test the whole shortcut. Sampling every few centimetres can still
  // miss a door jamb when a route grazes the corner of a shop.
  private straight(from: Point, to: Point) {
    if (!this.allows(from.x, from.z) || !this.allows(to.x, to.z)) {
      return false;
    }
    const dx = to.x - from.x;
    const dz = to.z - from.z;
    const lengthSq = dx * dx + dz * dz;
    if (lengthSq === 0) {
      return true;
    }

    // Only the station platform extends past the southern town wall.
    if (from.z > platformStart !== to.z > platformStart) {
      const crossing = from.x + dx * ((platformStart - from.z) / dz);
      if (Math.abs(crossing) > platformHalfWidth) {
        return false;
      }
    }

    const width = Math.abs(dx);
    const depth = Math.abs(dz);
    for (const object of this.obstacles) {
      const x = object.x - from.x;
      const z = object.z - from.z;
      if ("radius" in object) {
        const t = (x * dx + z * dz) / lengthSq;
        // Outside the segment, the closest point is an endpoint checked above.
        if (t <= 0 || t >= 1) {
          continue;
        }
        const distanceSq = (x - t * dx) ** 2 + (z - t * dz) ** 2;
        if (distanceSq < (object.radius + walkingRadius) ** 2) {
          return false;
        }
      } else {
        // Separating axes for a segment and an axis-aligned rectangle:
        // the two wall normals and the perpendicular to the route.
        const halfX = object.halfX + walkingRadius;
        const halfZ = object.halfZ + walkingRadius;
        if (
          Math.abs(x - dx / 2) < halfX + width / 2 &&
          Math.abs(z - dz / 2) < halfZ + depth / 2 &&
          Math.abs(x * dz - z * dx) < halfX * depth + halfZ * width
        ) {
          return false;
        }
      }
    }
    return true;
  }

  private closest(p: Point) {
    const x = Math.round((p.x - west) * resolution);
    const z = Math.round((p.z - north) * resolution);
    for (let side = 0; side <= 5; side++) {
      for (
        let i = Math.max(0, x - side);
        i <= Math.min(width - 1, x + side);
        i++
      ) {
        for (
          let j = Math.max(0, z - side);
          j <= Math.min(height - 1, z + side);
          j++
        ) {
          const key = j * width + i;
          if (this.clear(key) && this.straight(p, decode(key))) {
            return key;
          }
        }
      }
    }
    return -1;
  }

  // Flood outwards from the selected landmark once. A manual detour
  // reuses the same directions all the way back to that destination.
  private directions(end: number) {
    if (end === this.lastGoal) {
      return;
    }
    this.lastGoal = end;
    this.parents.fill(-1);
    let queued = 1;
    this.queue[0] = end;
    this.parents[end] = end;
    const enqueue = (key: number, previous: number) => {
      if (
        key >= 0 &&
        key < cells &&
        this.parents[key] === -1 &&
        this.clear(key)
      ) {
        this.parents[key] = previous;
        this.queue[queued++] = key;
      }
    };
    for (let head = 0; head < queued; head++) {
      const key = this.queue[head];
      if (key % width > 0) {
        enqueue(key - 1, key);
      }
      if (key % width < width - 1) {
        enqueue(key + 1, key);
      }
      enqueue(key - width, key);
      enqueue(key + width, key);
    }
  }

  route(from: Point, to: Point) {
    if (this.straight(from, to)) {
      return [to];
    }
    let key = this.closest(from);
    const end = this.closest(to);
    if (key === -1 || end === -1) {
      return [];
    }
    this.directions(end);
    if (this.parents[key] === -1) {
      return [];
    }
    const path: Point[] = [];
    while (key !== end) {
      path.push(decode(key));
      key = this.parents[key];
    }
    path.push(decode(end), to);
    const corners: Point[] = [];
    let anchor = from;
    for (let i = 0; i < path.length; i++) {
      if (i === path.length - 1 || !this.straight(anchor, path[i + 1])) {
        anchor = path[i];
        corners.push(anchor);
      }
    }
    return corners;
  }
}
