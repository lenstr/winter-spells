import { MathUtils } from "three";
import { distance, type Point } from "../land";
import {
  acrossWall,
  backZ,
  gateZ,
  galleryX,
  innerGateZ,
  rearAxis,
  sides,
} from "./kingdomPlan";
import {
  archAxis,
  divider,
  guardLane,
  innerBaffle,
  outerBaffle,
  shellAxis,
  shoreWall,
  wingAxis,
  wingCrossings,
  wingInside,
  wingMosaicAt,
} from "./wingPlan";

export const gazeReach = 3.22;
export const gazeHalfAngle = Math.PI * 0.26;

export class Warden {
  readonly position: Point;
  facing: number;
  private heading: number;
  private pursuing = false;
  private notice = 0;
  private cooldown = 0;

  constructor(readonly side: number) {
    this.position = { x: side * archAxis, z: guardLane };
    this.heading = side;
    this.facing = (side * Math.PI) / 2;
  }

  get alert() {
    return this.pursuing;
  }

  get resting() {
    return this.cooldown > 0;
  }

  private sees(visitor: Point) {
    const { x, z } = this.position;
    const dx = visitor.x - x;
    const dz = visitor.z - z;
    const gap = Math.hypot(dx, dz);
    const forward = dx * Math.sin(this.facing) + dz * Math.cos(this.facing);
    return (
      gap < gazeReach &&
      (gap < 1.05 || forward > gap * Math.cos(gazeHalfAngle)) &&
      !acrossWall(this.position, visitor)
    );
  }

  tick(visitor: Point, dt: number, friendly: boolean) {
    this.cooldown = Math.max(0, this.cooldown - dt);
    const inside =
      visitor.x * this.side > divider &&
      visitor.x * this.side < shoreWall &&
      visitor.z < outerBaffle &&
      visitor.z > innerBaffle;
    const hostile = inside && !friendly && !this.resting;
    this.pursuing = hostile && (this.pursuing || this.sees(visitor));
    this.notice = this.pursuing ? this.notice + dt : 0;
    const { x, z } = this.position;
    const edge = this.heading === this.side ? shoreWall - 1.04 : divider + 1.04;
    const targetX = this.pursuing ? visitor.x : this.side * edge;
    const targetZ = this.pursuing ? visitor.z : guardLane;
    const angle = Math.atan2(targetX - x, targetZ - z);
    const turn = angle - this.facing;
    this.facing +=
      Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-10 * dt));
    const gap = Math.hypot(targetX - x, targetZ - z);
    const speed = this.pursuing ? 4.12 : 1.58;
    const stride = Math.min(gap, dt * speed);
    // Keep the entire trident clear of the walls when the visitor darts around a corner.
    this.position.x =
      this.side *
      MathUtils.clamp(
        (x + Math.sin(angle) * stride) * this.side,
        divider + 0.85,
        shoreWall - 0.85,
      );
    this.position.z = MathUtils.clamp(
      z + Math.cos(angle) * stride,
      innerBaffle + 0.88,
      outerBaffle - 0.88,
    );
    if (!this.pursuing && gap < 0.1) {
      this.heading *= -1;
    }
    if (this.notice < 0.4 || distance(this.position, visitor) >= 1.01) {
      return false;
    }
    this.cooldown = 4;
    this.pursuing = false;
    this.notice = 0;
    return true;
  }
}

// Each player has their own trial. A companion may be taking the second
// passage while this visitor is already on an errand for the king.
export class PalaceWatch {
  readonly guards = sides.map((side) => new Warden(side));
  private lit = new Set<number>();
  private caught = 0;
  private transportSide = 0;

  get granted() {
    return this.lit.size === 2;
  }

  get veil() {
    return this.caught > 0 ? Math.sin((Math.PI * this.caught) / 0.72) : 0;
  }

  isLit(side: number) {
    return this.lit.has(side);
  }

  reset() {
    this.lit.clear();
    this.arrive(false);
  }

  arrive(invited: boolean) {
    this.caught = 0;
    this.transportSide = 0;
    if (invited) {
      for (const side of sides) {
        this.lit.add(side);
      }
    }
  }

  tick(visitor: Point, dt: number) {
    const star = wingMosaicAt(visitor);
    if (star && (star.id === "whale" || star.id === "waltz")) {
      this.lit.add(Math.sign(star.x));
    }
    for (const guard of this.guards) {
      if (guard.tick(visitor, dt, this.isLit(guard.side))) {
        this.caught = 0.72;
        this.transportSide = guard.side;
      }
    }
    if (this.caught <= 0) {
      return false;
    }
    this.caught = Math.max(0, this.caught - dt);
    if (this.caught <= 0.36 && this.transportSide) {
      visitor.x = this.transportSide * wingAxis;
      visitor.z = 1.2;
      this.transportSide = 0;
    }
    return true;
  }

  hint(point: Point) {
    const x = Math.abs(point.x);
    const side = Math.sign(point.x);
    const { z } = point;
    if (
      this.caught ||
      (this.guards.some((g) => g.resting && g.side === side) &&
        z > wingCrossings[0])
    ) {
      return "Дозор поймал! Ищи раковину у стены";
    }
    if (this.guards.some((g) => g.alert)) {
      return "Погоня! Скорее за поворот!";
    }
    if (
      z <= backZ &&
      z >= backZ - 5 &&
      Math.abs(x - rearAxis) < 2.1 &&
      !this.granted
    ) {
      return "Вход со двора · обогни дворец";
    }
    if (x < galleryX && z < gateZ && z >= innerGateZ) {
      if (this.granted) {
        return "Проход к Нерею открыт";
      }
      if (this.isLit(-1)) {
        return "1/2 · направо в бальный зал";
      }
      if (this.isLit(1)) {
        return "1/2 · налево в обсерваторию";
      }
      return "Зажги звёзды в обоих крыльях · 0/2";
    }
    if (!wingInside(point)) {
      return;
    }
    const inArcade = z < wingCrossings[0] && z > wingCrossings[1];
    if (inArcade && x < divider) {
      if (this.granted) {
        return side < 0
          ? "К трону через правую арку"
          : "К трону через левую арку";
      }
      return this.isLit(side)
        ? "Вернись к арфе и кораллам"
        : "Тайный ход · до дальней звезды";
    }
    if (
      wingCrossings.some((end) => Math.abs(z - end) < 2.6) &&
      Math.abs(x - shellAxis) < 1.03
    ) {
      return "Раковина открывает тайный ход";
    }
    if (inArcade) {
      if (this.isLit(side)) {
        return "Дозор пропускает тебя";
      }
      return "Обойди красный луч или найди раковину";
    }
    const star = wingMosaicAt(point);
    if (star && (star.id === "whale" || star.id === "waltz")) {
      const progress = this.granted
        ? "2/2 · к трону через раковину"
        : "1/2 · в другое крыло";
      return star.title + " · " + progress;
    }
    if (z < wingCrossings[1]) {
      if (this.granted) {
        return "Найди раковину у входа в зал";
      }
      return this.isLit(side)
        ? "В другую галерею через раковину"
        : "Встань на звезду!";
    }
    if (star) {
      return;
    }
    if (this.isLit(side)) {
      return this.granted
        ? "К Нерею через тайный ход"
        : "Вернись к арфе и кораллам";
    }
    return side < 0
      ? "Пройди мимо дозора к обсерватории"
      : "Пройди мимо дозора в бальный зал";
  }
}
