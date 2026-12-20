import { MathUtils } from "three";
import type { Point } from "../land";
import { approach } from "./approach";
import { groundHeight, touchesTree } from "./countryTerrain";
import { farmObstacle, yardAt } from "./farmPlan";
import { passObstacle } from "./pass";
import {
  channel,
  countryLane,
  gates,
  meadowTown,
  roadAt,
  signPosts,
} from "./road";

const { abs, sin, cos } = Math;
const { smoothstep } = MathUtils;
const walkerRadius = 0.3;
const deckWidth = 1.94;
export const passWidth = 9;

// The trail and painted garden are laid over, not carved into, the
// triangles. The road surface itself is the floor of a bridge.
export function countryHeight(x: number, z: number) {
  const lane = roadAt(x);
  const gap = abs(z - lane.z);
  if (gap <= deckWidth) {
    return lane.y;
  }
  const yard = yardAt(x, z);
  const ground = groundHeight(x, z);
  if (yard && abs(x - yard.x) < 512 / 12 && abs(z - yard.z) < 256 / 12) {
    return Math.max(ground, yard.y + 0.031);
  }
  return ground + 0.04;
}

function obstructed(x: number, z: number, margin: number, height: number) {
  const yard = yardAt(x, z);
  if (yard && farmObstacle(yard, x, z, margin, height)) {
    return true;
  }
  if (height < 3.8) {
    for (const sign of signPosts) {
      if ((x - sign.x) ** 2 + (z - sign.z) ** 2 < (margin + 0.2) ** 2) {
        return true;
      }
    }
  }
  return (
    (x >= 80 && x <= 193 && passObstacle(x, z, margin, height)) ||
    touchesTree(x, z, margin, height)
  );
}

export function countryBlocks(p: Point & { y: number }) {
  const lane = roadAt(p.x);
  // A low camera can cross a parapet while following a steep bend.
  if (
    lane.bridge &&
    abs(abs(p.z - lane.z) - deckWidth) < 0.44 &&
    p.y < lane.y + 2.66
  ) {
    return true;
  }
  const altitude = p.y - countryHeight(p.x, p.z);
  return altitude < 0.18 || obstructed(p.x, p.z, 0.17, altitude);
}

function dryGround(x: number, z: number, margin: number) {
  if (x < 171) {
    return true;
  }
  const water = channel(x);
  if (z < water.low - 7 || z > water.high + 7) {
    return true;
  }
  return groundHeight(x, z) > water.level + 0.1 * margin;
}

function gentleSlope(x: number, z: number, margin: number) {
  const reach = Math.max(0.35, margin);
  const dx = groundHeight(x + reach, z) - groundHeight(x - reach, z);
  const dz = groundHeight(x, z + reach) - groundHeight(x, z - reach);
  const limit = margin > 0.7 ? 0.43 : 1.12;
  return dx * dx + dz * dz < (2 * reach * limit) ** 2;
}

export function countryFree(p: Point, margin = walkerRadius) {
  const { x, z } = p;
  if (x < gates.castle.x || !countryLane(x) || z < -104 || z > 116) {
    return false;
  }
  const lane = roadAt(x);
  const gap = abs(z - lane.z);
  if (gap + margin <= 1.32) {
    return true;
  }
  // The cut opens out onto the grassland. Keep the railway on the other
  // side of the ridge in the castle's own movement and camera system.
  if (
    x < 190 &&
    abs(z - 20) >
      passWidth + 4 * smoothstep(x, 78, 120) + 115 * smoothstep(x, 156, 190)
  ) {
    return false;
  }
  // The houses behind the gates at the flower town extend beyond
  // its picket fence. Leave the approach to both arches open.
  if (
    abs(x - meadowTown) < 64 + margin &&
    z > -76 &&
    z < 14 &&
    gap + margin > 2.85
  ) {
    return false;
  }
  if (lane.bridge && gap < deckWidth + margin) {
    return gap <= deckWidth - margin;
  }
  if (obstructed(x, z, margin, 0)) {
    return false;
  }
  if (gap <= deckWidth) {
    return true;
  }
  // At a bridge end the last cell of the cut bank can be well below
  // the deck. Approach the verge where both surfaces actually meet.
  if (
    gap < deckWidth + 0.8 + margin &&
    abs(groundHeight(x, z) - lane.y) > 0.42
  ) {
    return false;
  }
  return dryGround(x, z, margin) && gentleSlope(x, z, margin);
}

// Walk small substeps, even on a slow frame. Try the free axis at a
// wall instead of clamping the player back to the middle of the trail.
export function countrySlide(pos: Point, next: Point) {
  const steps = Math.ceil(Math.hypot(next.x - pos.x, next.z - pos.z) / 0.21);
  if (!steps) {
    return;
  }
  const dx = (next.x - pos.x) / steps;
  const dz = (next.z - pos.z) / steps;
  let { x, z } = pos;
  for (let i = 0; i < steps; i++) {
    if (countryFree({ x: x + dx, z: z + dz })) {
      x += dx;
      z += dz;
    } else if (dx && countryFree({ x: x + dx, z })) {
      x += dx;
    } else if (dz && countryFree({ x, z: z + dz })) {
      z += dz;
    } else {
      break;
    }
  }
  next.x = x;
  next.z = z;
}

// Try the side facing the rider first, then the opposite flank and
// finally the trail direction. Never step through a fence or a trunk.
export function countryDismount(p: Point, yaw: number): Point {
  for (const angle of [
    0,
    Math.PI,
    -Math.PI / 2,
    Math.PI / 2,
    -Math.PI / 4,
    Math.PI / 4,
    (-3 * Math.PI) / 4,
    (3 * Math.PI) / 4,
  ]) {
    const dx = -cos(yaw + angle) * 1.54;
    const dz = sin(yaw + angle) * 1.54;
    const point = { x: p.x + dx, z: p.z + dz };
    if (
      countryFree(point) &&
      countryFree({ x: p.x + dx / 2, z: p.z + dz / 2 })
    ) {
      return point;
    }
  }
  return { x: p.x, z: p.z };
}

function safeForWings(p: Point) {
  const { x, z } = p;
  const lane = roadAt(x);
  if (lane.bridge && abs(z - lane.z) < 4) {
    return false;
  }
  if (!countryFree(p, 1.28)) {
    return false;
  }
  const ground = countryHeight(x, z);
  for (const [dx, dz] of [
    [1.12, 0],
    [-1.12, 0],
    [0, 1.12],
    [0, -1.12],
  ]) {
    const foot = { x: x + dx, z: z + dz };
    if (
      !countryFree(foot) ||
      abs(countryHeight(foot.x, foot.z) - ground) > 0.7
    ) {
      return false;
    }
  }
  return true;
}

// A narrow bridge or an isolated patch of dry grass may have no walkable
// exit. Look along this stretch of the road for a firm approach instead.
function clearShoulder(p: Point) {
  const firstLeg = p.x <= gates.west.x;
  const start = firstLeg ? gates.castle.x : gates.east.x;
  const end = firstLeg ? gates.west.x : gates.harbour.x;
  for (let distance = 0; distance <= end - start; distance++) {
    for (const x of [p.x - distance, p.x + distance]) {
      if (x < start || x > end) {
        continue;
      }
      const lane = roadAt(x);
      if (!lane.bridge && safeForWings({ x, z: lane.z })) {
        return { x, z: lane.z };
      }
    }
  }
}

export function countryLanding(p: Point): Point | undefined {
  if (p.x < gates.castle.x || !countryLane(p.x)) {
    return;
  }
  if (safeForWings(p) && approach(p, countryFree)) {
    return { x: p.x, z: p.z };
  }
  // Rings avoid snapping to the opposite bank when a grass verge is
  // available right beside the rider. Only search when landing is requested.
  let attempts = 0;
  for (
    let radius = 0.75;
    radius <= 128;
    radius += radius < 5 ? 0.75 : radius < 36 ? 1.5 : 4
  ) {
    const steps = Math.min(128, Math.ceil((2 * Math.PI * radius) / 1.3));
    for (let i = 0; i < steps; i++) {
      const angle = (2 * Math.PI * i) / steps;
      const spot = {
        x: p.x + cos(angle) * radius,
        z: p.z + sin(angle) * radius,
      };
      if (safeForWings(spot)) {
        if (approach(spot, countryFree)) {
          return spot;
        }
        attempts++;
        if (attempts >= 3) {
          return clearShoulder(p);
        }
      }
    }
  }
  return clearShoulder(p);
}
