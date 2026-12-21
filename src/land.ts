import { steed } from "./duo";
import {
  nearGoal,
  onPitch,
  pitch,
  pitchEntry,
  pitchFork,
  pitchPath,
} from "./pitchPlan";
import { canWalkMill, millCentre, millDoor } from "./mill";
import type { Place, Room } from "./rules";

export type Point = { x: number; z: number };
export const chambers = {
  hall: { x: 0, y: 4, z: -37.4, angle: 0 },
  stars: { x: -26, y: 0, z: 1.5, angle: Math.PI / 2 },
  bells: { x: 26, y: 0, z: 1.5, angle: -Math.PI / 2 },
} satisfies Record<Room, Point & { y: number; angle: number }>;

export const sites = {
  yard: { x: -1.78, z: 11.02, title: "Двор замка", icon: "yard", angle: 0 },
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
  perch: { x: 1.6, z: 23.6, title: steed, icon: "wing", angle: -2.35 },
  hut: { x: -16.92, z: 39.56, title: "Дом лесничего", icon: "hut", angle: 1.8 },
  brew: {
    x: -23.445,
    z: 42.47,
    title: "Зельеварня",
    icon: "potion",
    angle: Math.PI / 2,
  },
  lake: { x: 21, z: 39.5, title: "Лунное озеро", icon: "waves", angle: -1.86 },
  road: { x: 65, z: 20, angle: -Math.PI / 2, title: "К фермам", icon: "wind" },
  forest: {
    x: -11,
    z: 247,
    angle: Math.PI / 2,
    title: "Запретный лес",
    icon: "forest",
  },
  station: {
    x: 25.5,
    z: 89.4,
    title: "Станция",
    icon: "express",
    angle: Math.PI,
  },
  stones: {
    x: 0,
    z: 58.5,
    title: "Круг камней",
    icon: "crest",
    angle: Math.PI,
  },
  meadow: {
    x: 0,
    z: 265,
    title: "Дальние луга",
    icon: "meadow",
    angle: Math.PI,
  },
  pitch: {
    ...pitchEntry,
    title: "Квиддич",
    icon: "broom",
    angle: -Math.PI / 2,
  },
  crystals: { x: -52, z: -20, title: "Кристаллы", icon: "spark", angle: 0 },
  mill: { x: 53, z: -14, title: "Мельница", icon: "wind", angle: 0 },
} as const;
// Lead visitors along the west bank and the lit fork at the stone circle.
export const stationLane: [number, number][] = [
  [2, 44],
  [5, 51],
  [10, 56.5],
  [15, 59],
  [20, 65],
  [24.8, 77],
  [25.5, 89.4],
  [25.5, 91.35],
];

// The trail, the compass and the gap in the meadow grass share these bends.
// The first stretch runs straight through the stones and the middle arch.
export const forestFork = { x: 0, z: 246.5 };
export const meadowLane: Point[] = [
  { x: 0, z: 63 },
  { x: 0, z: 94 },
  { x: 0, z: 113 },
  pitchFork,
  { x: 1.5, z: 151 },
  { x: -3.2, z: 174 },
  { x: -2.6, z: 188 },
  { x: 1.9, z: 207 },
  { x: 2.7, z: 222 },
  { x: 0.4, z: 238 },
  forestFork,
  { x: 0.9, z: 256 },
  sites.meadow,
];

function meadowTurns(from: Point, goal: Point): Point[] {
  const toPitch = distance(goal, sites.pitch) < 1.5;
  const fromPitch = onPitch(from);
  if (toPitch && (from.z < pitchFork.z - 2 || from.z > pitch.z + 15)) {
    const approach = roadTurns(from, pitchFork);
    return [...approach, ...pitchPath];
  }
  if (
    fromPitch &&
    !toPitch &&
    (goal.z < pitchFork.z || goal.z > pitch.z + 15)
  ) {
    return [
      sites.pitch,
      ...pitchPath.slice().reverse(),
      ...roadTurns(pitchFork, goal),
    ];
  }
  return roadTurns(from, goal);
}

function roadTurns(from: Point, goal: Point): Point[] {
  const toForest = distance(goal, sites.forest) < 0.1;
  const toMeadow = distance(goal, sites.meadow) < 0.1;
  const atGate =
    from.x < -2 && from.x > -24 && Math.abs(from.z - forestFork.z) < 4;
  const returning = goal.z < meadowLane[0].z && from.z > southMeadow;
  if (!toForest && !toMeadow && !returning && distance(goal, pitchFork) > 0.1) {
    return [];
  }
  // Follow the road from the castle or while on the trail. Keep shortcuts
  // across the open fields and within the forest when choosing a nearby pin.
  if (from.z >= southMeadow && !atGate && Math.abs(from.x) > 7) {
    return [];
  }
  if (toForest && (atGate || (from.x < -2 && from.z > 227))) {
    return [];
  }
  const start = atGate ? forestFork.z : from.z;
  const end = toForest ? forestFork.z : goal.z;
  const ascending = start < end;
  const turns = meadowLane.filter(({ z }) =>
    ascending ? z > start + 0.6 && z < end : z < start - 0.6 && z > end,
  );
  if (!ascending) {
    turns.reverse();
  }
  if (atGate) {
    turns.unshift(forestFork);
  } else if (toForest && Math.abs(start - end) > 0.6) {
    turns.push(forestFork);
  }
  return turns;
}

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
  if (z > meadowStart) {
    return meadowHeight(x, z);
  }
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
// Signed distance along a radius, positive inside the same shoreline
// curve that is used to draw the lake in every season.
function shoreDistance(point: Point) {
  const x = (point.x - lakeShape.x) / lakeShape.radiusX;
  const z = (lakeShape.z - point.z) / lakeShape.radiusZ;
  if (Math.abs(x) > 1.14 || Math.abs(z) > 1.14) {
    return -Infinity;
  }
  return (shoreRadius(Math.atan2(z, x)) - Math.hypot(x, z)) * lakeShape.radiusZ;
}
export function onLake(point: Point) {
  return shoreDistance(point) > 0;
}
export const pier = { west: 13, east: 23.35, north: 36.95, south: 40.55 };
export function onPier({ x, z }: Point) {
  return x >= pier.west && x <= pier.east && z >= pier.north && z <= pier.south;
}

// Ease from wading to swimming at the bank and over the sides of the jetty.
export function immersion(point: Point) {
  const fromShore = shoreDistance(point);
  if (fromShore <= 0) {
    return 0;
  }
  const fromDeck = Math.hypot(
    Math.max(0, point.x - pier.east, pier.west - point.x),
    Math.max(0, point.z - pier.south, pier.north - point.z),
  );
  const t = Math.min(1, fromShore / 2.45, fromDeck / 1.24);
  return t * t * (3 - 2 * t);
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
    millDoor({ x, z }) ||
    (z < -17.9 && z > -29 && Math.abs(x) < 1.55) ||
    (Math.abs(x) > 12.5 && Math.abs(x) < 19 && Math.abs(z - 1.5) < 1.8)
  );
}

// The railway crosses the valley on a circular viaduct. Use the same
// stations for the piers, the walkable arches and flight clearance.
export const southMeadow = 74;
export const meadowStart = 180;
export const beyondRail = 255;
export const flightLimit = {
  west: -112,
  east: 112,
  north: -124,
  south: 82 + beyondRail,
};
export const railway = {
  radius: 210,
  centre: -106,
  span: 12,
  towerOffset: 4.32,
};

export function trackOffset(x: number, z: number) {
  return Math.hypot(x, z - railway.centre) - railway.radius;
}

function smooth(value: number) {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
}

// The ravine opens *before* the outer arches. Follow the rock face up
// to both tunnel mouths, then widen again towards the distant meadow.
export const ravineStart = 39;
export function valleyHalfWidth(z: number) {
  const approach = smooth((z - ravineStart) / (southMeadow - ravineStart));
  const meadow = smooth((z - 134) / 91);
  return 68 + 31 * approach + (flightLimit.east - 99) * meadow;
}

export function flightHalfWidth(z: number) {
  return Math.max(78, valleyHalfWidth(z));
}

// The terrain, walker, pets and griffins share one smooth height field.
// Ease into the existing plain at the track and back down at the tree line.
function meadowHeight(x: number, z: number) {
  const edge = Math.min(
    valleyHalfWidth(z) - Math.abs(x),
    flightLimit.south - z,
  );
  const fade = smooth((z - meadowStart) / 44) * smooth(edge / 27);
  const across = Math.cos(x * 0.059 + Math.sin(z * 0.043));
  const along = Math.cos((z - sites.meadow.z) * 0.07 + x * 0.027);
  const ripples = Math.sin(z * 0.115 - x * 0.098);
  return fade * (2.65 + 1.18 * across + 0.98 * along + 0.46 * ripples);
}

const pierCount = 22;
export const viaductPiers = Array.from({ length: pierCount }, (_, index) => {
  const section = index - (pierCount - 1) / 2;
  const station = section * railway.span;
  const angle = station / railway.radius;
  const sine = Math.sin(angle);
  const cosine = Math.cos(angle);
  const towerHeight =
    Math.abs(section) === 6.5 ? 24.56 : Math.abs(section) === 2.5 ? 22.64 : 0;
  return { station, sine, cosine, towerHeight };
});

const watchtowers = viaductPiers
  .filter((pier) => pier.towerHeight > 0)
  .map((pier) => ({
    x: (railway.radius - railway.towerOffset) * pier.sine,
    z: railway.centre + (railway.radius - railway.towerOffset) * pier.cosine,
    top: pier.towerHeight + 8.1,
  }));

function underArch(x: number, z: number, padding = 0) {
  if (z > railway.radius + railway.centre + 3) {
    return true;
  }
  // Resolve the nearest pier in its own rotated frame. The square base,
  // projecting buttress and round watchtower all touch the ground.
  const projected = z - railway.centre;
  const arc = railway.radius * Math.atan2(x, projected);
  const index = Math.floor(arc / railway.span) + viaductPiers.length / 2;
  const pier = viaductPiers[index];
  const across = Math.abs(x * pier.cosine - projected * pier.sine);
  const depth = x * pier.sine + projected * pier.cosine - railway.radius;
  if (across < 1.35 + padding && Math.abs(depth) < 2.51 + padding) {
    return false;
  }
  if (across < 0.86 + padding && Math.abs(depth + 2.27) < 0.67 + padding) {
    return false;
  }
  return (
    !pier.towerHeight ||
    Math.hypot(across, depth + railway.towerOffset) >= 2.46 + padding
  );
}

const gateHalfWidth = 2.88;
function outsideCastle(ax: number, z: number) {
  return z > 19.65 || (ax > 37 && z > -11) || (ax > 46 && z > -35) || ax > 58;
}

// The three interiors, the courtyard, stairs and grounds share the same coordinates.
export function onFloor(x: number, z: number) {
  const ax = Math.abs(x);
  if (ax > valleyHalfWidth(z) || z > flightLimit.south || z < -52) {
    return false;
  }
  // The wall below the two south-facing dormitories reaches the
  // last few metres of the grounds behind the castle.
  if (ax > 57.65 && z < -49.3) {
    return false;
  }
  if (z > southMeadow) {
    if (atStationWall(x, z)) {
      return false;
    }
    return underArch(x, z);
  }
  if (!canWalkMill(x, z)) {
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
  if (outsideCastle(ax, z)) {
    return true;
  }
  if (z > 17.75) {
    return ax < gateHalfWidth;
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

// At ground level walkers may pass under the high end of the stairway.
function atStationWall(x: number, z: number) {
  if (z < 91.23 || z > 96.46) {
    return false;
  }
  if (x >= 22.76 && x <= 28.26) {
    return true;
  }
  if (Math.abs(z - 94) > 1.93) {
    return false;
  }
  return (
    (x > 19.2 && x < 23) || Math.abs(x - 14) < 0.82 || Math.abs(x - 8) < 0.82
  );
}

export function canSummon(x: number, z: number) {
  if (nearGoal(x, z)) {
    return false;
  }
  if (x > -1 && x < 32 && z > 86 && z < 104) {
    return false;
  }
  // Walk underneath the viaduct, but leave enough sky to open both wings
  // before taking off. Allow a little more room for the watchtowers.
  if (
    z > southMeadow - 12 &&
    (Math.abs(trackOffset(x, z)) < 9 ||
      watchtowers.some((tower) => Math.hypot(x - tower.x, z - tower.z) < 10))
  ) {
    return false;
  }
  if (Math.hypot(x - millCentre.x, z - millCentre.z) < 6.5) {
    return false;
  }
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
  let towerLimit = 0;
  if (z > 51 && z < 135) {
    for (const tower of watchtowers) {
      const gap = Math.hypot(x - tower.x, z - tower.z);
      towerLimit = Math.max(towerLimit, tower.top + 5.2 - 0.74 * gap);
    }
  }
  return Math.max(
    z > meadowStart ? floorHeight(x, z) + 14 : 14,
    19 - Math.max(0, Math.abs(x - pitch.x) - 36, Math.abs(z - pitch.z) - 25),
    towerLimit,
    26 -
      Math.hypot(
        Math.max(0, Math.abs(x + 60) - 50),
        Math.max(0, Math.abs(z - 271) - 61),
      ) *
        0.85,
    28 - 0.6 * Math.hypot(Math.max(0, Math.abs(x - 14) - 12), z - 97),
    44 - spires * 0.94,
    // The outlying gables and pennants now reach both flight lanes.
    31 - 0.8 * Math.max(0, Math.abs(z + 55) - 6, Math.abs(ax - 68) - 11),
    36 - 0.8 * Math.max(0, Math.abs(z + 78) - 6, Math.abs(x + 68) - 11),
    // The ridge can now be crossed from behind the north gallery.
    14 + Math.min(30, Math.max(0, -z - 47) * 0.6),
    30 - facade * 0.85,
    23 - halls * 0.7,
    // Small spires over the round towers and both flanks of the gatehouse.
    29.7 - 0.77 * Math.hypot(ax - 26, z - 1.5),
    28.55 - 0.82 * Math.hypot(ax - 15.46, z - 17.92),
    // Cross above the engine and the last row of firs, even when approaching
    // backwards. Descend gradually onto the far side of the ridge.
    29 - 0.54 * Math.max(0, Math.abs(trackOffset(x, z) - 3) - 9),
    // Trees rise with the banks along the sides of the valley.
    16.4 - Math.max(0, 76 - ax) * 0.6,
    21 - Math.hypot(x - millCentre.x, z - millCentre.z) * 0.4,
  );
}

// A conservative rectangle containing every centre and all four 4.5 cm
// side probes. Only the central lane runs uninterrupted through the gate,
// station and arches. Elsewhere leave every doorway and pier to onFloor.
function openStrip(x: number, z: number, dx: number, dz: number) {
  const edge = 0.046;
  const north = z + Math.min(0, dz) - edge;
  const south = z + Math.max(0, dz) + edge;
  const left = x + Math.min(0, dx) - edge;
  const right = x + Math.max(0, dx) + edge;
  const extent = Math.max(-left, right);
  if (extent > 68 || north < -52 || south > flightLimit.south) {
    return false;
  }
  if (extent < gateHalfWidth && north > 0.38) {
    return true;
  }
  if (south > southMeadow) {
    return north > railway.radius + railway.centre + 3;
  }
  const cabin = left < -19 && right > -28 && north < 47 && south > 37;
  const mill =
    right >= millCentre.x - 4 &&
    left <= millCentre.x + 4 &&
    south >= millCentre.z - 4 &&
    north <= millCentre.z + 4;
  return !cabin && !mill && outsideCastle(Math.max(left, -right), north);
}

function snapped(point: Point) {
  return { x: Math.round(point.x * 2) / 2, z: Math.round(point.z * 2) / 2 };
}

function walkingGrid(free: (x: number, z: number, margin: number) => boolean) {
  // A half-metre grid fits the narrow passage under the clock. Keep
  // a blocked cell on every side so neighbours never wrap at the edges.
  const offsetX = flightLimit.east * 2 + 1;
  const offsetZ = 52 * 2 + 1;
  const width = 2 * offsetX + 1;
  const length = offsetZ + flightLimit.south * 2 + 2;
  const encode = (x: number, z: number) =>
    (Math.round(z * 2) + offsetZ) * width + Math.round(x * 2) + offsetX;
  const decode = (index: number) => ({
    x: ((index % width) - offsetX) / 2,
    z: (Math.floor(index / width) - offsetZ) / 2,
  });
  const walkable = new Int8Array(width * length);
  function open(index: number) {
    if (!walkable[index]) {
      const x = ((index % width) - offsetX) / 2;
      const z = (Math.floor(index / width) - offsetZ) / 2;
      // Two adjacent grid points can straddle the corner of a rotated
      // pier. Keep half a cell in reserve around each support.
      const clear =
        free(x, z, 0.34) && (z <= southMeadow || underArch(x, z, 0.25));
      walkable[index] = clear ? 1 : -1;
    }
    return walkable[index] > 0;
  }

  // The order decides which of two equally short paths to take. Store one
  // direction per cell and retain only two frontiers of the breadth-first search.
  const offsets = [1, -1, width, -width];
  const previous = new Uint8Array(walkable.length);
  let layer: number[] = [];
  let next: number[] = [];

  function search(start: number, end: number, goal: Point, remaining: number) {
    const limited = Number.isFinite(remaining);
    const column = end % width;
    const row = Math.floor(end / width);
    previous.fill(0);
    previous[start] = offsets.length + 1;
    layer[0] = start;
    let count = 1;
    let best = start;
    let closest = Infinity;
    while (count) {
      let found = 0;
      for (let i = 0; i < count; i++) {
        const here = layer[i];
        const x = here % width;
        const z = Math.floor(here / width);
        if (limited) {
          if (Math.abs(x - column) + Math.abs(z - row) > remaining) {
            continue;
          }
        } else {
          const gap =
            ((x - offsetX) / 2 - goal.x) ** 2 +
            ((z - offsetZ) / 2 - goal.z) ** 2;
          if (gap < closest) {
            closest = gap;
            best = here;
          }
        }
        if (here === end) {
          return limited ? end : best;
        }
        for (let direction = 0; direction < offsets.length; direction++) {
          const neighbour = here + offsets[direction];
          if (!previous[neighbour] && open(neighbour)) {
            previous[neighbour] = direction + 1;
            next[found++] = neighbour;
          }
        }
      }
      const swap = layer;
      layer = next;
      next = swap;
      count = found;
      remaining--;
    }
    return limited ? undefined : best;
  }

  return (from: Point, goal: Point) => {
    const start = encode(from.x, from.z);
    const end = encode(goal.x, goal.z);
    const shortest =
      Math.abs((start % width) - (end % width)) +
      Math.abs(Math.floor(start / width) - Math.floor(end / width));
    // First allow a four-metre detour. The Manhattan lower bound cannot
    // exclude a shorter path. For a larger detour, an unreachable cell or
    // a tie on a grid boundary, keep the full search and its nearest point.
    const cell = snapped(goal);
    const tie =
      Math.abs(cell.x - goal.x) === 0.25 || Math.abs(cell.z - goal.z) === 0.25;
    const direct = tie ? undefined : search(start, end, goal, shortest + 8);
    const best = direct ?? search(start, end, goal, Infinity)!;
    const path: Point[] = [];
    for (let i = best; i !== start; i -= offsets[previous[i] - 1]) {
      path.push(decode(i));
    }
    return path.reverse();
  };
}

export function pathways(obstacles: number[][]) {
  // Bucket the colliders once so walking and routing use identical tests.
  const bucketPadding = 2.6;
  const buckets = new Map<number, number[][]>();
  const hash = (x: number, z: number) =>
    Math.floor(x / 4) + 64 * Math.floor(z / 4);
  for (const obstacle of obstacles) {
    const [x, z, r] = obstacle;
    const reach = r + bucketPadding;
    for (let i = x - reach; i < x + reach + 4; i += 4) {
      for (let j = z - reach; j < z + reach + 4; j += 4) {
        const id = hash(i, j);
        const bucket = buckets.get(id) ?? [];
        bucket.push(obstacle);
        buckets.set(id, bucket);
      }
    }
  }
  function clearOfObstacles(
    x: number,
    z: number,
    margin: number,
    height: number,
  ) {
    const near = buckets.get(hash(x, z));
    if (!near) return true;
    for (let j = 0; j < near.length; j++) {
      const block = near[j];
      // The ground radius can be followed by pairs of height and radius.
      let radius = block[2];
      for (let i = 3; i < block.length && height > block[i]; i += 2) {
        radius = block[i + 1];
      }
      if (
        radius > 0 &&
        (block[0] - x) ** 2 + (block[1] - z) ** 2 < (radius + margin) ** 2
      ) {
        return false;
      }
    }
    return true;
  }
  function free(x: number, z: number, margin = 0.28, height = 0) {
    return onFloor(x, z) && clearOfObstacles(x, z, margin, height);
  }
  function clearLine(from: Point, to: Point, margin = 0.31) {
    const spacing = 0.07;
    const steps = Math.ceil(distance(from, to) / spacing);
    if (!steps) {
      return true;
    }
    const skip = 16;
    const spanX = ((to.x - from.x) * skip) / steps;
    const spanZ = ((to.z - from.z) * skip) / steps;
    // The inflated circle encloses all skipped samples and must fit the
    // bucket padding. A failed shortcut falls through to the exact probes.
    const reach = margin + (skip + 1) * spacing;
    const canSkip = margin >= 0 && reach <= bucketPadding;
    for (let i = 1; i <= steps; i++) {
      const u = i / steps;
      const x = from.x + (to.x - from.x) * u;
      const z = from.z + (to.z - from.z) * u;
      if (
        canSkip &&
        openStrip(x, z, spanX, spanZ) &&
        clearOfObstacles(x, z, reach, 0)
      ) {
        i += skip;
        continue;
      }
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
    // Approach the nearest clearing beyond the tracks, even when
    // the landing command arrives directly above an arch.
    const farSide = landing && trackOffset(position.x, position.z) > 0;
    for (let i = 0; i <= 100; i++) {
      const radius = i * 0.6;
      const count = Math.max(1, Math.ceil(radius * 5));
      for (let j = 0; j < count; j++) {
        const a = (j * 2 * Math.PI) / count;
        const x = position.x + radius * Math.cos(a);
        const z = position.z + radius * Math.sin(a);
        if (farSide && trackOffset(x, z) <= 0) {
          continue;
        }
        if (landing && (!canSummon(x, z) || onLake({ x, z }))) {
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

  let find: ReturnType<typeof walkingGrid> | undefined;
  // A diagonal shortcut technically fits through the arcade, but runs along
  // the lantern plinths and puts them between the camera and the player.
  function route(from: Point, destination: Point): Point[] {
    const goal = nearest(destination);
    const outer = { x: 0, z: -17.76 };
    const inner = { x: 0, z: -29.62 };
    const crosses = (outside: Point, inside: Point) =>
      outside.z > outer.z &&
      inside.z < inner.z &&
      Math.hypot(inside.x, inside.z + 37.4) < 8.26;
    const turns = meadowTurns(from, goal);
    if (turns.length) {
      const path: Point[] = [];
      let start = from;
      for (const turn of [...turns, goal]) {
        path.push(...between(start, turn));
        start = turn;
      }
      return path;
    }
    if (goal.z > meadowStart && from.z < southMeadow) {
      const arch = { x: 0, z: 113 };
      return [...route(from, arch), ...between(arch, goal)];
    }
    if (distance(goal, sites.station) < 0.2 && from.z < 56 && from.x < 14) {
      const road: Point[] = [];
      if (from.z < 31) {
        road.push({ x: 0, z: 32 });
      }
      for (const [x, z] of stationLane) {
        if (z > from.z + 1 && z < goal.z) {
          road.push({ x, z });
        }
      }
      const result: Point[] = [];
      for (const point of [...road, goal]) {
        result.push(...route(result.at(-1) ?? from, point));
      }
      return result;
    }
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
    find ??= walkingGrid(free);
    const path = find(from, goal);
    if (clearLine(path.at(-1) ?? snapped(from), goal)) {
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

  // Picking a destination and beginning the guided walk can request the
  // same route twice. Both the traveller and the companion consume points.
  let last: { from: Point; to: Point; points: Point[] } | undefined;
  function itinerary(from: Point, to: Point) {
    if (
      !last ||
      last.from.x !== from.x ||
      last.from.z !== from.z ||
      last.to.x !== to.x ||
      last.to.z !== to.z
    ) {
      last = {
        from: { x: from.x, z: from.z },
        to: { x: to.x, z: to.z },
        points: route(from, to),
      };
    }
    return last.points.map(({ x, z }) => ({ x, z }));
  }
  return { free, slide, clearLine, route: itinerary, nearest, dismount };
}
