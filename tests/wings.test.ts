import { describe, expect, test } from "bun:test";
import {
  entrance,
  firstWingIndex,
  inSchool,
  schoolCamera,
  schoolFloor,
  schoolLocation,
  schoolMove,
  schoolRoute,
  subjects,
  schoolRoom,
  playRoom,
} from "../src/academic/plan";
import {
  galleryHalls,
  wingAction,
  wingAt,
  wingEntrance,
  wingTrail,
  wingStops,
  sides,
  mainRooms,
} from "../src/castle/wingPlan";
import { inBay, SecretDoors } from "../src/castle/secretPlan";
import { onFloor, floorHeight, type Point } from "../src/land";
import { nearBook, secretDoors } from "../src/quarters";

function height(point: Point) {
  return inSchool(point) ? schoolFloor(point) : floorHeight(point.x, point.z);
}

// Check each stride with the manual controller. The compass can take a
// shortcut through a solid wall if its waypoints don't match the arches.
function walk(from: Point, route: Point[], secrets?: SecretDoors) {
  let pos = from;
  for (const goal of route) {
    const start = pos;
    const steps = Math.ceil(Math.hypot(goal.x - pos.x, goal.z - pos.z) / 0.12);
    for (let i = 1; i <= steps; i++) {
      const target = {
        x: start.x + ((goal.x - start.x) * i) / steps,
        z: start.z + ((goal.z - start.z) * i) / steps,
      };
      const next = { ...target };
      const controlled = schoolMove(pos, next, secrets);
      if (!controlled && !onFloor(next.x, next.z)) {
        throw Error("Нет пола у " + JSON.stringify(target));
      }
      if (
        next.x !== target.x ||
        next.z !== target.z ||
        Math.abs(height(next) - height(pos)) > 0.065
      ) {
        throw Error("Преграда " + JSON.stringify({ pos, target, next, goal }));
      }
      pos = next;
    }
  }
  return pos;
}

describe("Галереи замка", () => {
  for (const hall of galleryHalls) {
    test(hall.title + " · карта ведёт до флажка, затем внутрь", () => {
      const doors = new SecretDoors();
      const index = firstWingIndex + hall.id;
      const gate = wingEntrance(hall.side);
      const flag = walk(gate, wingTrail(hall.side, gate, hall, doors), doors);
      expect(doors.flag(flag)).toBe(true);
      expect(inBay(flag)).toBe(false);

      const starts = [entrance, ...wingStops.map((room) => room.desk)];
      const visit = (from: Point) =>
        walk(from, schoolRoute(from, index, doors), doors);
      for (const from of starts) {
        expect(visit(from)).toEqual(flag);
      }
      doors.wing(hall.side).open = true;
      doors.update(1);
      for (const from of [...starts, flag]) {
        expect(visit(from)).toEqual({ x: hall.interior.x, z: hall.interior.z });
      }
      const doorway = { ...flag, x: hall.side * 34.8 };
      expect(schoolRoute(doorway, index, doors)).toEqual([hall.interior]);
      const corner = { x: hall.side * 43.9, z: hall.interior.z + 2.4 };
      expect(schoolRoute(corner, index, doors).every(inBay)).toBe(true);
      expect(inBay(visit(corner))).toBe(true);
      const other = galleryHalls.find((room) => room.side !== hall.side)!;
      const across = schoolRoute(
        hall.interior,
        firstWingIndex + other.id,
        doors,
      );
      expect(doors.flag(walk(hall.interior, across, doors))).toBe(true);
    });
  }
  for (const door of secretDoors) {
    const gallery = door.gallery;
    if (!gallery) {
      continue;
    }
    test(gallery.bridge + " · из двора до герба и обратно через классы", () => {
      const { via } = gallery;
      const start = wingEntrance(via.side);
      const desk = walk(start, wingTrail(via.side, start, via));
      const window = walk(desk, [{ x: via.side * 44, z: via.z }]);
      expect(schoolLocation(window)).toBe(gallery.bridge);
      expect(schoolFloor(window)).toBe(via.y + gallery.rise / 2);
      const seal = walk(window, [door.approach]);
      expect(nearBook(seal)).toBe(door);
      expect(schoolFloor(seal)).toBe(door.floor);
      expect(schoolLocation(seal)).toBe(gallery.foyer);
      const locked = door.world(0, -3.1);
      schoolMove(seal, locked);
      expect(inSchool(locked)).toBe(true);
      const landing = walk(seal, schoolRoute(seal, 0));
      expect(schoolLocation(landing)).toBe(subjects[0].title);
      const outside = walk(seal, wingTrail(via.side, seal, "front"));
      expect(wingAt(outside)).toBe(false);
    });
  }
  for (const side of sides) {
    const start = wingEntrance(side);
    const rooms = wingStops.filter((stop) => stop.side === side);
    test("Пешком от часов до учебного крыла и обратно, сторона " + side, () => {
      const landing = walk(start, wingTrail(side, start, "school"));
      expect(schoolLocation(landing)).toBe("Второй этаж");
      expect(walk(landing, wingTrail(side, landing, "front"))).toMatchObject({
        x: start.x,
        z: start.z,
      });
      for (const room of rooms) {
        const position = walk(start, wingTrail(side, start, room));
        expect(schoolLocation(position)).toBe(room.title);
        expect(schoolRoom(position)).toBeUndefined();
        expect(schoolCamera({ ...position, y: room.y + 1.6 })).toBe(false);
        const returned = walk(position, wingTrail(side, position, "front"));
        expect(wingAt(returned)).toBe(false);
      }
    });
  }
  test("Из дальних углов стрелка огибает мебель и дверные проёмы", () => {
    const corners = [
      [-35.75, -27.75],
      [-37.25, -60.25],
      [-36.75, -82.25],
      [26.55, -21.61],
      [28.75, -60.25],
      [37.25, -82.25],
      [-22.25, -26.25],
      [8.75, -26.25],
    ];
    for (const [id, [x, z]] of corners.entries()) {
      const room = wingStops[id];
      const from = { x, z };
      const toDesk = wingTrail(room.side, from, room);
      expect(walk(from, toDesk)).toMatchObject({ x: room.x, z: room.z });
      const toSchool = wingTrail(room.side, from, "school");
      expect(schoolLocation(walk(from, toSchool))).toBe("Второй этаж");
      const outside = walk(from, wingTrail(room.side, from, "front"));
      expect(wingAt(outside)).toBe(false);
    }
  });
  test("Непрерывные маршруты между комнатами, библиотекой и всеми классами", () => {
    for (const from of [
      entrance,
      ...[...subjects, playRoom, ...wingStops].map((stop) => stop.desk),
    ]) {
      for (const to of wingStops) {
        const pos = walk(from, schoolRoute(from, firstWingIndex + to.id));
        expect(schoolLocation(pos)).toBe(to.title);
      }
    }
    for (const from of wingStops) {
      for (const to of [...subjects, playRoom]) {
        expect(
          schoolLocation(walk(from.desk, schoolRoute(from.desk, to.index))),
        ).toBe(to.title);
      }
      const returned = walk(from.desk, schoolRoute(from.desk));
      expect(inSchool(returned)).toBe(false);
    }
  });
  test("До волшебных предметов можно дойти, преграды нельзя перепрыгнуть за кадр", () => {
    for (const room of mainRooms) {
      const { x, y, z, focus } = room;
      const pos = walk(room, [
        { x: x + (focus.x - x) * 0.45, z: z + (focus.z - z) * 0.45 },
      ]);
      expect(wingAction(pos)).toBe(room);
      const next = { x: focus.x, z: focus.z };
      schoolMove(pos, next);
      expect(next.x !== focus.x || next.z !== focus.z).toBe(true);
      expect(schoolCamera({ x, z, y: y + 1.5 })).toBe(false);
    }
  });
});
