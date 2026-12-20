import { MathUtils } from "three";
import { distance, immersion, pier, sites, type Point } from "../land";

const { clamp, smoothstep } = MathUtils;

// The nose of the jetty is reached by walking straight ahead on arrival.
// Keep the cut away from Tim and the mooring post in the same position.
const approach = sites.lake;
const jettySeat = { x: approach.x, z: pier.south };
export const moonPool = {
  x: approach.x - 4.7 * Math.sin(approach.angle),
  z: approach.z - 4.7 * Math.cos(approach.angle),
  radius: 2.08,
};

export class Dive {
  private amulet = false;
  private winter = false;
  private descending = false;
  private progress = 0;
  private exit?: Point;

  get diving() {
    return this.descending;
  }

  get amount() {
    return smoothstep(this.progress, 0, 1);
  }

  get opening() {
    return this.amulet && this.winter ? (this.exit ?? moonPool) : undefined;
  }

  reset() {
    this.descending = false;
    this.progress = 0;
    this.exit = undefined;
  }

  setAmulet(active: boolean) {
    this.amulet = active;
    if (!active) {
      this.reset();
    }
  }

  setWinter(winter: boolean) {
    if (this.winter !== winter) {
      this.reset();
      this.winter = winter;
    }
  }

  // The lens normally drops to a swimmer's shoulder. Keep it above
  // the friend sitting at the jetty while entering the water beside her.
  jettyLift(eye: Point & { y: number }) {
    if (!this.amulet || eye.y >= 2.67) {
      return 0;
    }
    const nearSeat = 1 - smoothstep(distance(eye, jettySeat), 1.18, 3.14);
    return nearSeat * (2.67 - eye.y);
  }

  immersionAt(pos: Point) {
    if (!this.winter) {
      return immersion(pos);
    }
    const hole = this.opening;
    if (!hole) {
      return 0;
    }
    const gap = distance(pos, hole);
    const melt = 1 - smoothstep(gap, moonPool.radius - 0.62, moonPool.radius);
    return melt > 0 ? Math.min(immersion(pos), melt) : 0;
  }

  canDive(pos: Point) {
    return this.amulet && (this.descending || this.immersionAt(pos) >= 0.56);
  }

  toggle(pos: Point) {
    if (!this.canDive(pos)) {
      return false;
    }
    this.descending = !this.descending;
    // The amulet keeps a way back to the surface even after a long swim
    // under the ice. The opening returns to the jetty once vacated.
    if (!this.descending && this.winter && this.immersionAt(pos) < 0.9) {
      this.exit = { x: pos.x, z: pos.z };
    }
    return true;
  }

  update(dt: number, pos: Point) {
    if (
      this.exit &&
      !this.descending &&
      distance(this.exit, pos) > moonPool.radius
    ) {
      this.exit = undefined;
    }
    if (this.descending && immersion(pos) < 0.45) {
      this.descending = false;
    }
    const direction = this.descending ? 1 : -1;
    this.progress = clamp(this.progress + (direction * dt) / 0.94, 0, 1);
    if (this.progress > 0) {
      // The bank and the landing stage rise gradually to meet the swimmer.
      const deep = smoothstep(immersion(pos), 0.08, 0.55);
      this.progress = Math.min(this.progress, deep);
    }
    return this.descending
      ? immersion(pos)
      : Math.max(this.immersionAt(pos), this.amount);
  }
}
