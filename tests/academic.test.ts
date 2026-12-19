import { describe, expect, test } from "bun:test";
import {
  entrance,
  inSchool,
  nearbyProfessor,
  northDoor,
  schoolCamera,
  schoolFloor,
  schoolLocation,
  schoolMove,
  schoolRoute,
  byFireflies,
  playRoom,
  playIndex,
  subjects,
} from "../src/academic/plan";
import { floorHeight, onFloor, type Point } from "../src/land";
import { secretDoors } from "../src/quarters";

function height(p: Point) {
  return inSchool(p) ? schoolFloor(p) : floorHeight(p.x, p.z);
}

// Replay the lit path with the same collision checks used by WASD.
// The assisted walk follows waypoints directly and could miss a blocked door.
function walk(from: Point, index?: number) {
  let pos = from;
  for (const stop of schoolRoute(from, index)) {
    const start = pos;
    const dx = stop.x - start.x;
    const dz = stop.z - start.z;
    const steps = Math.ceil(Math.hypot(dx, dz) / 0.12);
    for (let i = 1; i <= steps; i++) {
      const target = {
        x: start.x + (dx * i) / steps,
        z: start.z + (dz * i) / steps,
      };
      const next = { ...target };
      if (!schoolMove(pos, next)) {
        expect(onFloor(next.x, next.z)).toBe(true);
      }
      expect(next).toEqual(target);
      expect(Math.abs(height(next) - height(pos))).toBeLessThan(0.061);
      pos = next;
    }
  }
  return pos;
}

describe("Учебное крыло", () => {
  for (const subject of subjects) {
    test(
      "Из библиотеки и других классов можно дойти до кабинета «" +
        subject.title +
        "»",
      () => {
        for (const from of [
          entrance,
          playRoom.desk,
          ...subjects.map((other) => other.desk),
        ]) {
          const seat = walk(from, subject.index);
          expect(nearbyProfessor(seat)).toBe(subject);
          expect(schoolLocation(seat)).toBe(subject.title);
          expect(height(seat)).toBe(subject.y);
        }
        const hall = walk(subject.desk);
        expect(hall.x).toBeCloseTo(entrance.x);
        expect(hall.z).toBeCloseTo(entrance.z);
        expect(inSchool(hall)).toBe(false);
        expect(nearbyProfessor(hall)).toBeUndefined();
      },
    );
  }

  test("из классов и библиотеки можно пройти в сад светлячков и обратно", () => {
    for (const from of [entrance, ...subjects.map((subject) => subject.desk)]) {
      const room = walk(from, playIndex);
      expect(byFireflies(room)).toBe(true);
      expect(schoolLocation(room)).toBe(playRoom.title);
      expect(height(room)).toBe(playRoom.desk.y);
      expect(nearbyProfessor(room)).toBeUndefined();
      expect(walk(room).z).toBeCloseTo(entrance.z);
    }
  });

  test("по пути обратно от края прохода стрелка обходит косяки", () => {
    for (const side of [-1, 1]) {
      const foot = { x: side * 1.86, z: northDoor - 0.8 };
      expect(walk(foot).z).toBeCloseTo(entrance.z);
      const turn = { x: side * 10.48, z: subjects[0].z + 1.62 };
      expect(nearbyProfessor(walk(turn, side < 0 ? 0 : 1))?.side).toBe(side);
    }
  });

  test("лестницы отделены от комнат стенами, камера остаётся под сводом", () => {
    for (const d of [8, 30]) {
      const wall = { x: 1.9, z: northDoor - d };
      const next = { x: 2.1, z: wall.z };
      expect(schoolMove(wall, next)).toBe(true);
      expect(next).toEqual(wall);
      const floor = height(wall);
      expect(schoolCamera({ ...wall, y: floor + 2 })).toBe(false);
      expect(schoolCamera({ ...wall, y: floor + 6 })).toBe(true);
      expect(schoolCamera({ ...wall, x: 2.35, y: floor + 2 })).toBe(true);
    }
  });

  test("спальни и гостиные не попадают в классы", () => {
    for (const door of secretDoors) {
      for (const x of [-4.39, 0, 4.39]) {
        for (let d = 0; d <= 15; d += 0.5) {
          expect(inSchool(door.world(x, d))).toBe(false);
        }
      }
    }
  });
});
