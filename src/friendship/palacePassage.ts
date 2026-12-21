import { MathUtils } from "three";
import type { Point } from "../land";
import {
  backZ,
  doorRadius,
  gateZ,
  innerGateZ,
  palaceHalfWidth,
  sides,
  type Wall,
} from "./kingdomPlan";

export const floorLevel = -6.6;

// The spell in each threshold settles the swimmer gently onto the tiles.
// The two arches behind the throne release the spell in the other direction.
export function footing(point: Point) {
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

  constructor(readonly z: number) {
    this.leaves = sides.map((side) => ({
      x: (side * doorRadius) / 2,
      z,
      width: doorRadius,
      depth: 0.32,
    }));
  }

  get amount() {
    return MathUtils.smoothstep(this.progress, 0, 1);
  }

  update(point: Point, dt: number) {
    const span = Math.abs(point.x);
    const gap = Math.abs(this.z - point.z);
    // Keep an open doorway clear for the camera behind the player. A
    // narrower approach range prevents opening the doors from a side room.
    if (span < 3.2 && gap < 4.65) {
      this.active = true;
    } else if (span > 4.6 || gap > 6.3) {
      this.active = false;
    }
    const change = this.active ? dt / 0.68 : -dt / 1.08;
    this.progress = MathUtils.clamp(this.progress + change, 0, 1);
    const center = doorRadius * 0.5 + this.amount * (doorRadius + 0.04);
    this.leaves[0].x = -center;
    this.leaves[1].x = center;
  }
}

export function palacePassage() {
  const entrance = new Portal(gateZ);
  const inner = new Portal(innerGateZ);
  return {
    portals: [entrance, inner],
    doors: [...entrance.leaves, ...inner.leaves],
    update(point: Point, dt: number) {
      entrance.update(point, dt);
      inner.update(point, dt);
    },
  };
}

export type Passage = ReturnType<typeof palacePassage>;
