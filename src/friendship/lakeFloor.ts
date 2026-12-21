import { MathUtils } from "three";
import type { Point } from "../land";
import {
  backZ,
  frontLanding,
  frontSteps,
  frontTread,
  gateZ,
  palaceHalfWidth,
  rearAxis,
  rearLanding,
  rearRun,
  rearWidth,
  stepRadius,
} from "./kingdomPlan";
import { wingInside } from "./wingPlan";
import { floorLevel } from "./palacePassage";

export const seabed = -10.5;
export const sandLevel = seabed + 0.06;
export const waterline = 19;
export const rearSteps = 12;

// The feet follow a continuous ramp through the step noses. Snapping to
// individual treads would also move the chase camera on every footfall.
export function lakeFloor(point: Point) {
  const x = Math.abs(point.x);
  const z = point.z;
  if (wingInside(point) || (x <= palaceHalfWidth && z >= backZ && z <= gateZ)) {
    return floorLevel;
  }
  if (z > gateZ) {
    const step = Math.max(0, (z - frontLanding) / frontTread + 0.5);
    if (step < frontSteps && x <= stepRadius(Math.ceil(step))) {
      return MathUtils.lerp(floorLevel, sandLevel, step / frontSteps);
    }
  }
  if (z < backZ && Math.abs(x - rearAxis) <= rearWidth / 2) {
    const downhill = MathUtils.clamp((rearLanding - z) / rearRun, 0, 1);
    return MathUtils.lerp(floorLevel, sandLevel, downhill);
  }
  return sandLevel;
}

export function strokeBlend(previous: number, swimming: boolean, dt: number) {
  const goal = swimming ? 1 : 0;
  const amount = MathUtils.damp(previous, goal, 7.5, dt);
  return Math.abs(amount - goal) < 0.002 ? goal : amount;
}
