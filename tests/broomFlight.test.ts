import { describe, expect, test } from "bun:test";
import { Vector3 } from "three";
import { BroomCourse, pitchLanding } from "../src/broomFlight";
import { estateBlocks } from "../src/estate/layout";
import { clearance, pathways } from "../src/land";
import { goals, onPitch, pitch, pitchEntry } from "../src/pitchPlan";
import { moveInSky } from "../src/skyway/plan";

describe("Полёт на метле за стадионом", () => {
  function flyAcross(course: BroomCourse, start = 1) {
    const pos = new Vector3(pitchEntry.x, 6, pitchEntry.z);
    const velocity = new Vector3(13, 0, 0);
    const dt = 1 / 30;
    let passes = 0;
    for (let frame = 0; frame < 180; frame++) {
      const age = start + frame * dt;
      const previousX = pos.x;
      velocity.x = course.pace(dt, age, false, 0);
      moveInSky(pos, velocity.x * dt, 0, false);
      course.guideThroughHoops(pos, velocity, previousX, age, dt, 6, 0);
      if (course.crossed) {
        passes++;
      }
    }
    expect(passes).toBe(2);
    return pos;
  }

  test("граница действует только в матче и только для его игрока", () => {
    const left = new BroomCourse();
    const right = new BroomCourse();
    left.confine(true);
    expect(onPitch(flyAcross(left))).toBe(true);
    expect(onPitch(flyAcross(right))).toBe(false);
    left.confine(false);
    expect(onPitch(flyAcross(left, 7))).toBe(false);
  });

  test("над трибунами метла набирает высоту, в матче остаётся у колец", () => {
    const course = new BroomCourse();
    const x = pitch.x;
    const z = pitch.z + pitch.width / 2;
    const roof = clearance(x, z);
    expect(course.clearance(x, z, roof)).toBe(roof);
    for (const goal of goals) {
      expect(course.clearance(goal.x, goal.z, roof)).toBe(0);
    }
    course.confine(true);
    expect(course.clearance(x, z, roof)).toBe(0);
    course.reset();
    expect(course.clearance(x, z, roof)).toBe(roof);
  });

  test("удар бладжера ненадолго замедляет только одну метлу", () => {
    const left = new BroomCourse();
    const right = new BroomCourse();
    left.confine(true);
    right.confine(true);
    left.slow(0.5);
    expect(left.pace(0.25, 1, true, 0)).toBeCloseTo(21 * 0.3);
    expect(right.pace(0.25, 1, true, 0)).toBe(21);
    expect(left.pace(0.25, 1.25, false, 0)).toBeCloseTo(13 * 0.3);
    expect(left.pace(0.25, 1.5, false, 0)).toBe(13);
    left.slow(1);
    left.confine(false);
    expect(left.pace(0.25, 1.75, true, 1)).toBe(60);
  });

  test("посадка у каждого кольца проходит с той же стороны стойки", () => {
    const paths = pathways(estateBlocks);
    for (const goal of goals) {
      for (const side of [-1, 1]) {
        const pos = { x: goal.x + side * 0.1, z: goal.z };
        const target = pitchLanding(pos);
        expect(Math.sign(target.x - goal.x)).toBe(side);
        expect(paths.free(target.x, target.z, 0.32)).toBe(true);
        expect(onPitch(target)).toBe(true);
      }
    }
  });
});
