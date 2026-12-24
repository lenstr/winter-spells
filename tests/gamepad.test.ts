import { expect, test } from "bun:test";
import { Seats, axisPair } from "../src/gamepad";

function device(index: number, mapping = "standard") {
  return { index, connected: true, mapping } as Gamepad;
}

test("Один геймпад дополняет клавиатуру, второй занимает свободный экран", () => {
  const seats = new Seats();
  const pads = [null, device(1), null, device(3)];
  expect(seats.update([null, device(1)], true)[1]).toBe(1);
  expect(seats.update(pads, true)).toEqual([3, 1]);
  expect(seats.update([null, null, null, device(3)], true)).toEqual([
    3,
    undefined,
  ]);
  expect(seats.update(pads, true)).toEqual([3, 1]);
});

test("Пара подключённых геймпадов следует порядку браузера, третий не перехватывает управление", () => {
  const seats = new Seats();
  const pads = [device(0, ""), device(1), device(2), device(3)];
  expect(seats.update(pads, true)).toEqual([1, 2]);
  expect(seats.update(pads, true)).toEqual([1, 2]);
  expect(new Seats().update(pads, false)).toEqual([1]);
});

test("Дрожание стика не двигает героя, диагональ не даёт лишней скорости", () => {
  expect(axisPair(0.1, -0.1)).toEqual([0, 0]);
  expect(axisPair(0, -1)).toEqual([0, -1]);
  expect(Math.hypot(...axisPair(1, 1))).toBeCloseTo(1);
  expect(axisPair(0.4, 0)[0]).toBeGreaterThan(0);
  expect(axisPair(0.4, 0)[0]).toBeLessThan(axisPair(0.8, 0)[0]);
});
