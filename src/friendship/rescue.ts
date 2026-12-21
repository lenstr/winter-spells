import { MathUtils } from "three";
import { distance, type Point } from "../land";
import { cottageFront, openCottages } from "./cottagePlan";
import {
  archAxis,
  guardLane,
  shellAxis,
  shoreWall,
  wingAxis,
  wingRear,
} from "./wingPlan";
import {
  acrossWall,
  backZ,
  basinRadius,
  gateZ,
  innerGateZ,
  rearAxis,
  rearLanding,
  rearRun,
  sides,
  slideInBasin,
  throne,
  type Obstacle,
  type Wall,
} from "./kingdomPlan";

const tasks = ["crabs", "shark", "return", "pearl"] as const;
export type Rescue = (typeof tasks)[number];
export type Wave = "crabs" | "shark";
export const rescueTitles: Record<Rescue, string> = {
  crabs: "Найди пещеру за дворцом",
  shark: "Проплыви за решётку",
  return: "Вернись к Нерею",
  pearl: "Браслет Эммы и Жемчужина Нерея",
};
export function readRescue(value: unknown) {
  return tasks.find((stage) => stage === value);
}

export const gate = -55;
const rooms = {
  crabs: { x: 0, z: -43.5 },
  shark: { x: 0, z: -60 },
  return: { x: 0, z: throne.z + 2.7 },
};
export const sharkLife = 6;
export const crabLife = 2;
export const shieldLife = 4;

export function passageWidth(z: number) {
  if (z > -42) {
    return 3.9;
  }
  if (z > -54) {
    return (
      3.9 +
      3.45 *
        MathUtils.smoothstep(-z, 42, 45) *
        (1 - MathUtils.smoothstep(-z, 50, 54))
    );
  }
  return 3.9 + 4.9 * MathUtils.smoothstep(-z, 56, 60);
}

// Only the opening in the north cliff connects the two regions.
// Constrain a swimmer coming sideways to the wall they actually approached.
export function swimLimit(
  point: Point,
  previous: Point,
  obstacles: readonly Obstacle[],
  gateOpen: boolean,
  doors?: readonly Wall[],
) {
  const opening = Math.abs(point.x) < 3.9 && point.z < -40;
  if (opening || previous.z < -basinRadius) {
    point.z = Math.max(point.z, gateOpen ? -73 : gate + 1.1);
    const width = passageWidth(point.z);
    point.x = MathUtils.clamp(point.x, -width, width);
    return;
  }
  slideInBasin(point, obstacles, doors);
}

export type Foe = {
  energy: number;
  hit: number;
};

export class Encounter {
  readonly targets: Foe[];
  shield = shieldLife;
  hurt = 0;
  elapsed = 0;
  cycle = 0;
  blocked = false;
  readonly period: number;
  readonly impact: number;
  readonly station: Point;

  constructor(readonly wave: Wave) {
    const shark = wave === "shark";
    this.station = rooms[wave];
    this.targets = Array.from({ length: shark ? 1 : 3 }, () => ({
      energy: shark ? sharkLife : crabLife,
      hit: 0,
    }));
    this.period = shark ? 6.6 : 4.7;
    this.impact = shark ? 4.6 : 3.58;
  }

  get attacker() {
    for (let i = 0; i < this.targets.length; i++) {
      const index = (this.cycle + i) % this.targets.length;
      if (this.targets[index].energy > 0) {
        return index;
      }
    }
    return -1;
  }

  get won() {
    return this.attacker < 0;
  }
  get hidden() {
    return (
      this.wave === "shark" &&
      (this.elapsed < 1.32 || this.elapsed >= this.period - 0.21)
    );
  }
  get warning() {
    return (
      !this.blocked &&
      this.elapsed >= this.impact - 1.6 &&
      this.elapsed < this.impact
    );
  }
  get charge() {
    if (this.blocked) {
      return 0;
    }
    return (
      MathUtils.smootherstep(this.elapsed, this.impact - 1.1, this.impact) *
      (1 -
        MathUtils.smootherstep(this.elapsed, this.impact, this.impact + 0.97))
    );
  }

  hit(index: number) {
    const target = this.targets[index];
    const recovering = target?.hit > (this.wave === "shark" ? 0.4 : 0.72);
    if (!target?.energy || !this.shield || this.hidden || recovering) {
      return false;
    }
    if (this.attacker === index && (this.warning || target.energy === 1)) {
      this.blocked = true;
    }
    target.hit = 1;
    target.energy--;
    return true;
  }

  tick(dt: number) {
    if (this.won || this.shield <= 0) {
      return;
    }
    const before = this.elapsed;
    this.elapsed += dt;
    this.hurt = Math.max(0, this.hurt - dt * 1.6);
    for (const target of this.targets) {
      target.hit = Math.max(0, target.hit - dt * 2.35);
    }
    if (before < this.impact && this.elapsed >= this.impact && !this.blocked) {
      this.shield--;
      this.hurt = 1;
    }
    if (this.elapsed >= this.period) {
      this.elapsed -= this.period;
      this.cycle++;
      this.blocked = false;
    }
  }
}

export class RescueMission {
  stage?: Rescue;
  battle?: Encounter;
  opening = 0;
  tracking = false;
  private route: Point[] = [];
  private target?: Point;
  private plannedFrom?: Point;

  get open() {
    return this.opening >= 0.97;
  }

  reset(stage?: Rescue) {
    this.stage = stage;
    this.opening = stage && stage !== "crabs" ? 1 : 0;
    this.leave();
  }

  leave() {
    this.battle = undefined;
    this.track();
  }

  track() {
    this.tracking = !!this.stage && this.stage !== "pearl";
    this.route = [];
    this.plannedFrom = undefined;
  }

  retreat(point: Point) {
    if (!this.battle) {
      return;
    }
    point.x = 0;
    point.z = this.battle.station.z + 3.35;
    this.battle = undefined;
    this.track();
  }

  retry() {
    if (this.battle && !this.battle.shield) {
      this.battle = new Encounter(this.battle.wave);
    }
  }

  tick(dt: number, point: Point) {
    if (!this.stage) {
      return;
    }
    if (this.stage !== "crabs") {
      this.opening = Math.min(1, this.opening + dt / 1.82);
    }
    if (this.battle) {
      this.battle.tick(dt);
      if (this.battle.won) {
        this.stage = this.battle.wave === "crabs" ? "shark" : "return";
        this.battle = undefined;
        this.track();
      }
      return;
    }
    if (this.stage !== "shark" && this.stage !== "crabs") {
      return;
    }
    const station = rooms[this.stage];
    if (point.z <= station.z + 0.45) {
      this.battle = new Encounter(this.stage);
    }
  }

  remaining(current: Point) {
    if (!this.stage || this.stage === "pearl" || !this.route.length) {
      return 0;
    }
    let distanceLeft = 0;
    let previous = current;
    for (const waypoint of this.route) {
      distanceLeft += distance(previous, waypoint);
      previous = waypoint;
    }
    return distanceLeft + distance(previous, rooms[this.stage]);
  }

  guide(current: Point, obstacles: readonly Obstacle[]) {
    if (
      !this.stage ||
      this.stage === "pearl" ||
      !this.tracking ||
      this.battle
    ) {
      return;
    }
    const goal = rooms[this.stage];
    if (this.stage === "return" && distance(current, goal) < 0.37) {
      this.tracking = false;
      return;
    }
    const fromCave = current.z < -36;
    const out = this.stage === "return";
    let target: Point = goal;
    if (out && fromCave) {
      target = { x: 0, z: -33 };
    } else if (!out && !fromCave) {
      target = { x: 0, z: -38 };
    }
    if (
      this.target?.z !== target.z ||
      !this.route.length ||
      (this.plannedFrom && distance(current, this.plannedFrom) > 1.35)
    ) {
      this.route = pathTo(current, target, obstacles);
      this.target = target;
      this.plannedFrom = { x: current.x, z: current.z };
    }
    while (this.route.length > 1 && distance(current, this.route[0]) < 0.44) {
      this.route.shift();
    }
    return this.route[0];
  }
}

// A short visibility graph connects the aisles and both sides of the
// throne. A fresh route can start anywhere, including beside a tower.
function pathTo(from: Point, goal: Point, obstacles: readonly Obstacle[]) {
  if (from.z < -36) {
    const points = [{ x: 0, z: from.z }];
    if (Math.abs(from.x) < 2.7) {
      points.length = 0;
    }
    return [...points, goal];
  }
  function clear(a: Point, b: Point) {
    // Doors open on approach. Plan through the opening, but never through
    // the masonry, even when starting within a wing or behind the throne.
    if (acrossWall(a, b, 0.45)) {
      return false;
    }
    const x = b.x - a.x;
    const z = b.z - a.z;
    const length = x * x + z * z;
    for (const block of obstacles) {
      const offsetX = block.x - a.x;
      const offsetZ = block.z - a.z;
      const dot = offsetX * x + offsetZ * z;
      const u = MathUtils.clamp(dot / (length || 1), 0, 1);
      const near = (offsetX - u * x) ** 2 + (offsetZ - u * z) ** 2;
      if (near < (block.radius + 0.45) ** 2) {
        return false;
      }
    }
    return true;
  }
  if (clear(from, goal)) {
    return [goal];
  }
  const points = [from, goal];
  for (const z of [gateZ, innerGateZ]) {
    points.push({ x: 0, z: z - 1.2 }, { x: 0, z: z + 1.2 });
  }
  for (const home of openCottages) {
    points.push(home, { x: home.x, z: cottageFront + 1.65 });
  }
  points.push({ x: 0, z: 15.6 });
  for (const side of sides) {
    points.push(
      { x: side * 5.5, z: 1.2 },
      { x: side * 2.2, z: 1.2 },
      { x: side * rearAxis, z: backZ + 1.3 },
      { x: side * rearAxis, z: rearLanding - rearRun - 1.35 },
      { x: side * wingAxis, z: 1.2 },
      { x: side * shellAxis, z: 1.2 },
      { x: side * shellAxis, z: -11.65 },
      { x: side * shellAxis, z: -17.5 },
      { x: side * archAxis, z: -4.95 },
      { x: side * 15.26, z: -4.95 },
      { x: side * 15.26, z: guardLane },
      { x: side * wingAxis, z: guardLane },
      { x: side * wingAxis, z: -13.1 },
      { x: side * archAxis, z: -13.1 },
      { x: side * archAxis, z: -17.5 },
      { x: side * wingAxis, z: -19.5 },
      { x: side * 8, z: gateZ + 1.1 },
      { x: side * 8, z: 19 },
      { x: side * (shoreWall + 2.15), z: 19 },
      { x: side * (shoreWall + 2.15), z: gateZ + 1.1 },
      { x: side * (shoreWall + 2.15), z: wingRear - 1.8 },
    );
  }
  for (const block of obstacles) {
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const r = block.radius * 1.1 + 0.71;
      const next = {
        x: block.x + r * Math.sin(a),
        z: block.z + r * Math.cos(a),
      };
      if (clear(next, next)) {
        points.push(next);
      }
    }
  }
  const costs = points.map(() => Infinity);
  const previous = points.map(() => -1);
  const seen = new Set<number>();
  costs[0] = 0;
  while (seen.size < points.length) {
    let best = Infinity;
    let node = -1;
    for (const [i, p] of points.entries()) {
      if (seen.has(i)) {
        continue;
      }
      const estimate = costs[i] + distance(p, goal);
      if (estimate < best) {
        best = estimate;
        node = i;
      }
    }
    if (node < 0 || node === 1) {
      break;
    }
    seen.add(node);
    for (const [i, p] of points.entries()) {
      const cost = costs[node] + distance(points[node], p);
      if (!seen.has(i) && cost < costs[i] && clear(points[node], p)) {
        previous[i] = node;
        costs[i] = cost;
      }
    }
  }
  const path = [];
  for (let i = 1; i > 0; i = previous[i]) {
    path.unshift(points[i]);
  }
  return path;
}
