import {
  countryBlocks,
  countryFree,
  countryHeight,
  countrySlide,
  passWidth,
} from "../skyway/country";
import { countryLane, gates, roadAt, roadGap } from "../skyway/road";
import { distance, railway, sites, type Point } from "../land";
import { TownPlan, landmarks, type Landmark } from "./townPlan";
import { harbourPlan, harbourStops, type HarbourStop } from "../harbour/plan";

export const towns = ["Цветогорье", "Лунная Гавань"];
export const home = "Звёздный мост";
export const platformHeight = 18.75;
export const coachX = 600;
export const townX = (index: number) => 1200 + 600 * index;
export const doors = [6, 12.57, 19.14];
export const trainStop = 25.71;
const travelSeconds = 7;
const travelStart = 1.2;
type Stop = -1 | 0 | 1;
type Zone = "road" | "grounds" | "station" | "coach" | "village";
type Foot = Point & { y: number };
export type Arrival = Foot & { angle: number };

export function destinationName(id: number) {
  return towns[id] ?? home;
}

function track(x: number) {
  return railway.centre + Math.sqrt(railway.radius ** 2 - x ** 2);
}

function onPlatform({ x, z }: Point) {
  if (x >= 2.54 && x <= 4.05 && z >= 96.1 && z <= 98.6) {
    return true;
  }
  return x >= 2.54 && x <= 24.9 && z >= 97.59 && z <= track(x) - 2.01;
}

function onStairs(p: Point) {
  const { x, z } = p;
  if (x >= 2.54 && x < 4.02 && z >= 92.71 && z <= 96.55) {
    return true;
  }
  if (x >= 3.5 && x <= 27.28 && z >= 92.71 && z <= 95.29) {
    return true;
  }
  return Math.abs(x - 25.5) < 0.94 && z >= 89.25 && z <= 93;
}

function aisle({ x, z }: Point) {
  const local = x - coachX;
  if (Math.abs(local) > 9.31 || z < -3.32 || z > 2.58) {
    return false;
  }
  if (z < -0.85) {
    return true;
  }
  return Math.abs(local - 6 * Math.round(local / 6)) < 1.28;
}

function rampHeight(p: Point) {
  if (p.z < 92.71 && p.x > 22) {
    return 0;
  }
  return p.z >= 95.85
    ? platformHeight
    : Math.max(0, Math.min(1, (24 - p.x) / 20)) * platformHeight;
}

const landing = { x: 3.37, z: 94 };
const bottom = { x: 25.5, z: 94 };
const boarding = { x: 6, z: 99.56, angle: Math.PI };
const exit = { ...sites.station, angle: 0 };
const junction = { x: 3.37, z: boarding.z };
const ramp = [
  { x: 24, z: 94 },
  { x: 4, z: 94 },
];

export function platformRoute(from: Point, up: boolean) {
  const path: Point[] = [];
  if (onPlatform(from) || from.z > 95.29) {
    if (up) {
      if (from.z < 97.59) {
        path.push(junction);
      }
      path.push(boarding);
    } else {
      if (from.z > 97.59) {
        path.push({ x: from.x, z: boarding.z });
      }
      path.push(
        junction,
        landing,
        ...[...ramp].reverse(),
        bottom,
        sites.station,
      );
    }
  } else if (up) {
    if (from.z < 92.71) {
      if (Math.abs(from.x - 25.5) > 0.88) {
        path.push({ x: 25.5, z: 90.45 });
      }
      path.push(bottom);
    }
    path.push(...ramp.filter((p) => p.x < from.x), landing, junction, boarding);
  } else {
    if (from.z >= 92.71) {
      path.push(...[...ramp].reverse().filter((p) => p.x > from.x), bottom);
    }
    path.push(sites.station);
  }
  return path
    .filter((p, i) => i !== 0 || distance(from, p) > 0.025)
    .map((p) => ({ ...p, y: rampHeight(p) }));
}

function doorNumber(x: number) {
  return Math.max(0, Math.min(2, Math.round((x - coachX) / 6) + 1));
}

export class Journey {
  zone: Zone = "grounds";
  town: Stop = -1;
  to?: Stop;
  opening = 0;
  doorOpen = false;
  lead = -134;
  trainDoors = 0;
  private hold = 0;
  private seatedTime = 0;
  private seat?: number;
  private riding = 0;
  private announced = false;
  private express = false;
  constructor(readonly secondPlayer = false) {}
  get seatSide() {
    return this.secondPlayer ? -1 : 1;
  }
  arrived = false;
  ascending = true;
  plan = new TownPlan();
  landmark: Landmark = "platform";
  portStop: HarbourStop = "platform";
  private port?: TownPlan;
  private get streetPlan() {
    return this.planFor(this.town);
  }
  private planFor(town: number) {
    if (town === 1) {
      return (this.port ??= harbourPlan());
    }
    return this.plan;
  }

  streetRoute(town: number, from: Point, to: Point) {
    const offset = townX(town);
    return this.planFor(town)
      .route({ x: from.x - offset, z: from.z }, { x: to.x - offset, z: to.z })
      .map(({ x, z }) => ({ x: x + offset, z }));
  }

  shopAt(p: Point) {
    if (!this.inFlowerTown || Math.abs(p.z - landmarks.tea.z) > 2.35) {
      return;
    }
    const offset = p.x - townX(0);
    if (Math.abs(offset) >= 19.24 && Math.abs(offset) < 25.5) {
      return offset < 0 ? landmarks.tea : landmarks.wonders;
    }
  }
  get inFlowerTown() {
    return this.zone === "village" && this.town === 0;
  }
  get townTarget() {
    return this.town === 1
      ? harbourStops[this.portStop]
      : landmarks[this.landmark];
  }

  get target() {
    if (this.zone === "village") {
      return { ...this.townTarget, x: townX(this.town) + this.townTarget.x };
    }
    if (this.zone === "coach") {
      return { x: coachX, z: -3, angle: 0 };
    }
    return this.ascending ? boarding : exit;
  }

  route(from: Point) {
    const goal = this.target;
    if (this.zone === "village") {
      return this.streetRoute(this.town, from, goal);
    }
    if (this.zone === "coach") {
      return [{ x: from.x, z: -1.6 }, goal];
    }
    return platformRoute(from, this.ascending);
  }

  get onRoad() {
    return this.zone === "road";
  }
  get abroad() {
    return this.zone === "coach" || this.zone === "village";
  }
  get atStation() {
    return this.zone === "station";
  }
  get locked() {
    return this.zone !== "grounds";
  }
  get sitting() {
    return this.seat !== undefined;
  }
  get seatX() {
    return coachX + 6 * ((this.seat ?? 1) - 1);
  }
  get motion() {
    if (this.to === undefined) {
      return 0;
    }
    return Math.max(
      0,
      Math.min(
        1,
        this.riding / travelStart,
        (travelSeconds - this.riding) / travelStart,
      ),
    );
  }
  get docked() {
    return this.trainDoors > 0.97;
  }
  get pendingChoice() {
    return (
      this.sitting &&
      this.to === undefined &&
      !this.announced &&
      this.seatedTime >= 1.12
    );
  }
  get currentTown() {
    return destinationName(this.town);
  }
  get departure() {
    return this.to === undefined ? "" : destinationName(this.to);
  }
  get remaining() {
    return Math.ceil(travelSeconds - this.riding);
  }
  get seatProgress() {
    return Math.min(1, this.seatedTime / 0.55);
  }

  reset() {
    this.zone = "grounds";
    this.town = -1;
    this.to = undefined;
    this.seat = undefined;
    this.arrived = false;
    this.doorOpen = false;
    this.opening = 0;
    this.express = false;
    this.ascending = true;
  }

  update(dt: number, pos: Point) {
    if (this.zone === "grounds" && distance(pos, sites.station) > 6) {
      this.doorOpen = false;
    }
    this.opening = Math.max(
      0,
      Math.min(1, this.opening + (this.doorOpen ? 1 : -1) * dt * 1.55),
    );
    this.runTrain(dt);
    if (this.sitting) {
      this.seatedTime += dt;
    }
    if (this.to !== undefined) {
      this.riding += dt;
      if (this.riding >= travelSeconds) {
        this.arrive();
      }
    }
  }

  private runTrain(dt: number) {
    const waiting = this.atStation || this.doorOpen;
    // Brake to the platform, open the doors only at rest and hold the
    // service while the player is still climbing the stairs.
    const delta = trainStop - this.lead;
    if (delta > 0) {
      const speed = Math.min(waiting ? 19 : 11, Math.sqrt(2 * 7 * delta));
      this.lead = Math.min(
        trainStop,
        this.lead + dt * speed * (this.express ? 3 : 1),
      );
      if (this.lead === trainStop) {
        this.express = false;
        this.hold = 7.5;
      }
    } else if (this.lead === trainStop && (this.hold > 0 || waiting)) {
      this.hold = Math.max(0, this.hold - dt);
      this.trainDoors = Math.min(1, this.trainDoors + dt * 1.8);
    } else if (this.trainDoors > 0) {
      this.trainDoors = Math.max(0, this.trainDoors - dt * 1.8);
    } else {
      const departure = Math.min(12, 1.8 + (this.lead - trainStop) * 0.84);
      this.lead += dt * departure * (this.express ? 4 : waiting ? 2 : 1);
      if (this.lead > 152) {
        this.lead = -138;
      }
    }
  }

  canAlight(p: Point) {
    const nearDoor = p.z <= -2.52 || (this.arrived && p.z < -0.75);
    return (
      this.zone === "coach" &&
      !this.sitting &&
      nearDoor &&
      Math.abs(p.x - coachX) < 2.8
    );
  }

  hint(p: Point) {
    if (this.onRoad) {
      return "";
    }
    if (this.zone === "grounds") {
      if (distance(p, sites.station) < 2.52 && p.z < 91.55) {
        return this.doorOpen ? "" : "Открыть дверь станции";
      }
    } else if (this.atStation) {
      if (p.z > 97) {
        if (!this.docked) {
          return this.express ? "" : "Дождаться поезда";
        }
        if (
          doors.some((x) => Math.abs(p.x - x) < 2.3) &&
          p.z >= track(p.x) - 5.25
        ) {
          return "Войти в поезд";
        }
      }
    } else if (this.zone === "village") {
      if (p.z >= 12 && Math.abs(p.x - townX(this.town)) < 4.6) {
        return "Войти в поезд";
      }
    } else if (this.to !== undefined) {
      return "Пропустить поездку";
    } else if (this.sitting) {
      return "Куда поедем?";
    } else if (this.canAlight(p)) {
      return "Выйти · " + this.currentTown;
    } else if (Math.abs(p.x - coachX) < 8.7) {
      return "Сесть в купе №" + (doorNumber(p.x) + 1);
    }
    return "";
  }

  get status() {
    if (this.onRoad) {
      return [
        "Дорога у реки",
        "Через фермы",
        "Карта пути · " + (this.secondPlayer ? "O" : "M"),
      ];
    }
    if (this.zone === "village") {
      return [
        this.currentTown,
        this.inFlowerTown ? "Прогулка по городу" : "Прогулка у моря",
        "Карта города · " + (this.secondPlayer ? "O" : "M"),
      ];
    }
    if (this.zone === "coach") {
      if (this.to !== undefined) {
        return [
          "В пути",
          this.departure,
          "До прибытия · " + this.remaining + " с",
        ];
      }
      if (this.arrived) {
        return ["Поезд прибыл", this.currentTown, "Выйди на перрон"];
      }
      return [
        "Звёздный экспресс",
        "Выбери купе",
        "Пройди вдоль окон · Выход у двери",
      ];
    }
    if (this.atStation) {
      return [
        home,
        "Звёздный экспресс",
        this.docked ? "Поезд на платформе" : "Поезд приближается",
      ];
    }
    return;
  }

  enterDoor() {
    this.ascending = true;
    this.doorOpen = true;
    this.zone = "station";
  }
  wait() {
    this.express = true;
  }
  board(): Arrival {
    this.zone = "coach";
    this.arrived = false;
    this.doorOpen = false;
    return this.boardView();
  }
  boardView(): Arrival {
    return { x: coachX, y: 0, z: -1.45, angle: Math.PI };
  }
  sit(p: Point) {
    this.seat = doorNumber(p.x);
    this.announced = false;
    this.seatedTime = 0;
    this.arrived = false;
    return {
      x: this.seatX - 1.82 * this.seatSide,
      y: 0,
      z: 1.5,
      angle: (-Math.PI / 2) * this.seatSide,
    };
  }
  ask() {
    this.announced = true;
  }
  stand() {
    this.seat = undefined;
    this.announced = false;
  }
  depart(destination: Stop) {
    if (
      !this.sitting ||
      destination === this.town ||
      destination < -1 ||
      destination > 1
    ) {
      return;
    }
    this.to = destination;
    this.riding = 0;
  }
  arrive() {
    if (this.to === undefined) {
      return;
    }
    this.town = this.to;
    this.to = undefined;
    this.arrived = true;
    if (this.town === -1) {
      this.lead = trainStop;
      this.hold = 8;
      this.trainDoors = 1;
    }
    this.stand();
  }
  alight(): Arrival {
    this.arrived = false;
    if (this.town === -1) {
      this.enterDoor();
      this.ascending = false;
      return { ...boarding, y: platformHeight, angle: 0 };
    }
    this.zone = "village";
    this.landmark = "platform";
    this.portStop = "platform";
    return { x: townX(this.town), y: 0, z: 13.12, angle: 0 };
  }

  legal(p: Point) {
    if (this.onRoad) {
      return countryFree(p);
    }
    if (this.zone === "coach") {
      return aisle(p);
    }
    if (this.zone === "village") {
      const x = p.x - townX(this.town);
      return this.streetPlan.allows(x, p.z);
    }
    if (!this.atStation) {
      return false;
    }
    if (p.z < 92.71 && p.x > 23 && this.opening < 0.92) {
      return p.z < 91.2 && distance(p, sites.station) < 2.6;
    }
    return onStairs(p) || onPlatform(p);
  }
  // Only the four open gates connect different walking surfaces. The
  // train carriage shares its X coordinate with a bend, but lives indoors.
  private entersRoad(from: Point, next: Point) {
    function crosses(gate: Point, direction: 1 | -1, halfWidth = 1.64) {
      return (
        (from.x - gate.x) * direction <= 0 &&
        (next.x - gate.x) * direction > 0 &&
        Math.abs(next.z - gate.z) <= halfWidth &&
        countryFree(next)
      );
    }
    if (this.zone === "grounds") {
      return crosses(gates.castle, 1, passWidth);
    }
    if (this.zone !== "village") {
      return false;
    }
    return this.town === 1
      ? crosses(gates.harbour, -1)
      : crosses(gates.west, -1) || crosses(gates.east, 1);
  }

  crossRoad(pos: Point, next: Point) {
    if (!this.onRoad) {
      if (!this.entersRoad(pos, next)) {
        return false;
      }
      this.zone = "road";
      this.town = -1;
    }
    if (
      next.x <= gates.castle.x &&
      Math.abs(next.z - gates.castle.z) <= passWidth
    ) {
      this.reset();
      return true;
    }
    const enteringHarbour = next.x >= gates.harbour.x;
    const enteringGarden = next.x >= gates.west.x && next.x <= gates.east.x;
    if (enteringHarbour || enteringGarden) {
      const gate = enteringHarbour
        ? gates.harbour
        : pos.x <= gates.west.x
          ? gates.west
          : gates.east;
      if (Math.abs(next.z - gate.z) <= 1.64) {
        this.town = enteringHarbour ? 1 : 0;
        this.alight();
      }
    }
    return true;
  }

  move(pos: Point, next: Point) {
    const wasOnRoad = this.onRoad;
    // Holding just left or right while already on the path follows its
    // bends at constant speed. A side step is always free to leave it.
    if (
      wasOnRoad &&
      Math.abs(next.z - pos.z) < 0.00001 &&
      roadGap(pos) < 1.03
    ) {
      const dx = next.x - pos.x;
      const start = roadAt(pos.x).z;
      const dz = roadAt(next.x).z - start;
      if (dz !== 0) {
        next.x = pos.x + (dx * Math.abs(dx)) / Math.hypot(dx, dz);
        next.z = roadAt(next.x).z + pos.z - start;
      }
    }
    if (this.crossRoad(pos, next)) {
      if (wasOnRoad && this.onRoad) {
        countrySlide(pos, next);
      }
      return true;
    }
    if (!this.locked) {
      return false;
    }
    if (this.atStation && next.z < 90.55 && pos.z <= 91.5 && next.z < pos.z) {
      this.zone = "grounds";
      this.doorOpen = false;
      return true;
    }
    if (this.atStation && pos.z < 91.25 && next.z <= 91.24) {
      next.x = Math.max(24.68, Math.min(26.32, next.x));
      return true;
    }
    if (!this.legal(next)) {
      if (this.legal({ x: next.x, z: pos.z })) {
        next.z = pos.z;
      } else if (this.legal({ x: pos.x, z: next.z })) {
        next.x = pos.x;
      } else {
        next.x = pos.x;
        next.z = pos.z;
      }
    }
    return true;
  }
  height(p: Point) {
    if (this.onRoad) {
      return countryHeight(p.x, p.z);
    }
    if (this.atStation) {
      return rampHeight(p);
    }
    if (this.abroad) {
      return 0;
    }
  }
  blocks(p: Foot) {
    if (this.zone === "coach") {
      const x = p.x - coachX;
      return (
        Math.abs(x) > 9.6 ||
        Math.abs(p.z) > 3.83 ||
        p.y > 4.18 ||
        p.y < 0.18 ||
        (p.z > -0.44 &&
          (Math.abs(Math.abs(x) - 3) < 0.15 || Math.abs(x) > 8.95))
      );
    }
    if (
      this.onRoad ||
      (countryLane(p.x) && p.x >= gates.castle.x && roadGap(p) < 4)
    ) {
      return countryBlocks(p);
    }
    if (this.zone === "village") {
      const x = p.x - townX(this.town);
      if (this.town === 1 && p.z < -19) {
        // Keep the third-person camera over the sea while looking inland.
        return p.y < 0.24 || (p.y < 25 && Math.hypot(x + 10, p.z + 34) < 3.86);
      }
      return p.y < 0.25 || !this.streetPlan.allows(x, p.z, 0.12);
    }
    if (this.atStation) {
      if (p.z > track(p.x) - 1.51 && p.y > 17) {
        return true;
      }
      if (p.z > 95.84 && p.x >= 2 && p.x <= 25.8 && p.y >= 17 && p.y < 19) {
        return true;
      }
      if (p.x > 22.75 && p.z > 91.2 && p.z < 96.22 && p.y < 5.4) {
        return (
          p.x > 27.55 ||
          p.z > 95.81 ||
          p.y > 4.47 ||
          (Math.abs(p.z - 91.5) < 0.4 && Math.abs(p.x - 25.5) > 1.08)
        );
      }
      return p.y < 0.24;
    }
  }
}
