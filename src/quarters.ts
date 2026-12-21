import { houses, type House } from "./houses";
import {
  galleryAt,
  houseGalleries,
  sealLine,
  wingOpen,
} from "./castle/wingPlan";
import { chambers, type Point } from "./land";
import type { Save } from "./rules";

const radius = 11.6;
const wall = -3.48;
const stairLeft = 2.1;
const rise = 4.2;
const landing = 8.5;
const lowerEnd = 2;
const threshold = 11;
const hall = chambers.hall;
interface Layout {
  stairs: 1 | -1;
  hearth: number;
  furniture: [number, number, number][];
  lantern: [number, number, number, number];
  colour: number;
}

// Coordinates of solid furniture and lamps match the four individual sets.
// Entries in furniture give the centre (x, depth) and the collision radius.
const layouts: Record<House["id"], Layout> = {
  wing: {
    stairs: 1,
    hearth: 5.25,
    furniture: [
      [-3.61, 2.25, 0.79],
      [-3.61, 8.44, 0.79],
    ],
    lantern: [1.55, 4.2, -4.55, 27],
    colour: 0xffcb83,
  },
  grove: {
    stairs: -1,
    hearth: 7.2,
    furniture: [
      [2.7, 5, 0.79],
      [2.1, 9.2, 0.79],
      [3.38, 2.35, 0.93],
    ],
    lantern: [0.25, 4.12, -3.2, 26],
    colour: 0xd9ff8a,
  },
  star: {
    stairs: 1,
    hearth: 8.66,
    furniture: [
      [-2.2, 9.56, 0.79],
      [-3.15, 6.54, 0.79],
      [-2.04, 3.75, 1.35],
    ],
    lantern: [0, 5.3, -5.5, 32],
    colour: 0x9b86ff,
  },
  tide: {
    stairs: -1,
    hearth: 2.14,
    furniture: [
      [2.28, 1.52, 0.79],
      [2.96, 4.15, 0.79],
      [2.76, 7.55, 1.19],
    ],
    lantern: [3.3, 2.95, -6.34, 29],
    colour: 0x59dfff,
  },
};

// In every residence, depth zero is the lounge door. Only the first
// entrance opens onto the circular library. The others face the bridges.
export const secretDoors = houses.map((house) => {
  const gallery = houseGalleries.find((entry) => entry.house === house.id);
  const section = gallery ? undefined : 9;
  const angle = gallery ? (gallery.via.side * Math.PI) / 2 : 1.5 * Math.PI;
  const origin = gallery
    ? {
        x: gallery.via.side * (sealLine - wall),
        y: gallery.via.y + gallery.rise,
        z: gallery.via.z,
      }
    : { x: hall.x - radius, y: hall.y, z: hall.z };
  const sin = Math.sin(angle);
  const cos = Math.cos(angle);
  function world(x: number, depth: number, y = 0) {
    return {
      x: origin.x + x * cos + depth * sin,
      y: origin.y + y,
      z: origin.z + x * sin - depth * cos,
    };
  }
  function local(point: Point) {
    const x = point.x - origin.x;
    const z = point.z - origin.z;
    return { x: x * cos + z * sin, depth: x * sin - z * cos };
  }
  return {
    house,
    section,
    gallery,
    floor: origin.y,
    world,
    local,
    angle,
    layout: layouts[house.id],
    approach: { ...world(0, -5.43), angle: -angle },
  };
});
export type Door = (typeof secretDoors)[number];
export type Position = Point & { y: number };
type Spot = { x: number; depth: number };

// Each spell starts at the magical furnishing. Its range extends into
// the central aisle, so either dormitory can reach it from the door.
const activities = {
  wing: { x: -0.95, depth: 5.73, y: 3.49, action: "Позвать сокола" },
  grove: { x: 2.62, depth: 2.77, y: 1.26, action: "Пробудить бабочек" },
  star: { x: -1.9, depth: 3.75, y: 1.56, action: "Вызвать комету" },
  tide: { x: 2.76, depth: 7.55, y: 1.41, action: "Взяться за штурвал" },
};

const alignment = 0.92;
export const bedCentres = [-3, 0, 3];
const cabinetOffset = 1.7;
export const broomCabinet = {
  x: -4.36,
  depth: threshold + cabinetOffset,
  localZ: -cabinetOffset,
  halfWidth: 1.08,
  halfDepth: 0.39,
};

function inCabinet(spot: Spot, margin: number) {
  return (
    spot.x < broomCabinet.x + broomCabinet.halfDepth + margin &&
    Math.abs(spot.depth - broomCabinet.depth) < broomCabinet.halfWidth + margin
  );
}

function inEntry({ x, depth }: Spot) {
  return depth > wall && depth <= 0.35 && Math.abs(x) < 0.89;
}

function stairs({ x, depth }: Spot, layout: Layout) {
  return x * layout.stairs > stairLeft && depth > lowerEnd && depth < landing;
}

function level(spot: Spot, high: boolean, layout: Layout) {
  if (stairs(spot, layout)) {
    return (rise * (spot.depth - lowerEnd)) / (landing - lowerEnd);
  }
  return high && spot.depth >= landing ? rise : 0;
}

function walkable(spot: Spot, boy: boolean, high: boolean, door: Door) {
  const { layout } = door;
  const { depth } = spot;
  const x = spot.x * layout.stairs;
  const across = Math.abs(x);
  if (depth <= 0.35) {
    if (door.gallery && depth <= wall) {
      const point = door.world(spot.x, depth);
      return galleryAt(point) === door.gallery && wingOpen(point, false);
    }
    return inEntry(spot) || Math.hypot(radius + depth, x) < 8.26;
  }
  if (across > 4.39 || depth > 15.05) {
    return false;
  }
  if (depth > threshold - 0.36) {
    const atDoor = depth < threshold + 0.39;
    return boy === high && (!atDoor || across < 0.86) && !inCabinet(spot, 0.34);
  }
  if (depth >= landing && high) {
    return x >= -1.12 && (depth > landing + 0.35 || x > stairLeft + 0.33);
  }
  if (depth > lowerEnd - 0.14 && x > stairLeft - 0.34) {
    return boy && x > stairLeft + 0.34 && depth < landing;
  }
  if (x < -3.42 && Math.abs(depth - layout.hearth) < 1.76) {
    return false;
  }
  return !layout.furniture.some(
    ([cx, cz, radius]) => Math.hypot(spot.x - cx, depth - cz) < radius + 0.33,
  );
}

export function nearBook(point: Point) {
  if (point.z > hall.z + 2.4) {
    return;
  }
  return secretDoors.find((door) => {
    const loc = door.local(point);
    return Math.abs(loc.x) < 1.9 && loc.depth > -6.34 && loc.depth < wall;
  });
}

export class Quarters {
  door?: Door;
  amount = 0;
  spell = 0;
  pearl = 0;
  private shellOpen = false;
  private starOffset = 1;
  private closing = false;
  constructor(private save: Save) {}
  get base() {
    return this.door?.floor ?? hall.y;
  }
  reset() {
    this.door = undefined;
    this.amount = 0;
    this.spell = 0;
    this.pearl = 0;
    this.shellOpen = false;
    this.starOffset = 1;
    this.closing = false;
  }

  gateHint(id: House["id"]) {
    if (id === "tide" && this.shellOpen) {
      return "Вставь жемчужину в замок";
    }
    if (id === "star" && this.starOffset === 0) {
      return "Звёзды совпали! Поверни диск";
    }
    return (
      houseGalleries.find((entry) => entry.house === id)?.hint ??
      "Найди книгу с крыльями"
    );
  }

  gateAction(door: Door) {
    switch (door.house.id) {
      case "wing":
        return "Книга";
      case "grove":
        return "Разбудить цветок";
      case "tide":
        return this.shellOpen ? "Вставить жемчужину" : "Раскрыть раковину";
      case "star":
        return this.starOffset === 0 ? "Повернуть диск" : "Настроить диск";
    }
  }

  get dial() {
    return this.starOffset;
  }

  // The disc follows the wizard as they take a step left or right.
  private aim(door: Door, pos: Point) {
    const across = door.local(pos).x;
    if (Math.abs(across) <= alignment) {
      return 0;
    }
    return Math.sign(across) * Math.min(1, Math.abs(across) - alignment + 0.2);
  }

  unlock(door: Door, pos: Point) {
    if (door.house.id !== this.save.house) {
      return "locked";
    }
    if (door.house.id === "star" && this.aim(door, pos) !== 0) {
      return "align";
    }
    if (door.house.id === "tide" && !this.shellOpen) {
      this.shellOpen = true;
      return "pearl";
    }
    this.open(door);
    return "opened";
  }

  activity(pos: Position) {
    if (!this.door || this.room(pos) !== "lounge") {
      return;
    }
    const { x, depth } = this.door.local(pos);
    const prop = activities[this.door.house.id];
    if (Math.hypot(prop.x - x, prop.depth - depth) <= 3.35) {
      return prop;
    }
  }

  enchant() {
    this.spell = 1;
  }

  open(door: Door) {
    if (door.house.id !== this.save.house) {
      return false;
    }
    this.door = door;
    this.closing = false;
    return true;
  }
  update(dt: number, pos: Point) {
    this.spell = Math.max(0, this.spell - dt / 6);
    if (this.shellOpen && !this.door && nearBook(pos)?.house.id !== "tide") {
      this.shellOpen = false;
    }
    this.pearl = Math.max(
      0,
      Math.min(1, this.pearl + (this.shellOpen ? dt : -dt) / 0.65),
    );
    if (!this.door && this.save.house === "star") {
      const entrance = nearBook(pos);
      this.starOffset =
        entrance?.house.id === "star" ? this.aim(entrance, pos) : 1;
    }
    const door = this.door;
    if (!door) {
      return;
    }
    const { x, depth } = door.local(pos);
    if (depth < -7.46 || (depth < wall && Math.abs(x) > 3.05)) {
      this.closing = true;
    }
    if (this.closing && depth > -5.48 && Math.abs(x) < 1.62) {
      this.closing = false;
    }
    const step = dt / 1.26;
    this.amount = Math.max(
      0,
      Math.min(1, this.amount + (this.closing ? -step : step)),
    );
    if (this.amount === 0 && this.closing) {
      this.reset();
    }
  }
  inside(point: Point) {
    const spot = this.door?.local(point);
    if (
      spot &&
      spot.depth > wall &&
      spot.depth < 18.6 &&
      Math.abs(spot.x) < (spot.depth > 0 ? 4.8 : 1.2)
    ) {
      return spot;
    }
  }
  room(pos: Position) {
    const spot = this.inside(pos);
    if (!spot) {
      return;
    }
    if (spot.depth < 0) {
      return "passage";
    }
    if (spot.depth > threshold) {
      return pos.y > this.base + rise / 2 ? "boys" : "girls";
    }
    if (
      (this.door && stairs(spot, this.door.layout)) ||
      pos.y > this.base + rise / 2
    ) {
      return "stairs";
    }
    return "lounge";
  }
  canChange(pos: Position) {
    const room = this.room(pos);
    return !room || room === "passage" || room === "lounge";
  }
  get boy() {
    return this.save.hero === 1;
  }
  nearBrooms(pos: Position) {
    const spot = this.inside(pos);
    const upperFloor = pos.y > this.base + rise / 2;
    return (
      !!spot &&
      spot.x < -1.78 &&
      spot.depth > threshold + 0.39 &&
      spot.depth < 13.43 &&
      this.boy === upperFloor
    );
  }
  bedAt(pos: Position) {
    const spot = this.inside(pos);
    if (!spot || spot.depth < 12.83 || this.nearBrooms(pos)) {
      return;
    }
    const index = bedCentres.findIndex((x) => Math.abs(x - spot.x) < 1.36);
    return index >= 0 ? index : undefined;
  }
  get bed() {
    return this.save.beds?.[this.save.hero];
  }
  chooseBed(index: number) {
    if (
      this.bed !== undefined ||
      !this.save.house ||
      !Number.isInteger(index) ||
      index < 0 ||
      index >= bedCentres.length
    ) {
      return false;
    }
    this.save.beds ??= {};
    this.save.beds[this.save.hero] = index;
    return true;
  }

  // At the landing the two floors overlap in plan. Use the previous
  // elevation, including while jumping, to stay on the correct one.
  move(pos: Position, next: Position) {
    if (!this.door || this.amount < 0.96) {
      return false;
    }
    const door = this.door;
    const start = door.local(pos);
    const final = door.local(next);
    if (
      !this.inside(pos) &&
      !inEntry(final) &&
      !(
        start.depth > wall - 0.9 &&
        start.depth <= wall &&
        Math.abs(start.x) < 1.12
      )
    ) {
      return false;
    }
    let elevation = pos.y - this.base;
    const count = Math.max(
      1,
      Math.ceil(
        Math.hypot(final.x - start.x, final.depth - start.depth) / 0.11,
      ),
    );
    const dx = (final.x - start.x) / count;
    const forward = (final.depth - start.depth) / count;
    const step = (x: number, depth: number) => {
      const candidate = { x, depth };
      const high = elevation > rise / 2;
      if (!walkable(candidate, this.boy, high, door)) {
        return;
      }
      const floor = level(candidate, high, door.layout);
      if (Math.abs(floor - elevation) > 0.18) {
        return;
      }
      start.x = x;
      start.depth = depth;
      elevation = floor;
    };
    for (let i = 0; i < count; i++) {
      step(start.x + dx, start.depth);
      step(start.x, start.depth + forward);
    }
    Object.assign(next, door.world(start.x, start.depth, elevation));
    return true;
  }
  // Map travel must retrace the passage and, upstairs, the flight of
  // stairs. Each passage ends in its own public room.
  exit(pos: Position) {
    const door = this.door;
    const spot = this.inside(pos);
    if (!door || !spot) {
      return [];
    }
    const points: Position[] = [];
    const add = (x: number, depth: number, y = 0) =>
      points.push(door.world(x, depth, y));
    const { depth } = spot;
    const stairX = door.layout.stairs * 3.35;
    const high = pos.y > this.base + rise / 2;
    if (depth > threshold + 0.35) {
      add(0, depth, high ? rise : 0);
    }
    if (depth >= landing && high) {
      add(0, 9.7, rise);
      add(stairX, 9.7, rise);
      add(stairX, landing, rise);
    }
    if (stairs(spot, door.layout) || high) {
      add(stairX, lowerEnd);
      add(stairX, 1.08);
      add(0, 1.08);
    } else if (depth > 0.35) {
      add(0, depth);
    }
    points.push(door.approach);
    return points;
  }
  floor(pos: Position, previous: Position) {
    const local = this.inside(pos);
    if (local && this.door) {
      return (
        this.base +
        level(local, previous.y > this.base + rise / 2, this.door.layout)
      );
    }
  }
  blocksCamera(point: Position) {
    if (!this.door || this.amount < 0.92) {
      return;
    }
    const { x, depth } = this.door.local(point);
    if (depth < wall || depth > 19.6 || Math.abs(x) > 5.8) {
      return;
    }
    const { layout } = this.door;
    const h = point.y - this.base;
    const edge = Math.abs(x);
    if (edge > 4.66 || depth > 18.48 || h < 0.18 || h > 8.04) {
      return true;
    }
    if (inCabinet({ x, depth }, 0.13)) {
      return true;
    }
    if (depth < 0.16) {
      return edge > 1.09 || h > 3.1;
    }
    if (
      depth > landing - 0.12 &&
      h > 3.84 &&
      h < 4.4 &&
      (depth > threshold || x * layout.stairs > -1.64)
    ) {
      return true;
    }
    if (Math.abs(depth - threshold) < 0.22) {
      return edge > 1.07 || (h > 3.09 && h < rise) || h > rise + 3.09;
    }
    if (
      stairs({ x, depth }, layout) &&
      h < level({ x, depth }, false, layout) + 0.21
    ) {
      return true;
    }
    return x * layout.stairs < -3.63 && Math.abs(depth - layout.hearth) < 1.6;
  }
}
