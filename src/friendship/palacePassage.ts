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
import { divider, shellAxis, wingCrossings, wingInside } from "./wingPlan";
import { PalaceWatch } from "./palaceWatch";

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

  update(point: Point, dt: number, unlocked: boolean) {
    const span = Math.abs(point.x - this.x);
    const gap = Math.abs(this.z - point.z);
    // Keep an open doorway clear for the camera behind the player. A
    // narrower approach range prevents opening the doors from a side room.
    if (!unlocked) {
      this.active = false;
    } else if (span < this.radius + 1 && gap < 4.65) {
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

// Recessed shell panels and grilles slide down into the stone plinth.
class Hatch {
  private progress = 0;
  readonly wall: Wall;

  constructor(
    readonly side: number,
    readonly z: number,
    readonly royal: boolean,
  ) {
    this.wall = {
      x: side * (royal ? palaceHalfWidth : shellAxis),
      z,
      width: royal ? 0.32 : divider - palaceHalfWidth,
      depth: royal ? 3.9 : 0.39,
    };
  }

  get amount() {
    return MathUtils.smoothstep(this.progress, 0, 1);
  }

  update(point: Point, dt: number, unlocked: boolean) {
    const span = Math.abs(point.x - this.wall.x);
    const gap = Math.abs(this.z - point.z);
    const threshold = this.progress > 0 ? 1.65 : 1.21;
    const open = this.royal
      ? unlocked
      : span <= threshold && gap < 2.12 + this.progress * 2.2;
    this.progress = MathUtils.clamp(
      this.progress + (open ? dt / 0.54 : -dt / 1.15),
      0,
      1,
    );
  }
}

export function palacePassage(watch?: PalaceWatch) {
  const portals = [
    new Portal(gateZ),
    new Portal(innerGateZ),
    ...sides.map((side) => new Portal(backZ, side * rearAxis, rearRadius)),
  ];
  const hatches = sides.flatMap((side) => [
    new Hatch(side, -11.15, true),
    ...wingCrossings.map((z) => new Hatch(side, z, false)),
  ]);
  const leaves = portals.flatMap((portal) => portal.leaves);
  const doors = [...leaves, ...hatches.map((hatch) => hatch.wall)];
  return {
    portals,
    hatches,
    doors,
    watch,
    update(point: Point, dt: number) {
      const unlocked = watch?.granted ?? true;
      for (const portal of portals) {
        portal.update(point, dt, portal.z === gateZ || unlocked);
      }
      doors.length = leaves.length;
      for (const hatch of hatches) {
        hatch.update(point, dt, unlocked);
        if (hatch.amount < 0.98) {
          doors.push(hatch.wall);
        }
      }
    },
  };
}

export type Passage = ReturnType<typeof palacePassage>;
