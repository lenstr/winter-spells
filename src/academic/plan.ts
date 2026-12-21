import type { Point } from "../land";
import type { SecretDoors } from "../castle/secretPlan";
import {
  galleryGate,
  galleryFloor,
  galleryZ,
  innerAxis,
  northThreshold,
  northBridge,
  southThreshold,
  upperJunction,
  wingAt,
  wingFloor,
  wingLocation,
  wingOpen,
  wingDestinations,
  wingTrail,
} from "../castle/wingPlan";

export const northDoor = upperJunction + 23;
export const entrance = { x: 0, y: 4, z: northDoor + 3, angle: 0 };

export const subjects = [
  { title: "Травология", teacher: "Профессор Липа", tint: 0x9bfdab },
  { title: "Чары", teacher: "Профессор Светлин", tint: 0xffba70 },
  { title: "Башня звёзд", teacher: "Профессор Астра", tint: 0xa8bcff },
  { title: "Башня ветров", teacher: "Профессор Вихрь", tint: 0x7dfffb },
].map((subject, index) => {
  const left = index % 2 === 0;
  const side = left ? -1 : 1;
  const floor = index < 2 ? 2 : 3;
  const y = floor === 2 ? 9 : 14;
  const z = northDoor - (index < 2 ? 23 : 39);
  const angle = (-side * Math.PI) / 2;
  return {
    ...subject,
    index,
    side,
    floor,
    y,
    z,
    angle,
    desk: { x: side * 17.85, y, z, angle },
    tutor: { x: side * 20.4, y, z: z + side * 1.72 },
  };
});

export const playIndex = 4;
export const firstWingIndex = playIndex + 1;
export function schoolStop(index: number) {
  if (index >= firstWingIndex) {
    return wingDestinations[index - firstWingIndex];
  }
  return index === playIndex ? playRoom : subjects[index];
}
export const playRoom = {
  title: "Сад светлячков",
  teacher: "Игровая",
  floor: 3,
  side: 0,
  index: playIndex,
  z: northDoor - 47.4,
  desk: { x: 0, y: 14, z: northDoor - 47.4, angle: 0 },
};
export function byFireflies(p: Point) {
  return Math.abs(p.x) < 5.92 && p.z < northDoor - 43 && p.z > northDoor - 51;
}

// d is measured in metres past the north arch of the library, along -Z.
// The staircase collision surface passes through the middle of each tread.
export function schoolFloor(p: Point) {
  if (wingAt(p)) {
    return galleryFloor(p) ?? wingFloor(p.z);
  }
  const d = northDoor - p.z;
  if (Math.abs(p.x) > 10) {
    return d < 31 ? 9 : 14;
  }
  return (
    4 +
    Math.max(0, Math.min(5, (d - 4) * 0.5)) +
    Math.max(0, Math.min(5, (d - 26) * 0.5))
  );
}

export function inSchool(p: Point) {
  if (wingAt(p)) {
    return true;
  }
  const d = northDoor - p.z;
  if (d > 41.4 && d < 54.9 && Math.abs(p.x) < 6.27) {
    return true;
  }
  if (d < -1.65 || d > 44.6) {
    return false;
  }
  const x = Math.abs(p.x);
  // The two diagonal common rooms meet the first landing at its
  // outside corners. Only the aisle between the rails belongs to school.
  if (d < 4) {
    return x <= 1.96;
  }
  if (x <= 2.4) {
    return d <= 41.6;
  }
  const off = Math.min(Math.abs(d - 23), Math.abs(d - 39));
  return x <= 11 ? off < 2.3 : x < 23.2 && off < 5.55 && d > 19.38;
}
export function schoolRoom(p: Point) {
  if (wingAt(p)) {
    return;
  }
  const d = northDoor - p.z;
  if (d < -1.65 || d > 44.6) {
    return;
  }
  if (Math.abs(p.x) >= 11 && inSchool(p)) {
    return subjects[(d < 31 ? 0 : 2) + (p.x > 0 ? 1 : 0)];
  }
}
export function nearbyProfessor(p: Point) {
  const room = schoolRoom(p);
  if (room && Math.hypot(room.tutor.x - p.x, room.tutor.z - p.z) < 3.78) {
    return room;
  }
}
export function schoolLocation(p: Point) {
  if (wingAt(p)) {
    return wingLocation(p);
  }
  const d = northDoor - p.z;
  if (d > 41.73 && Math.abs(p.x) < 6.27) {
    return playRoom.title;
  }
  const room = schoolRoom(p);
  if (room) {
    return room.title;
  }
  if (d < 4) {
    return "Учебное крыло";
  }
  if (d < 14 || (d > 26 && d < 36)) {
    return "Парадная лестница";
  }
  return d < 26 ? "Второй этаж" : "Третий этаж";
}

function open(p: Point, lens = false) {
  const x = Math.abs(p.x);
  if (wingAt(p)) {
    return wingOpen(p, lens);
  }
  if (
    p.z > southThreshold &&
    p.z < galleryZ + 0.9 &&
    Math.abs(x - galleryGate) < 2
  ) {
    return true;
  }
  if (
    Math.abs(x - innerAxis) < 1.9 - (lens ? 0.19 : 0.52) &&
    p.z > northThreshold &&
    p.z < upperJunction
  ) {
    return true;
  }
  const d = northDoor - p.z;
  const inset = lens ? 0.12 : 0.46;
  if (d < -1.65) {
    return Math.hypot(p.x, p.z + 37.4) < 8.26;
  }
  if (d < 0.7) {
    return x < 1.6 - inset;
  }
  if (
    d > 41.5 + inset &&
    x < 6.12 - inset &&
    d < (lens ? 54.61 : 50.52) - inset
  ) {
    return true;
  }
  if (d >= 41.5 - inset && d <= 41.5 + inset && x < 1.82 - inset) {
    return true;
  }
  if (d < 41.5 - inset && x < 2.4 - inset) {
    return true;
  }
  const off = Math.min(Math.abs(d - 23), Math.abs(d - 39));
  if (x < 10.5) {
    return off < 2.2 - inset;
  }
  if (x < 11.55) {
    return off < 1.6 - inset;
  }
  if (x > 23 - inset || off > 5.5 - inset || off + x > 26.7 - inset) {
    return false;
  }
  if (lens) {
    return true;
  }
  // Leave the aisles clear of the furniture, the teacher and the model
  // on the back wall. The width here matches the gaps between desks.
  if (x > 20 || (x > 13.4 && off > 1.92)) {
    return false;
  }
  const subject = subjects[(d < 31 ? 0 : 2) + (p.x > 0 ? 1 : 0)];
  return (
    off < 3.51 &&
    Math.hypot(p.x - subject.tutor.x, p.z - subject.tutor.z) > 0.88
  );
}

export function schoolMove(pos: Point, next: Point, secrets?: SecretDoors) {
  const throughGallery =
    pos.z >= southThreshold &&
    pos.z < galleryZ + 0.9 &&
    Math.abs(Math.abs(pos.x) - galleryGate) < 2.1 &&
    next.z <= southThreshold;
  if (!inSchool(pos) && !throughGallery) {
    const threshold = northDoor + 1.65;
    const throughArch =
      pos.z >= threshold &&
      pos.z < northDoor + 3 &&
      Math.abs(pos.x) < 2.35 &&
      Math.abs(next.x) < 1.62 &&
      next.z <= threshold;
    if (!throughArch) {
      return false;
    }
  }
  // Sample the short segment as well as its end, so a sprint at low
  // frame rates cannot skip the jamb of a doorway or a piece of furniture.
  const allowed = (point: Point) => {
    if (!open(point) || secrets?.blocked(point)) {
      return false;
    }
    if (throughGallery || wingAt(pos) || wingAt(point)) {
      const dx = point.x - pos.x;
      const dz = point.z - pos.z;
      const steps = Math.ceil(Math.hypot(dx, dz) / 0.17);
      for (let i = 1; i < steps; i++) {
        const sample = {
          x: pos.x + (dx * i) / steps,
          z: pos.z + (dz * i) / steps,
        };
        if (!open(sample) || secrets?.blocked(sample)) {
          return false;
        }
      }
    }
    return true;
  };
  if (allowed(next)) {
    return true;
  }
  if (allowed({ x: next.x, z: pos.z })) {
    next.z = pos.z;
  } else if (allowed({ x: pos.x, z: next.z })) {
    next.x = pos.x;
  } else {
    next.x = pos.x;
    next.z = pos.z;
  }
  return true;
}
const westEastDoors = [-17.04, -21, -31, -49, -61, northBridge + 5];

export function schoolCamera(p: Point & { y: number }) {
  if (!inSchool(p)) {
    return;
  }
  const h = p.y - schoolFloor(p);
  if (wingAt(p)) {
    const x = Math.abs(p.x);
    const door =
      (x > 24 && westEastDoors.some((z) => Math.abs(p.z - z) < 0.7)) ||
      (x < 10 && Math.abs(p.z - northThreshold) < 0.7) ||
      (Math.abs(x - 28) < 0.65 && Math.abs(p.z - northBridge) < 2) ||
      (Math.abs(x - 23) < 0.65 && Math.abs(p.z + 25) < 2);
    return !wingOpen(p, true) || h < 0.36 || h > (door ? 3.65 : 4.77);
  }
  const arch =
    Math.abs(northDoor - p.z) < 0.56 ||
    Math.abs(northDoor - p.z - 41.5) < 0.56 ||
    Math.abs(Math.abs(p.x) - 11) < 0.52;
  return !open(p, true) || h < 0.37 || h > (arch ? 4.05 : 5.74);
}

// The old central stair is also the route between the two wings. Enter
// from its second landing or take the direct arcade from the courtyard.
export function schoolRoute(
  from: Point,
  index?: number,
  secrets?: SecretDoors,
): (Point & { y: number })[] {
  const wing =
    index === undefined ? undefined : wingDestinations[index - firstWingIndex];
  if (wingAt(from)) {
    const side = from.x < 0 ? -1 : 1;
    if (wing?.side === side) {
      return wingTrail(side, from, wing, secrets);
    }
    const toLanding = wingTrail(side, from, "school");
    const landing = toLanding.at(-1);
    return landing
      ? [...toLanding, ...schoolRoute(landing, index, secrets)]
      : [];
  }
  if (wing) {
    const junction = { x: innerAxis * wing.side, y: 9, z: upperJunction };
    const approach = schoolRoute(from, wing.side < 0 ? 0 : 1);
    approach.pop();
    return [
      ...approach,
      junction,
      ...wingTrail(wing.side, junction, wing, secrets),
    ];
  }
  const destination =
    index === playIndex
      ? playRoom
      : index === undefined
        ? undefined
        : subjects[index];
  const points: { x: number; y: number; z: number }[] = [];
  function add(x: number, z: number) {
    const y = schoolFloor({ x, z });
    const last = points.at(-1) ?? from;
    if (Math.hypot(x - last.x, z - last.z) > 0.01) {
      points.push({ x, y, z });
    }
  }
  let start = from.z;
  if (start < northDoor - 41.5 && Math.abs(from.x) < 6.27) {
    add(0, start);
  } else if (Math.abs(from.x) > 1.94) {
    const branch = northDoor - (northDoor - start < 31 ? 23 : 39);
    if (Math.abs(from.x) > 9) {
      add(from.x, branch);
    }
    if (
      destination &&
      branch === destination.z &&
      from.x * destination.side > 0
    ) {
      add(destination.desk.x, branch);
      return points;
    }
    add(0, branch);
    start = branch;
  } else if (Math.abs(from.x) > 1 && start > northDoor - 3) {
    add(0, start);
  }
  const end = destination?.z ?? entrance.z;
  const rising = start > end;
  const stops = [0, 4, 14, 26, 36, 39, 41.5];
  for (const d of rising ? stops : stops.reverse()) {
    const z = northDoor - d;
    if ((z - start) * (z - end) < 0) {
      add(0, z);
    }
  }
  add(0, end);
  if (destination) {
    add(destination.desk.x, end);
  }
  return points;
}
