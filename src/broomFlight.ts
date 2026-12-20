import { MathUtils, type Vector3 } from "three";
import type { Point } from "./land";
import { goals, laneOffset, pitch, pitchRadius } from "./pitchPlan";

const { clamp, damp, lerp, smoothstep } = MathUtils;

// Resolve a landing directly above a hoop on the rider's side of its
// plane. A landing target inside the post would never become walkable.
export function pitchLanding(pos: Point): Point {
  for (const goal of goals) {
    const dx = pos.x - goal.x;
    if (Math.abs(dx) < 1.65 && Math.abs(pos.z - goal.z) < 3.1) {
      return { x: goal.x + (dx < 0 ? -1.65 : 1.65), z: pos.z };
    }
  }
  return { x: pos.x, z: pos.z };
}

// Each split-screen rider has independent boundaries and penalties.
export class BroomCourse {
  confined = false;
  crossed = false;
  private penalty = 0;
  private lastPass = -1;

  confine(active: boolean) {
    this.confined = active;
    if (!active) {
      this.penalty = 0;
    }
  }

  reset() {
    this.confine(false);
    this.crossed = false;
    this.lastPass = -1;
  }

  slow(seconds: number) {
    this.penalty = Math.max(this.penalty, seconds);
  }

  pace(dt: number, age: number, fast: boolean, wind: number) {
    const speed = fast ? 21 + 39 * wind : 13 + 24 * wind;
    const handicap = this.penalty > 0 ? 0.3 : 1;
    this.penalty = Math.max(0, this.penalty - dt);
    this.crossed = false;
    return speed * handicap * smoothstep(age, 0.29, 0.82);
  }

  // The field stays low enough for the hoops. Beyond its edge, resume
  // the normal roof and mountain clearance used by the griffin.
  clearance(x: number, z: number, roof: number) {
    if (this.confined) {
      return 0;
    }
    const distance = pitchRadius({ x, z });
    return roof * smoothstep(distance, 0.92, 1);
  }

  guideThroughHoops(
    pos: Vector3,
    velocity: Vector3,
    previousX: number,
    age: number,
    dt: number,
    altitude: number,
    rise: number,
  ) {
    const distance = pitchRadius(pos);
    if (this.confined && distance > 0.982) {
      pos.x = pitch.x + ((pos.x - pitch.x) * 0.982) / distance;
      pos.z = pitch.z + ((pos.z - pitch.z) * 0.982) / distance;
    }
    // Aim through the opening when approaching it at roughly hoop height.
    let target = altitude;
    for (const goal of goals) {
      const dx = pos.x - goal.x;
      const dz = pos.z - goal.z;
      const offset = goal.y - 1;
      if (Math.abs(dx) > 5 || Math.abs(dz) > 3.1) {
        continue;
      }
      if (Math.abs(dz) < 1.9 && Math.abs(altitude - offset) < 2.1 && !rise) {
        const assist = 1 - smoothstep(Math.abs(dx), 1.5, 5);
        target = lerp(altitude, offset, assist);
        // Keep two riders side by side when both are already lined up.
        const lane = clamp(dz, -laneOffset, laneOffset);
        pos.z = damp(pos.z, goal.z + lane, assist * 6, dt);
      }
      const throughPlane = (previousX - goal.x) * dx <= 0 && dx !== 0;
      if (Math.abs(dx) < 0.86 || throughPlane) {
        const radius = Math.hypot(pos.y - offset, dz);
        const frame = radius > 1.63 && radius < 3.12;
        const post = pos.y < offset - 2.25 && Math.abs(dz) < 0.67;
        if (frame || post) {
          pos.x = goal.x + (previousX < goal.x ? -0.86 : 0.86);
          velocity.x = 0;
        } else if (
          radius <= 1.63 &&
          throughPlane &&
          age - this.lastPass > 0.7
        ) {
          this.lastPass = age;
          this.crossed = true;
        }
      }
    }
    return target;
  }
}
