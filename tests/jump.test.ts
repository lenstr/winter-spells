import { describe, expect, test } from "bun:test";
import { Jump } from "../src/jump";
import { floorHeight } from "../src/land";

describe("Прыжок", () => {
  test("высота над полом одинакова при разной частоте кадров", () => {
    for (const frames of [4, 10, 20, 40]) {
      const jump = new Jump();
      jump.start(4);
      const dt = 0.32 / frames;
      for (let frame = 0; frame < frames; frame++) {
        jump.update(dt, 4);
      }
      expect(jump.height).toBeCloseTo(0.868, 3);
      expect(jump.progress).toBeCloseTo(0.5, 2);
    }
  });

  test("повторное нажатие в воздухе не даёт второй толчок", () => {
    const jump = new Jump();
    expect(jump.start(0)).toBe(true);
    jump.update(0.31, 0);
    expect(jump.start(0)).toBe(false);
    jump.update(0.34, 0);
    expect(jump.landed).toBe(true);
    expect(jump.airborne).toBe(false);
    expect(jump.height).toBe(0);
    jump.update(0.075, 0);
    expect(jump.landed).toBe(false);
    expect(jump.compression).toBeGreaterThan(0.5);
    jump.update(0.15, 0);
    expect(jump.compression).toBe(0);
    expect(jump.start(0)).toBe(true);
    jump.reset();
    expect(jump.airborne).toBe(false);
    expect(jump.height).toBe(0);
  });

  test("на лестнице приземление зависит от высоты ступеней", () => {
    function timeToLand(speed: number) {
      const jump = new Jump();
      const start = -6;
      jump.start(floorHeight(0, start));
      const dt = 1 / 60;
      let t = 0;
      while (jump.airborne && t < 1.5) {
        t += dt;
        jump.update(dt, floorHeight(0, start + speed * t));
      }
      expect(jump.landed).toBe(true);
      expect(jump.height).toBe(0);
      return t;
    }

    const level = timeToLand(0);
    expect(timeToLand(-4)).toBeLessThan(level);
    expect(timeToLand(4)).toBeGreaterThan(level);
  });
});
