import { fittings } from "./furnishPlan";
import {
  bannerZ,
  bayCentre,
  bayClearance,
  exitBay,
  flagApproach,
  inBay,
  secretName,
  type SecretDoors,
} from "./secretPlan";
import { annexFittings } from "./annexFittings";
import type { Point } from "../land";

export type Side = -1 | 1;
export const sides = [-1, 1] as const;
export const galleryGate = 27.96;
export const galleryZ = -15.3;
export const upperJunction = -69.96;
export const northBridge = upperJunction - 8;
export const southThreshold = -16.3;
export const northThreshold = upperJunction - 2.2;
export const stairStart = -35;
export const stairEnd = -46;
export const outerAxis = 33;
export const innerAxis = 7;
export const annexCentre = 15.5;
export const annexZ = -24.1;
export const annexDoor = -25;

const rooms = [
  { x: 30, z: -26, y: 4, width: 14, depth: 10, height: 6.3 },
  { x: outerAxis, z: -55, y: 9, width: 10, depth: 12, height: 6.5 },
  { x: outerAxis, z: northBridge, y: 9, width: 10, depth: 10, height: 7.5 },
];

const details = [
  {
    title: "Совиная почта",
    icon: "wing",
    action: "Отправить письма",
    prop: [-4.3, 1.64, 2.95],
  },
  {
    title: "Мастерская карт",
    icon: "compass",
    action: "Раскрутить глобус",
    prop: [-3.11, 2.27, -3.5],
  },
  {
    title: "Музыкальная башня",
    icon: "bells",
    action: "Сыграть на органе",
    prop: [0, 1.13, -3.58],
  },
  {
    title: "Чайная с камином",
    icon: "potion",
    action: "Налить чай",
    prop: [4.26, 1.34, 3.23],
  },
  {
    title: "Зимний сад",
    icon: "spring",
    action: "Разбудить цветы",
    prop: [-3.15, 1.5, -3.4],
  },
  {
    title: "Мастерская часов",
    icon: "star8",
    action: "Завести часы",
    prop: [0, 1.37, -3.72],
  },
] as const;

export const mainRooms = details.map((detail, id) => {
  const side: Side = id < 3 ? -1 : 1;
  const index = id % 3;
  const plan = rooms[index];
  const x = side * plan.x;
  const { y, z } = plan;
  const [dx, dy, dz] = detail.prop;
  return {
    ...plan,
    ...detail,
    x,
    side,
    index,
    id,
    floor: index === 0 ? 1 : 2,
    teacher: side < 0 ? "Западное крыло" : "Восточное крыло",
    desk: { x, y, z, angle: Math.atan2(-dx, -dz) },
    focus: { x: x + dx, y: y + dy, z: z + dz },
    solids: fittings(side, index),
  };
});
export const annexes = sides.map((side, i) => {
  const x = side * annexCentre;
  return {
    x,
    y: 4,
    z: annexZ,
    width: 15,
    depth: 6.4,
    height: 7.35,
    title: side < 0 ? "Почтовый архив" : "Пекарня",
    icon: side < 0 ? "letter" : "star8",
    action: side < 0 ? "Разобрать письма" : "Испечь печенье",
    teacher: side < 0 ? "Западное крыло" : "Восточное крыло",
    side,
    index: 3,
    id: details.length + i,
    floor: 1,
    desk: { x, y: 4, z: annexZ, angle: (side * Math.PI) / 2 },
    solids: annexFittings(side),
  } as const;
});
export const wingStops = [...mainRooms, ...annexes];
export type Workshop = (typeof mainRooms)[number];
export type WingStop = (typeof wingStops)[number];

// Keep the atlas names even after a visit. Only the destination changes
// when a player opens the passage in their own wing.
export const galleryHalls = sides.map((side, i) => {
  const desk = flagApproach(side);
  return {
    id: wingStops.length + i,
    side,
    floor: 2,
    title: side < 0 ? "Лазурный зал" : "Алый зал",
    icon: "hall",
    teacher: side < 0 ? "Западное крыло" : "Восточное крыло",
    action: side < 0 ? "Западная галерея" : "Восточная галерея",
    desk,
    interior: { ...desk, x: bayCentre * side },
  } as const;
});
export const wingDestinations = [...wingStops, ...galleryHalls];
type WingDestination = (typeof wingDestinations)[number];

// Each upper passage starts at a workshop's outer wall. The gallery
// widens into a public antechamber before the hidden entrance.
export const bridgeStart = outerAxis + 5;
export const vestibuleStart = bridgeStart + 12;
export const vestibuleEnd = vestibuleStart + 8;
export const sealLine = vestibuleEnd - 1.44;
export const houseGalleries = [
  {
    house: "grove",
    rise: 0,
    via: mainRooms[4],
    bridge: "Липовая галерея",
    foyer: "Зал лунных листьев",
    hint: "Разбуди лунный цветок",
  },
  {
    house: "star",
    rise: 5,
    via: mainRooms[2],
    bridge: "Звёздная галерея",
    foyer: "Зал созвездий",
    hint: "Встань по центру ковра",
  },
  {
    house: "tide",
    rise: 0,
    via: mainRooms[1],
    bridge: "Галерея приливов",
    foyer: "Зал жемчужин",
    hint: "Раскрой раковину у входа",
  },
] as const;

export function galleryAt(p: Point) {
  const x = Math.abs(p.x);
  if (x <= bridgeStart || x > sealLine) {
    return;
  }
  const halfWidth = x < vestibuleStart ? 2 : 4;
  return houseGalleries.find(
    ({ via }) => via.side * p.x > 0 && Math.abs(p.z - via.z) <= halfWidth,
  );
}

export function galleryFloor(point: Point) {
  const gallery = galleryAt(point);
  if (!gallery) {
    return;
  }
  const span =
    (Math.abs(point.x) - bridgeStart) / (vestibuleStart - bridgeStart);
  return gallery.via.y + gallery.rise * Math.min(1, span);
}

export function wingRoom(p: Point) {
  if (Math.abs(p.x) < 8 || p.z > annexZ + 3.2 || p.z < northBridge - 5) {
    return;
  }
  return wingStops.find(
    (room) =>
      Math.abs(room.x - p.x) <= room.width / 2 &&
      Math.abs(room.z - p.z) <= room.depth / 2,
  );
}

export function wingEntrance(side: Side) {
  return { x: side * galleryGate, y: 4, z: galleryZ };
}

// The walls, the collision surfaces and the guided path share these axes.
// A small overlap at each threshold keeps diagonal steps on the same floor.
export function wingAt(p: Point) {
  if (inBay(p)) {
    return true;
  }
  const x = Math.abs(p.x);
  const z = p.z;
  if (x > bridgeStart) {
    return !!galleryAt(p);
  }
  if (x < innerAxis - 2 || z > southThreshold || z < northBridge - 5) {
    return false;
  }
  if (x >= 8 && x < 23 && Math.abs(z - annexZ) <= 3.2) {
    return true;
  }
  if (z >= -21) {
    return Math.abs(x - galleryGate) <= 2;
  }
  if (z >= -31) {
    return x >= 23 && x <= 37;
  }
  if (z >= -49) {
    return Math.abs(x - outerAxis) <= 2;
  }
  if (z >= -61) {
    return Math.abs(x - outerAxis) <= 5;
  }
  if (z <= northBridge + 5 && x >= 28) {
    return true;
  }
  if (z <= northThreshold && x < 28) {
    return (
      (x <= innerAxis + 2 && z >= northBridge - 2) ||
      (z >= northBridge - 2 && z <= northBridge + 2 && x <= 28)
    );
  }
  return Math.abs(x - outerAxis) <= 2;
}

export function wingFloor(z: number) {
  return (
    4 + 5 * Math.max(0, Math.min(1, (stairStart - z) / (stairStart - stairEnd)))
  );
}

export function wingLocation(p: Point) {
  if (inBay(p)) {
    return secretName(p.x);
  }
  const gallery = galleryAt(p);
  if (gallery) {
    return Math.abs(p.x) < vestibuleStart ? gallery.bridge : gallery.foyer;
  }
  const room = wingRoom(p);
  if (room) {
    return room.title;
  }
  if (p.z < stairStart && p.z > stairEnd) {
    return p.x < 0 ? "Западная лестница" : "Восточная лестница";
  }
  if (Math.abs(p.x) < 28 && p.z < northThreshold) {
    return "Северная галерея";
  }
  return p.x < 0 ? "Западное крыло" : "Восточное крыло";
}

export function wingOpen(p: Point, lens: boolean) {
  const passage = bayClearance(p, lens);
  if (passage !== undefined) {
    return passage;
  }
  const x = Math.abs(p.x);
  const { z } = p;
  const inset = lens ? 0.37 : 0.52;
  const gap = 1.9 - inset;
  const gallery = galleryAt(p);
  if (gallery) {
    const across = Math.abs(z - gallery.via.z);
    if (x < vestibuleStart + inset) {
      return across < gap;
    }
    return across < (lens ? 3.64 : 2.45);
  }
  if (z > -21 - inset && x >= 23) {
    return Math.abs(x - galleryGate) < (z > -17.5 ? gap - 0.18 : gap);
  }
  const room = wingRoom(p);
  if (room) {
    if (
      !lens &&
      room.solids.some(
        ([dx, dz, r]) =>
          Math.hypot(p.x - room.x - dx, z - room.z - dz) < r + 0.29,
      )
    ) {
      return false;
    }
    const offset = Math.abs(p.x - room.x);
    if (room.index === 3) {
      return x > 23 - inset
        ? Math.abs(z - annexDoor) < gap
        : offset < room.width / 2 - inset &&
            Math.abs(z - room.z) < room.depth / 2 - inset;
    }
    if (offset > room.width / 2 - inset) {
      if (x > outerAxis && houseGalleries.some(({ via }) => via === room)) {
        return Math.abs(z - room.z) < gap;
      }
      if (room.index === 0 && x < 30) {
        return Math.abs(z - annexDoor) < gap;
      }
      return room.index === 2 && x < outerAxis && Math.abs(z - room.z) < gap;
    }
    if (Math.abs(z - room.z) > room.depth / 2 - inset) {
      return (room.index !== 2 || z > room.z) && Math.abs(x - outerAxis) < gap;
    }
    return true;
  }
  if (z < -61 && x < 28) {
    const cross = Math.abs(z - northBridge);
    if (z > northThreshold - 0.5) {
      return Math.abs(x - innerAxis) < gap;
    }
    return (
      (cross < gap && x > innerAxis) ||
      (Math.abs(x - innerAxis) < gap && z > northBridge - gap)
    );
  }
  return (
    Math.abs(x - outerAxis) <
    (z < stairStart && z > stairEnd ? gap - 0.12 : gap)
  );
}

export function wingAction(p: Point) {
  const room = wingRoom(p);
  if (
    room &&
    "focus" in room &&
    Math.hypot(p.x - room.focus.x, p.z - room.focus.z) < 3.05
  ) {
    return room;
  }
}

// Order from the owl / garden arcade towards the teaching wing. In each
// room the route bends through the clear aisle between the furnishings.
function itinerary(side: Side) {
  const stops = [
    [galleryGate, galleryZ],
    [galleryGate, -26],
    [30, -26],
    [outerAxis, -26],
    [outerAxis, stairStart],
    [outerAxis, stairEnd],
    [outerAxis, -55],
    [outerAxis, bannerZ],
    [outerAxis, northBridge],
    [innerAxis, northBridge],
    [innerAxis, upperJunction],
  ];
  return stops.map(([x, z]) => ({ x: x * side, y: wingFloor(z), z }));
}
const west = itinerary(-1);
const east = itinerary(1);

function alongWing(
  side: Side,
  from: Point,
  to: WingDestination | "front" | "school",
): (Point & { y: number })[] {
  const inAnnex = wingRoom(from)?.index === 3;
  const toAnnex = typeof to === "object" && "index" in to && to.index === 3;
  const branch = [
    { x: side * galleryGate, y: 4, z: annexDoor },
    { x: side * 21.6, y: 4, z: annexDoor },
    { x: side * 19.7, y: 4, z: annexZ },
    { x: side * annexCentre, y: 4, z: annexZ },
  ];
  if (inAnnex && toAnnex) {
    return [branch[3]];
  }
  if (toAnnex) {
    if (wingRoom(from)?.index === 0 && Math.abs(from.x) < galleryGate) {
      return branch.slice(1);
    }
    const approach = alongWing(side, from, mainRooms[side < 0 ? 0 : 3]);
    return [...approach, ...branch];
  }
  if (inAnnex) {
    const exit = branch.slice(0, 3).reverse();
    return [...exit, ...alongWing(side, branch[0], to)];
  }
  const path = side < 0 ? west : east;
  const end =
    to === "front"
      ? 0
      : to === "school"
        ? path.length - 1
        : path.findIndex(({ x, z }) => x === to.desk.x && z === to.desk.z);
  let nearest = Infinity;
  let start = 0;
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i];
    const b = path[i + 1];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const t = Math.max(
      0,
      Math.min(
        1,
        ((from.x - a.x) * dx + (from.z - a.z) * dz) / (dx * dx + dz * dz),
      ),
    );
    const distance = Math.hypot(a.x + t * dx - from.x, a.z + t * dz - from.z);
    if (distance < nearest) {
      nearest = distance;
      start = i + t;
    }
  }
  const ascending = start <= end;
  const next = ascending ? Math.ceil(start) : Math.floor(start);
  const route = ascending
    ? path.slice(next, end + 1)
    : path.slice(end, next + 1).reverse();
  if (
    route.length > 1 &&
    Math.hypot(route[0].x - from.x, route[0].z - from.z) < 0.4
  ) {
    route.shift();
  }
  return route;
}

// From a corner of a workshop the next point on the central aisle can
// lie beyond a cabinet or a door jamb. Only then search the local floor.
function clearSegment(from: Point, to: Point) {
  const count = Math.ceil(Math.hypot(to.x - from.x, to.z - from.z) / 0.035);
  for (let i = 1; i <= count; i++) {
    const t = i / count;
    const point = {
      x: from.x + (to.x - from.x) * t,
      z: from.z + (to.z - from.z) * t,
    };
    if (
      point.z > southThreshold &&
      Math.abs(Math.abs(point.x) - galleryGate) < 1.4
    ) {
      continue;
    }
    if (!wingAt(point) || !wingOpen(point, false)) {
      return false;
    }
  }
  return true;
}

type Step = Point & { previous?: Step };
function aisleCorners(step: Step, room: WingStop) {
  const { x, y, z } = room.desk;
  const path = [{ x, z, y }];
  let corner = step;
  while (corner.previous) {
    path.push({ x: corner.x, z: corner.z, y });
    let prev = corner.previous;
    while (prev.previous && clearSegment(prev.previous, corner)) {
      prev = prev.previous;
    }
    corner = prev;
  }
  return path.reverse();
}

function reachAisle(from: Point, room: WingStop) {
  const { desk } = room;
  if (clearSegment(from, desk)) {
    return [desk];
  }
  const queue: Step[] = [from];
  const grid = 0.125;
  const directions = [
    [grid, 0],
    [-grid, 0],
    [0, grid],
    [0, -grid],
  ];
  const keyOf = (p: Point) =>
    Math.round(p.x / grid) + "," + Math.round(p.z / grid);
  const seen = new Set([keyOf(from)]);
  for (const step of queue) {
    for (const [dx, dz] of directions) {
      const next = { x: step.x + dx, z: step.z + dz, previous: step };
      const key = keyOf(next);
      if (
        seen.has(key) ||
        wingRoom(next) !== room ||
        !clearSegment(step, next)
      ) {
        continue;
      }
      seen.add(key);
      if (clearSegment(next, desk)) {
        return aisleCorners(next, room);
      }
      queue.push(next);
    }
  }
  return [];
}

export function wingTrail(
  side: Side,
  from: Point,
  to: WingDestination | "front" | "school",
  secrets?: SecretDoors,
): (Point & { y: number })[] {
  if (typeof to === "object" && "interior" in to && secrets?.wing(side).open) {
    // Replanning midway through the doorway must not point back at the flag.
    if (Math.abs(from.x) >= outerAxis && clearSegment(from, to.interior)) {
      return [to.interior];
    }
    if (inBay(from)) {
      // Reuse the detour around the plinth, but stay inside this hall.
      return [...exitBay(side, from).slice(0, -1), to.interior];
    }
    return [...wingTrail(side, from, to), to.interior];
  }
  if (inBay(from)) {
    const path = exitBay(side, from);
    return [...path, ...wingTrail(side, path.at(-1)!, to)];
  }
  const gallery = galleryAt(from);
  if (gallery) {
    const room = gallery.via;
    const aisle = { x: from.x, y: galleryFloor(from)!, z: room.z };
    const exit = to === room ? [] : wingTrail(side, room.desk, to);
    return [aisle, room.desk, ...exit];
  }
  const route = alongWing(side, from, to);
  const room = wingRoom(from);
  if (!room || !route.length || clearSegment(from, route[0])) {
    return route;
  }
  const approach = reachAisle(from, room);
  if (to === room || !approach.length) {
    return approach;
  }
  const exit = alongWing(side, room.desk, to);
  if (exit[0]?.x === room.x && exit[0]?.z === room.z) {
    exit.shift();
  }
  return [...approach, ...exit];
}
