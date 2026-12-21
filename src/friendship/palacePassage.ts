import { MathUtils } from "three";
import type { Point } from "../land";
import {
  backZ,
  doorRadius,
  gateZ,
  innerGateZ,
  palaceHalfWidth,
  rearAxis,
  rearRadius,
  sides,
  type Wall,
} from "./kingdomPlan";
import { wingInside } from "./wingPlan";

export const floorLevel = -6.6;

// Frame the interior gradually as the visitor crosses the threshold.
export function footing(point: Point) {
  if (wingInside(point)) {
    return 1;
  }
  if (Math.abs(point.x) > palaceHalfWidth) {
    return 0;
  }
  const inset = Math.min(gateZ - point.z, point.z - backZ);
  return MathUtils.smootherstep(inset, 0, 3.2);
}

class Portal {
  private progress = 0;
  private active = false;
  readonly leaves: Wall[];

  constructor(
    readonly z: number,
    readonly x = 0,
    readonly radius = doorRadius,
  ) {
    this.leaves = sides.map((side) => ({
      x: x + (side * radius) / 2,
      z,
      width: radius,
      depth: 0.32,
    }));
  }

  get amount() {
    return MathUtils.smoothstep(this.progress, 0, 1);
  }

  update(point: Point, dt: number) {
    const span = Math.abs(point.x - this.x);
    const gap = Math.abs(this.z - point.z);
    // Keep an open doorway clear for the camera behind the player. A
    // narrower approach range prevents opening the doors from a side room.
    if (span < this.radius + 1 && gap < 4.65) {
      this.active = true;
    } else if (span > this.radius + 2.4 || gap > 6.3) {
      this.active = false;
    }
    const change = this.active ? dt / 0.68 : -dt / 1.08;
    this.progress = MathUtils.clamp(this.progress + change, 0, 1);
    const center = this.radius * 0.5 + this.amount * (this.radius + 0.04);
    this.leaves[0].x = this.x - center;
    this.leaves[1].x = this.x + center;
  }
}

export function palacePassage() {
  const portals = [
    new Portal(gateZ),
    new Portal(innerGateZ),
    ...sides.map((side) => new Portal(backZ, side * rearAxis, rearRadius)),
  ];
  return {
    portals,
    doors: portals.flatMap((portal) => portal.leaves),
    update(point: Point, dt: number) {
      for (const portal of portals) {
        portal.update(point, dt);
      }
    },
  };
}

export type Passage = ReturnType<typeof palacePassage>;
