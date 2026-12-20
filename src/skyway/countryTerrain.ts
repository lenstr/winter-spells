import { MathUtils } from "three";
import {
  columns,
  rows,
  terrainWidth,
  terrainDepth,
  northBank,
} from "../estate/terrainGrid";
import { elevation } from "../estate/layout";
import { clearingEdge } from "./farmPlan";
import {
  channel,
  countryLane,
  roadAt,
  farmSites,
  meadowTown,
  port,
} from "./road";

const { smoothstep, lerp } = MathUtils;
const { sin, cos, abs } = Math;
export const spacing = 3;
export const west = 96;

export function townDistance(x: number, z: number) {
  const alpine = Math.max(abs(x - meadowTown) - 65, abs(z + 32) - 56);
  const quay = Math.max(abs(x - port) - 56, abs(z + 6.5) - 22);
  return Math.min(alpine, quay);
}

function basin(x: number, z: number, water: ReturnType<typeof channel>) {
  const bank = Math.max(water.low - z, z - water.high);
  const shore = smoothstep(bank, -5, 6);
  const valley = smoothstep(bank, 5, 72);
  const peaks = smoothstep(abs(z - 4), 96, 228);
  const folds = sin(x * 0.04 + z * 0.018) * cos(z * 0.047 - x * 0.015);
  const rib = 1 - abs(sin(x * 0.031 + z * 0.016 + folds));
  const rough = cos(x * 0.19 - z * 0.08) * sin(z * 0.171 + x * 0.093);
  const hills = 8 + folds * 6 + rib ** 3 * 8 + rough * 1.8;
  const mountains = peaks * (17 + 27 * rib ** 2 + 5.2 * rough);
  const land = water.level + 1.15 + valley * (hills + mountains) + rough * 0.35;
  const riverbed = lerp(water.level - 1.33, land, shore);
  const skirt = smoothstep(townDistance(x, z), 0, 21);
  const y = lerp(-0.77, riverbed, skirt);
  if (x >= 201) {
    return y;
  }
  // Overlap the last strip of the estate, then descend on its east side.
  // Never raise the walkable portion of the southern meadow.
  const edge = elevation(Math.min(x, 157), z);
  const overlap = edge - 7 * (1 - smoothstep(x, 151, 158));
  return lerp(overlap, y, smoothstep(x, 159, 201));
}

export function terrainColumn(x: number) {
  const road = countryLane(x) ? roadAt(x) : undefined;
  const farm = farmSites.find((site) => abs(site.x - x) < 61);
  return { x, water: channel(x), road, farm };
}

type Column = ReturnType<typeof terrainColumn>;

export function terrainVertex(
  { x, water, road, farm }: Column,
  z: number,
  edge = farm ? clearingEdge(farm, x, z) : Infinity,
) {
  const bank = Math.max(water.low - z, z - water.high);
  const natural = basin(x, z, water);
  // Include a full grid cell beyond the last foot of every building.
  const cultivated = (1 - smoothstep(edge, 0, 20)) * smoothstep(bank, 0, 4);
  const field = farm ? lerp(natural, farm.y, cultivated) : natural;
  if (!road) {
    return field;
  }
  // Carve only the passing trail through each ridge. At the river
  // retain the channel below the bridge and taper the embankments.
  const shoulder = 1 - smoothstep(abs(road.z - z), 10, 19);
  const level = road.y - 0.085;
  const bed = road.bridge && bank < 3 ? Math.min(field, level) : level;
  return lerp(field, bed, shoulder * (1 - smoothstep(x, 1742, 1748)));
}

// Sample the same triangles that are rendered by gridIndex. Evaluating
// the raw height function on a 3 m cell would leave the boots floating
// on ridges and sink them into the shoulder of a bridge.
const slices = new Map<number, Column>();
const heights = new Map<number, number>();
function vertexHeight(x: number, z: number) {
  const key = x * 1024 + z;
  let height = heights.get(key);
  if (height === undefined) {
    let slice = slices.get(x);
    if (!slice) {
      slice = terrainColumn(x);
      slices.set(x, slice);
    }
    height = Math.fround(terrainVertex(slice, z));
    heights.set(key, height);
  }
  return height;
}

function triangle(
  u: number,
  v: number,
  right: number,
  bottom: number,
  corner: number,
) {
  return u + v <= 1
    ? right * u + bottom * v + corner * (1 - u - v)
    : right * (1 - v) + bottom * (1 - u) + corner * (u + v - 1);
}

const estateGrid = new Map<number, number>();
function estateVertex(col: number, row: number) {
  const key = row * (columns + 1) + col;
  let height = estateGrid.get(key);
  if (height === undefined) {
    const x = (col * terrainWidth) / columns - terrainWidth / 2;
    const z = (row * terrainDepth) / rows + northBank;
    height = Math.fround(elevation(x, z));
    estateGrid.set(key, height);
  }
  return height;
}

function estateHeight(x: number, z: number) {
  const col = ((x + terrainWidth / 2) * columns) / terrainWidth;
  const row = ((z - northBank) * rows) / terrainDepth;
  const left = Math.min(Math.floor(col), columns - 1);
  const top = Math.floor(row);
  const u = col - left;
  const v = row - top;
  const corner =
    u + v <= 1 ? estateVertex(left, top) : estateVertex(left + 1, top + 1);
  return triangle(
    u,
    v,
    estateVertex(left + 1, top),
    estateVertex(left, top + 1),
    corner,
  );
}

export function groundHeight(x: number, z: number) {
  if (x < west) {
    return estateHeight(x, z);
  }
  const left = Math.floor(x / spacing) * spacing;
  const top = Math.floor(z / spacing) * spacing;
  const u = (x - left) / spacing;
  const v = (z - top) / spacing;
  const corner =
    u + v <= 1
      ? vertexHeight(left, top)
      : vertexHeight(left + spacing, top + spacing);
  const height = triangle(
    u,
    v,
    vertexHeight(left + spacing, top),
    vertexHeight(left, top + spacing),
    corner,
  );
  return x <= terrainWidth / 2 ? Math.max(estateHeight(x, z), height) : height;
}

// The same immutable tree cell may be drawn by two views. A cell can
// contain only its own sapling; never duplicate trunks between cameras.
const trunks = new Map<
  number,
  { x: number; z: number; radius: number; height: number }
>();
export function registerTree(
  x: number,
  z: number,
  width: number,
  height: number,
) {
  if (Math.abs(z) <= 120) {
    const key = Math.round(x / spacing) * 1024 + Math.round(z / spacing);
    trunks.set(key, { x, z, height, radius: 0.045 * width });
  }
}

export function touchesTree(
  x: number,
  z: number,
  padding: number,
  altitude: number,
) {
  const left = Math.round(x / spacing);
  const top = Math.round(z / spacing);
  for (let col = left - 1; col <= left + 1; col++) {
    for (let row = top - 1; row <= top + 1; row++) {
      const tree = trunks.get(col * 1024 + row);
      if (
        tree &&
        altitude < tree.height &&
        (tree.x - x) ** 2 + (tree.z - z) ** 2 < (tree.radius + padding) ** 2
      ) {
        return true;
      }
    }
  }
  return false;
}
