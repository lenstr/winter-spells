import { MathUtils, Vector3 } from "three";
import { goals, pitch } from "../pitchPlan";

export type Role = "seeker" | "chaser";
export type Side = 0 | 1;
export const teamSize = 7;

export function team(id: number): Side {
  return id < teamSize ? 0 : 1;
}

export function seeker(id: number) {
  return id % teamSize === 0;
}

function rival(side: Side): Side {
  return side === 0 ? 1 : 0;
}

function direction(side: Side) {
  return side === 0 ? 1 : -1;
}

const hoops = goals.map(({ x, y, z }) => new Vector3(x, y, z));
const goalAt = (side: Side, lane: number) => hoops[3 * rival(side) + lane];
const keeper = (side: Side) => side * teamSize + 6;

function makeRider(id: number) {
  const role = id % teamSize;
  const sign = direction(team(id));
  const position = new Vector3(
    pitch.x - sign * [14, 6, 8, 8, 12, 12, 20][role],
    [8, 6, 4, 4, 8, 8, 6][role],
    pitch.z + sign * [12, 0, -8, 8, -5, 5, 0][role],
  );
  return {
    position,
    yaw: (-sign * Math.PI) / 2,
    visible: true,
    carrying: false,
    slowed: 0,
    hits: 0,
  };
}

type Rider = ReturnType<typeof makeRider>;

function chase(rider: Rider, target: Vector3, pace: number, dt: number) {
  if (!rider.visible) {
    return;
  }
  const pos = rider.position;
  const dx = pos.x - target.x;
  const dz = pos.z - target.z;
  if (dx * dx + dz * dz > 0.1) {
    const turn = Math.atan2(dx, dz) - rider.yaw;
    const angle = Math.atan2(Math.sin(turn), Math.cos(turn));
    rider.yaw += angle * (1 - Math.exp(-7 * dt));
  }
  const speed = rider.slowed > 0 ? pace * 0.3 : pace;
  const gap = pos.distanceTo(target);
  pos.lerp(target, Math.min(1, (dt * speed) / Math.max(gap, 0.9)));
}

function inHand(rider: Rider, target: Vector3) {
  const cos = Math.cos(rider.yaw);
  const sin = Math.sin(rider.yaw);
  target.copy(rider.position);
  target.x += 0.54 * (cos - sin);
  target.y += 1.14;
  target.z -= 0.54 * (cos + sin);
  return target;
}

// A pass follows a moving teammate. A shot keeps its original trajectory
// while the keeper has a chance to move into its path.
interface Throw {
  side: Side;
  start: Vector3;
  end: Vector3;
  receiver?: number;
  age: number;
  duration: number;
}

export class Match {
  readonly riders = Array.from({ length: 14 }, (_, i) => makeRider(i));
  readonly quaffle = new Vector3();
  readonly snitch = new Vector3();
  readonly balls = [
    this.quaffle,
    new Vector3(pitch.x, 8, pitch.z - 10),
    new Vector3(pitch.x, 8, pitch.z + 10),
    this.snitch,
  ];
  readonly score = [0, 0];
  readonly players: (number | undefined)[] = [undefined, undefined];
  elapsed = 0;
  cheer = 0;
  caughtBy?: number;
  carrier = 1;
  saves = 0;
  private possession = 0;
  private passes = 0;
  private attacks = 0;
  private ballFlight?: Throw;
  private readonly target = new Vector3();
  private readonly bludgers = [
    { victim: 8, cooldown: 0, strikes: 0 },
    { victim: 1, cooldown: 1.1, strikes: 0 },
  ];

  constructor(readonly day: number) {
    this.giveTo(this.carrier);
    this.flySnitch(0);
  }

  get finished() {
    return this.caughtBy !== undefined;
  }

  get owner() {
    return this.players.findIndex((player) => player !== undefined);
  }

  join(slot: Side, role: Role, side: Side) {
    let id = side * teamSize;
    if (role === "chaser") {
      id += this.players.includes(id + 1) ? 2 : 1;
    } else if (this.players.includes(id)) {
      id = rival(side) * teamSize;
    }
    this.players[slot] = id;
    this.riders[id].visible = false;
    return id;
  }

  leave(slot: Side) {
    const id = this.players[slot];
    if (id !== undefined) {
      this.riders[id].visible = true;
      this.players[slot] = undefined;
    }
  }

  private giveTo(id: number) {
    if (this.carrier >= 0) {
      this.riders[this.carrier].carrying = false;
    }
    this.carrier = id;
    this.ballFlight = undefined;
    this.possession = 0;
    const rider = this.riders[id];
    rider.carrying = true;
    inHand(rider, this.quaffle);
  }

  private throwTo(end: Vector3, receiver?: number) {
    const side = team(this.carrier);
    this.riders[this.carrier].carrying = false;
    this.carrier = -1;
    this.ballFlight = {
      side,
      receiver,
      start: this.quaffle.clone(),
      end: end.clone(),
      duration: MathUtils.clamp(this.quaffle.distanceTo(end) / 27, 0.35, 1.6),
      age: 0,
    };
  }

  private pass(id: number) {
    this.passes++;
    this.throwTo(this.riders[id].position, id);
  }

  private changeEnds(side: Side) {
    this.attacks++;
    this.passes = 0;
    this.giveTo(side * teamSize + 1);
  }

  private moveQuaffle(dt: number, flight: Throw) {
    flight.age += dt;
    const progress = Math.min(1, flight.age / flight.duration);
    const { receiver, start, end, side } = flight;
    if (receiver !== undefined) {
      inHand(this.riders[receiver], end);
    }
    this.quaffle.lerpVectors(start, end, progress);
    this.quaffle.y += 4 * progress * (1 - progress) * flight.duration;
    if (progress < 1) {
      return;
    }
    if (receiver !== undefined) {
      this.giveTo(receiver);
      return;
    }
    const defence = this.riders[keeper(rival(side))];
    const centre = this.target.copy(defence.position);
    centre.y += 1;
    if (centre.distanceTo(end) < 2.15) {
      this.saves++;
    } else {
      this.score[side] += 10;
      this.cheer = 1;
    }
    this.changeEnds(rival(side));
  }

  // Pick a hoop by steering left or right. Straight ahead, or with the
  // hoops behind the player, prefer the closest comfortable throwing line.
  aim(id: number) {
    const { position, yaw } = this.riders[id];
    const side = team(id);
    let best = Infinity;
    let goal = goalAt(side, 1);
    for (let lane = 0; lane < 3; lane++) {
      const current = goalAt(side, lane);
      const dx = current.x - position.x;
      const dz = current.z - position.z;
      const forward = -Math.sin(yaw) * dx - Math.cos(yaw) * dz;
      const distance = Math.hypot(dx, dz);
      const metric = distance + 13 * (1 - forward / Math.max(0.1, distance));
      if (metric < best) {
        best = metric;
        goal = current;
      }
    }
    return goal;
  }

  canShoot(id: number) {
    return this.riders[id].position.distanceTo(this.aim(id)) <= 25;
  }

  actionLabel(id: number) {
    if (this.carrier === id) {
      return this.canShoot(id) ? "Бросить в кольцо" : "Дать пас";
    }
    if (this.carrier < 0) {
      return "";
    }
    return team(id) === team(this.carrier) ? "Попросить пас" : "Перехватить";
  }

  action(id: number) {
    const rider = this.riders[id];
    if (this.finished || seeker(id) || rider.slowed > 0 || this.carrier < 0) {
      return;
    }
    if (this.carrier === id) {
      if (this.canShoot(id)) {
        this.throwTo(this.aim(id));
      } else {
        this.pass(team(id) * teamSize + (id % teamSize === 2 ? 3 : 2));
      }
    } else if (team(this.carrier) === team(id)) {
      this.pass(id);
    } else if (
      rider.position.distanceTo(this.riders[this.carrier].position) < 5
    ) {
      this.passes = 0;
      this.giveTo(id);
    } else {
      return "Подлети к квоффлу ближе";
    }
  }

  private playAttack(dt: number) {
    if (this.ballFlight) {
      this.moveQuaffle(dt, this.ballFlight);
      return;
    }
    const rider = this.riders[this.carrier];
    inHand(rider, this.quaffle);
    if (rider.slowed > 0) {
      this.changeEnds(rival(team(this.carrier)));
      return;
    }
    this.possession += dt;
    if (!rider.visible) {
      return;
    }
    const side = team(this.carrier);
    if (this.passes < 2) {
      if (this.possession < 1.55) {
        return;
      }
      const next =
        this.carrier % teamSize === 3 ? 1 : (this.carrier % teamSize) + 1;
      this.pass(side * teamSize + next);
    } else if (this.possession > 1.25 && this.canShoot(this.carrier)) {
      const lane = (this.day + this.attacks * 2 + Math.floor(this.elapsed)) % 3;
      this.throwTo(goalAt(side, lane));
    }
  }

  private flyFormation(dt: number) {
    const ball = this.quaffle;
    for (const side of [0, 1] as const) {
      const sign = direction(side);
      const offset = side * teamSize;
      const wave = this.elapsed * 1.7 + side;
      for (let lane = 0; lane < 3; lane++) {
        const id = offset + lane + 1;
        const attack = this.carrier === id;
        const edge = (lane === 0 ? 0 : lane === 1 ? -1 : 1) * sign;
        const ahead = MathUtils.clamp(ball.x - pitch.x + sign * 5, -15, 15);
        this.target.set(
          pitch.x + (attack ? 18 * sign : ahead),
          5 + Math.sin(wave + lane) * 1.7 + side,
          pitch.z + edge * 8 + Math.sin(wave * 0.73 + id) * 2,
        );
        chase(this.riders[id], this.target, attack ? 9 : 7, dt);
      }
      const guard = this.riders[keeper(side)];
      const shot = this.ballFlight;
      if (shot && shot.side !== side && shot.receiver === undefined) {
        this.target.copy(shot.end);
        this.target.y -= 1;
      } else {
        this.target.set(
          pitch.x - sign * 21,
          5.2 + Math.cos(wave),
          pitch.z + 5.8 * Math.sin(wave * 0.61),
        );
      }
      chase(guard, this.target, 4.5, dt);
      guard.yaw = (-sign * Math.PI) / 2;
    }
  }

  private flyBludgers(dt: number) {
    for (const [index, bludger] of this.bludgers.entries()) {
      const ball = this.balls[index + 1];
      const side = team(bludger.victim);
      const victim = this.riders[bludger.victim];
      bludger.cooldown = Math.max(0, bludger.cooldown - dt);
      if (bludger.cooldown > 0) {
        this.target.set(pitch.x, 9.5, pitch.z + (index ? 14 : -14));
      } else {
        this.target.copy(victim.position);
        this.target.y += 1;
      }
      const gap = this.target.distanceTo(ball);
      ball.lerp(this.target, Math.min(1, (12 * dt) / Math.max(0.1, gap)));
      let intercepted = false;
      for (const defending of [0, 1] as const) {
        const beater = this.riders[defending * teamSize + 4 + index];
        if (defending === side) {
          this.target.copy(ball);
          this.target.y -= 1;
          chase(beater, this.target, 9, dt);
          intercepted = beater.position.distanceTo(this.target) < 2.4;
        } else {
          this.target.set(
            pitch.x - direction(defending) * 9,
            6.5 + Math.cos(this.elapsed),
            pitch.z + (index ? 11 : -11),
          );
          chase(beater, this.target, 7, dt);
        }
      }
      if (bludger.cooldown > 0 || (!intercepted && gap > 1.6)) {
        continue;
      }
      if (!intercepted) {
        victim.slowed = 1.15;
        victim.hits++;
      }
      const opponent = rival(side);
      const targets = [0, 2, 1, 3];
      const role = targets[(bludger.strikes++ + index) % targets.length];
      bludger.victim = opponent * teamSize + role;
      bludger.cooldown = intercepted ? 0 : 1.35;
    }
  }

  private flySnitch(dt: number) {
    // Broad turns and a low first crossing make the chase playable on
    // both a touch stick and a keyboard. Only an actual catch ends play.
    const t = this.elapsed;
    this.snitch.set(
      pitch.x + 17 * Math.sin(t * 0.48),
      7 + 3.2 * Math.sin(t * 0.8) * MathUtils.smoothstep(t, 3, 7),
      pitch.z + 11 * Math.sin(t * 0.95) * MathUtils.smoothstep(t, 3, 6),
    );
    for (const id of [0, teamSize]) {
      const rider = this.riders[id];
      this.target.copy(this.snitch);
      this.target.y -= 1;
      if (rider.visible) {
        // The two school seekers learn its pattern over successive passes.
        const side = team(id);
        const lead = this.score[side] - this.score[rival(side)];
        const advantage = MathUtils.clamp(lead * 0.24, -6, 6);
        const form = Math.sin(this.day + id * 0.5) * 2;
        const late = MathUtils.smoothstep(t + advantage + form, 44, 75);
        this.target.y += 3.5 * (1 - late);
        chase(rider, this.target, 6 + late * 12 + Math.cos(t + id), dt);
      }
      if (rider.slowed > 0 || t < 1.1) {
        continue;
      }
      const reach = rider.visible ? 1.35 : 2.65;
      const gap = this.target.copy(rider.position);
      gap.y += 1;
      if (gap.distanceTo(this.snitch) < reach) {
        this.caughtBy = id;
        this.score[team(id)] += 150;
        this.cheer = 1;
        return;
      }
    }
  }

  update(dt: number) {
    if (this.finished) {
      return;
    }
    this.elapsed += dt;
    this.cheer = Math.max(0, this.cheer - dt);
    for (const rider of this.riders) {
      rider.slowed = Math.max(0, rider.slowed - dt);
    }
    this.flyFormation(dt);
    this.flyBludgers(dt);
    this.playAttack(dt);
    this.flySnitch(dt);
  }
}
