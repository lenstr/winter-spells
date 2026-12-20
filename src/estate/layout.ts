import * as T from "three";
import { forestGate, forestObstacles } from "./forestPlan";
import {
  flightLimit,
  forestFork,
  meadowLane,
  stationLane,
  floorHeight,
  ravineStart,
  southMeadow,
  railway,
  trackOffset,
  valleyHalfWidth,
} from "../land";
import { randomSequence } from "../random";
import { pitchBlocks, pitchPath } from "../pitchPlan";

const tau = Math.PI * 2;

// One plan drives the tracks on the ground, lanterns and tree clearings.
function road(...points: [number, number][]) {
  const path = new T.CatmullRomCurve3(
    points.map(([x, z]) => new T.Vector3(x, 0, z)),
  );
  return path.getSpacedPoints(Math.ceil(path.getLength() / 0.6));
}

export const roads = [
  road([0, 18.8], [0, 26], [0, 34], [2, 44], [-1, 53], [0, 63]),
  road([0, 34], [-7, 35], [-14, 40], [-21, 42]),
  road([0, 34], [6, 35], [11, 40], [17, 42]),
  road(
    [-12, 38],
    [-22, 30],
    [-38, 29],
    [-48, 21],
    [-49, 5],
    [-55, -10],
    [-52, -25],
  ),
  road([8, 36], [19, 28], [37, 25], [48, 20], [55, 6], [50, -9], [53, -22]),
  road([-47, 22], [-49, 37], [-41, 52], [-23, 58], [-12, 64], [0, 63]),
  road([48, 20], [52, 33], [54, 46], [42, 59], [27, 62], [15, 59], [0, 63]),
  road(...stationLane),
  road([48, 20], [56, 20], [64, 20], [70, 20]),
];

// Unlike the flat castle lanes, these climb with the meadow and span
// two different ground textures. Keep them out of the courtyard lights.
export const meadowRoads = [
  road(...meadowLane.map(({ x, z }): [number, number] => [x, z])),
  road([forestFork.x, forestFork.z], [-5, 247], [forestGate.x, forestGate.z]),
  road(...pitchPath.map(({ x, z }): [number, number] => [x, z])),
];
export const trailSigns = [
  { x: -3.72, z: 79, destination: "forest", turn: 0 },
  { x: -3.72, z: forestFork.z - 3.7, destination: "forest", turn: -1 },
  { x: 6.22, z: 135.4, destination: "pitch", turn: 1 },
] as const;

export function onMeadowRoad(x: number, z: number) {
  if (x < -18 || x > 19 || z > meadowLane.at(-1)!.z + 2) {
    return false;
  }
  return meadowRoads.some((road) =>
    road.some((point) => (point.x - x) ** 2 + (point.z - z) ** 2 < 2.15 ** 2),
  );
}

export function border(x: number, z: number) {
  return Math.max(Math.abs(x) - 68, Math.abs(z - 11) - 63);
}

// A one-cell shoulder keeps even the interpolated terrain under the
// outermost footsteps at the valley's floor height. Retain the mountain
// ridges outside the meadow and the tunnel portals at each end of the line.
export function elevation(x: number, z: number) {
  if (z <= ravineStart) {
    const natural = mountainHeight(x, z);
    if (x < 68) {
      return natural;
    }
    const cut = 1 - T.MathUtils.smoothstep(Math.abs(z - 20), 10, 23);
    return T.MathUtils.lerp(natural, -0.09, cut);
  }
  const outside = Math.max(
    Math.abs(x) - valleyHalfWidth(z),
    z - flightLimit.south,
  );
  if (outside <= 1.8) {
    return floorHeight(x, z) - 0.04;
  }
  // The cut must close before the train enters the mountain. The wider
  // shoulder on the bend accommodates both corners of a terrain cell.
  const bend = 1 - T.MathUtils.smoothstep(z, southMeadow - 9, southMeadow);
  const shoulder = 1.8 + 1.12 * bend;
  const rise = 9 + 18 * T.MathUtils.smoothstep(Math.abs(z - 73), 10, 52);
  const slope = T.MathUtils.smoothstep(outside, shoulder, rise);
  const approach = T.MathUtils.smoothstep(z, ravineStart, ravineStart + 10);
  return T.MathUtils.lerp(mountainHeight(x, z), -0.04, approach * (1 - slope));
}

function mountainHeight(x: number, z: number) {
  const d = Math.max(0, border(x, z));
  if (d < 1) {
    return -0.04;
  }
  const shoulder = T.MathUtils.smoothstep(d, 1, 29);
  const peaks = T.MathUtils.smoothstep(d, 20, 69);
  const angle = Math.atan2(z - 11, x);
  const ridge =
    Math.sin(x * 0.075 + z * 0.039) * Math.cos(z * 0.092 - x * 0.033);
  const foothills = 4.2 + 2.6 * ridge + Math.cos(x * 0.21 - z * 0.17);
  const crest = 1 - Math.abs(Math.sin(angle * 7 + 1.23 * ridge));
  const strata = Math.sin(x * 0.29 + z * 0.21) * Math.sin(z * 0.27 - x * 0.17);
  const fold = 1 - Math.abs(Math.sin(29 * angle + 0.037 * d + strata * 0.26));
  const scree = Math.sin(x * 0.91 + z * 0.37) * Math.sin(z * 1.17 - x * 0.29);
  const summit =
    9 +
    Math.cos(5 * angle) * 3 +
    ridge * 5 +
    12 * crest ** 1.8 +
    strata * 2.05 +
    fold ** 2 * 5.2 +
    scree * 0.93;
  const mountain = -0.04 + shoulder * foothills + peaks * summit;
  if (z < -52) {
    // The full school now reaches the northern court. The ridge rises
    // beyond its last classroom and blends back into the side valleys.
    const edge = Math.max(Math.abs(x) - 42, -z - 105);
    return T.MathUtils.lerp(
      -0.04,
      mountain,
      T.MathUtils.smoothstep(edge, 0, 27),
    );
  }
  if (Math.abs(x) < 86 || z < 28) {
    return mountain;
  }
  // Railway cut at both ends of the high viaduct. The ridge hides the
  // carriages beyond each stone portal, including from the highest flight.
  const approach = Math.abs(Math.atan2(x, z - railway.centre)) * railway.radius;
  const fromTrack = Math.abs(trackOffset(x, z));
  const taper = 1 - T.MathUtils.smoothstep(fromTrack, 7, 23);
  const cut = T.MathUtils.smoothstep(approach, 99, 113.8);
  const portal = 15.7 + 1.55 * Math.cos(0.65 * z) + 1.08 * strata;
  const ridgeHeight =
    portal +
    (16 + 4 * ridge + 2.35 * fold) *
      T.MathUtils.smoothstep(approach, 115.9, 123.3);
  return T.MathUtils.lerp(mountain, ridgeHeight, taper * cut);
}

export const stones = Array.from({ length: 10 }, (_, i) => {
  const a = ((i + 0.5) * tau) / 10;
  return [6.8 * Math.sin(a), 63 + 6.8 * Math.cos(a), 0.83];
});
export const crystals = [
  [-56, -30, 2.1],
  [-51, -32, 1.6],
  [-47, -28, 1.7],
  [-59, -23, 1.9],
  [-55, -20, 1.1],
  [-46, -21, 0.92],
];

const clearings = [
  [-24, 42, 9.5],
  [-18, 42, 5],
  [53, -25, 8],
  [53, -12, 4],
  [-52, -25, 9],
  [0, 63, 9],
  [3, 25, 5],
  [0, 31, 5],
];

function nearLandmark(x: number, z: number, pad: number) {
  if (Math.abs(x) < 37 + pad && z < 19 + pad && z > -52 - pad) {
    return true;
  }
  if (Math.hypot((x - 30) / 16, (z - 42) / 12) < 1.04 + pad / 12) {
    return true;
  }
  return clearings.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r + pad);
}

function lightRoads() {
  const lamps: number[][] = [];
  for (const route of roads) {
    for (let i = 5; i < route.length - 1; i += 15) {
      const spot = route[i];
      const tangent = route[i + 1].clone().sub(spot).normalize();
      const side = i % 2 ? 2.44 : -2.44;
      const x = spot.x + side * tangent.z;
      const z = spot.z - side * tangent.x;
      if (nearLandmark(x, z, 0.25)) {
        continue;
      }
      if (lamps.every(([lx, lz]) => Math.hypot(lx - x, lz - z) > 5)) {
        lamps.push([x, z, 0.39]);
      }
    }
  }
  return lamps;
}

export const lamps = lightRoads();

function woodland() {
  const rand = randomSequence(688234);
  const trees: number[][] = [];
  const trail = roads.flat();
  for (let i = 0; i < 290; i++) {
    const x = (rand() - 0.5) * 136;
    const z = rand() * 126 - 52;
    const h = 3.7 + rand() * 8.3;
    const spread = h * 0.2;
    const underSpires = Math.abs(x) < 58 && z < -34;
    if (underSpires || nearLandmark(x, z, spread)) {
      continue;
    }
    const blocked = trail.some(
      (p) => Math.hypot(p.x - x, p.z - z) < 2.6 + spread,
    );
    if (
      !blocked &&
      trees.every(([a, b]) => Math.hypot(x - a, z - b) > spread + 0.7)
    ) {
      trees.push([x, z, h]);
    }
  }
  // These used to be distant silhouettes. Keep a clear sightline from
  // the circle to the middle arch and give the other trees solid trunks.
  for (let i = 0; i < 75; i++) {
    const x = (rand() - 0.5) * 131;
    const z = southMeadow + 1 + rand() * 18;
    const height = 4.7 + rand() * 5.7;
    if ((x > 1 && x < 33 && z > 80) || (x > 18 && x < 30)) {
      continue;
    }
    if (Math.abs(x) < 6.5 || trackOffset(x, z) > -12) {
      continue;
    }
    if (trees.every(([tx, tz]) => Math.hypot(tx - x, tz - z) > 5.5)) {
      trees.push([x, z, height]);
    }
  }
  return trees;
}

export const trees = woodland();
export const estateBlocks: number[][] = [
  ...pitchBlocks,
  ...forestObstacles,
  ...trailSigns.map(({ x, z }) => [x, z, 0.22, floorHeight(x, z) + 3.75, 0]),
  ...stones,
  [2.77, 51.25, 0.24],
  ...crystals,
  ...lamps,
  ...trees.map(([x, z, h]) => [x, z, h * 0.112]),
];
