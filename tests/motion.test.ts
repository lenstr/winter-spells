import { expect, test } from "bun:test";
import { strokeClock } from "../src/character/motion";

test("смена темпа не сдвигает уже начатый гребок", () => {
  const advance = strokeClock();
  const start = advance(600, 0.45);
  expect(advance(600, 0)).toBe(start);
  const slow = advance(600 + 1 / 60, 0);
  expect(slow - start).toBeCloseTo(4.24 / 60);
  expect(advance(600 + 2 / 60, 1) - slow).toBeCloseTo(5.94 / 60);
});

test("ускорение, остановка и новый гребок занимают одинаковое время при разной частоте кадров", () => {
  for (const fps of [30, 60, 120]) {
    const advance = strokeClock();
    const start = advance(600, 0);
    let phase = start;
    for (const [second, speed] of [1, 0, 0.5].entries()) {
      for (let frame = 1; frame <= fps; frame++) {
        phase = advance(600 + second + frame / fps, speed);
      }
    }
    expect(phase - start).toBeCloseTo(3 * 4.24 + 1.5 * 1.7);
    expect(advance(900, 0) - phase).toBeLessThan(0.5);
  }
});
