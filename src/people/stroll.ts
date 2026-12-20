import { MathUtils } from "three";
import { distance, type Point } from "../land";
import type { Look } from "./rig";

type Gesture = "point" | "inspect" | "listen" | "lookout";

export interface Stop extends Point {
  wait: number;
  yaw?: number;
  line: string;
  gesture?: Gesture;
}

export interface Outing {
  speed: number;
  gesture?: Gesture;
  stops: Stop[];
  winter?: Stop[];
  question: string;
  reply: string;
}

export interface Traveller extends Outing {
  name: string;
  role: string;
  look: Look;
  scale: number;
}

export interface Motion {
  yaw: number;
  speed: number;
  skating: boolean;
  attentive: boolean;
  gesture?: Gesture;
  resting: number;
  sad?: boolean;
  seated?: boolean;
}

export type Route = (from: Point, to: Point) => Point[];

const { damp, smoothstep } = MathUtils;

// Keep the exact progress along each leg while someone stops to chat.
// Corners produced by the pathfinder are not stops in the story.
export class Stroll implements Point {
  x: number;
  z: number;
  yaw: number;
  speed = 0;
  private index = 0;
  private direction = 1;
  private wait: number;
  private path: Point[] = [];
  private readonly legs = new Map<number, Point[]>();

  constructor(
    private readonly stops: Stop[],
    private readonly pace: number,
    private readonly route: Route,
  ) {
    const [start, next] = stops;
    this.x = start.x;
    this.z = start.z;
    this.yaw = start.yaw ?? Math.atan2(start.x - next.x, start.z - next.z);
    this.wait = start.wait;
  }

  get line() {
    return this.stops[this.index].line;
  }

  get gesture() {
    return this.stops[this.index].gesture;
  }

  get resting() {
    if (this.path.length) {
      return 0;
    }
    const elapsed = this.stops[this.index].wait - this.wait;
    return smoothstep(Math.min(elapsed, this.wait), 0, 0.8);
  }

  private depart() {
    if (this.index === 0) {
      this.direction = 1;
    } else if (this.index === this.stops.length - 1) {
      this.direction = -1;
    }
    const next = this.index + this.direction;
    const key = this.index * this.stops.length + next;
    let leg = this.legs.get(key);
    if (!leg) {
      leg = this.route(this.stops[this.index], this.stops[next]);
      if (!leg.length) {
        this.wait = 2;
        return;
      }
      this.legs.set(key, leg);
    }
    this.path = leg.slice();
    this.index = next;
  }

  private arrive() {
    this.path.shift();
    if (this.path.length) {
      return;
    }
    const stop = this.stops[this.index];
    this.yaw = stop.yaw ?? this.yaw;
    this.wait = stop.wait;
    this.speed = 0;
  }

  advance(dt: number, greeting: boolean) {
    if (greeting) {
      this.speed = 0;
      return;
    }
    if (!this.path.length) {
      this.wait -= dt;
      if (this.wait > 0) {
        return;
      }
      this.depart();
      if (!this.path.length) {
        return;
      }
    }

    const target = this.path[0];
    const gap = distance(this, target);
    if (gap < 0.001) {
      this.arrive();
      return;
    }
    const dx = target.x - this.x;
    const dz = target.z - this.z;
    this.yaw = Math.atan2(-dx, -dz);
    const easing =
      this.path.length === 1 ? 0.2 + 0.8 * smoothstep(gap, 0, 1.15) : 1;
    this.speed = damp(this.speed, this.pace * easing, 5, dt);
    const step = Math.min(gap, dt * this.speed);
    this.x += (dx / gap) * step;
    this.z += (dz / gap) * step;
    if (step === gap) {
      this.arrive();
    }
  }
}
