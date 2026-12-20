import { describe, expect, test } from "bun:test";
import { flightHalfWidth, flightLimit } from "../src/land";
import {
  inPass,
  landingSite,
  moveInSky,
  nextBeacon,
  overCountry,
} from "../src/skyway/plan";
import { gates } from "../src/skyway/road";

describe("Полёт над дорогой к фермам", () => {
  test("у арок можно пролететь прямо из долины на перевал и обратно", () => {
    for (const z of [20, 59, 74, 81, 93, 100]) {
      const rider = { x: 30, z };
      for (const dx of [1, -1]) {
        for (let i = 0; i < 180; i++) {
          const x = rider.x + dx;
          moveInSky(rider, dx, 0, false);
          expect(rider).toEqual({ x, z });
        }
        expect(overCountry(rider)).toBe(dx > 0);
      }
    }
  });

  test("земли у железной дороги не относятся к городскому маршруту", () => {
    for (const z of [59, 68, 80, 90, 100, 145, 210, 300]) {
      const edge = { x: flightHalfWidth(z), z };
      expect(inPass(edge)).toBe(false);
    }
    const meadow = { x: 58, z: 281 };
    const beacon = nextBeacon(meadow, landingSite(0));
    expect(beacon.x).toBeLessThan(flightHalfWidth(beacon.z));
    expect(beacon.z).toBeLessThan(100);
  });

  test("посадка у дороги сохраняется с обеих сторон Цветогорья", () => {
    for (const [gate, direction] of [
      [gates.castle, 1],
      [gates.west, -1],
      [gates.east, 1],
      [gates.harbour, -1],
    ] as const) {
      expect(overCountry({ x: gate.x + direction, z: gate.z })).toBe(true);
      expect(overCountry({ x: gate.x - direction, z: gate.z })).toBe(false);
    }
    expect(overCountry(landingSite(0))).toBe(false);
    expect(overCountry(landingSite(1))).toBe(false);
  });

  test("расширение перевала не меняет границы гонки и западной гряды", () => {
    for (const z of [20, 65, 92, 178, 236, flightLimit.south]) {
      const rider = { x: 0, z };
      moveInSky(rider, 400, 0, true);
      expect(rider.x).toBe(flightHalfWidth(z));
      moveInSky(rider, -400, 0, false);
      expect(rider.x).toBe(-flightHalfWidth(z));
    }
  });
});
