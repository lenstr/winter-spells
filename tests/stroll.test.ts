import { expect, test } from "bun:test";
import { Stroll, type Stop } from "../src/people/stroll";

const stops: Stop[] = [
  { x: 0, z: 0, wait: 3, line: "У дерева", gesture: "point" },
  { x: 4, z: 4, wait: 2, line: "У мельницы", gesture: "listen" },
];

test("разговор сохраняет остановку, поворот и обратный путь", () => {
  let plans = 0;
  const walk = new Stroll(stops, 1.6, (_, to) => {
    plans++;
    return [{ x: 4, z: 0 }, to];
  });
  const dt = 1 / 30;
  function tick(frames: number, paused = false) {
    for (let i = 0; i < frames; i++) {
      walk.advance(dt, paused);
    }
  }
  tick(30);
  expect(walk.resting).toBe(1);
  expect(walk.gesture).toBe("point");
  tick(240, true);
  expect(walk.line).toBe("У дерева");
  tick(90);
  expect(walk.x).toBeGreaterThan(0);
  expect(walk.z).toBe(0);
  expect(walk.resting).toBe(0);
  const position = walk.x;
  tick(240, true);
  expect(walk.speed).toBe(0);
  expect(walk.x).toBe(position);
  tick(12);
  expect(walk.x).toBeGreaterThan(position);
  for (let visit = 0; visit < 6; visit++) {
    const target = stops[(visit + 1) % 2];
    for (let i = 0; i < 360; i++) {
      walk.advance(dt, false);
      expect(walk.x === 4 || walk.z === 0).toBe(true);
      if (walk.x === target.x && walk.z === target.z) {
        break;
      }
    }
    expect(walk.speed).toBe(0);
    expect(walk.x).toBe(target.x);
    expect(walk.z).toBe(target.z);
    expect(walk.line).toBe(target.line);
    expect(walk.gesture).toBe(target.gesture);
  }
  expect(plans).toBe(2);
});

test("если путь временно закрыт, ученик ждёт и пробует ещё раз", () => {
  let open = false;
  const walk = new Stroll(stops, 1.3, (_, to) => (open ? [to] : []));
  for (let i = 0; i < 80; i++) {
    walk.advance(0.1, false);
  }
  expect(walk.x).toBe(0);
  expect(walk.z).toBe(0);
  expect(walk.line).toBe("У дерева");
  open = true;
  for (let i = 0; i < 30; i++) {
    walk.advance(0.1, false);
  }
  expect(walk.x).toBeGreaterThan(0);
});
