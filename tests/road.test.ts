import { describe, expect, test } from "bun:test";
import { forestObstacles } from "../src/estate/forestPlan";
import { harbourStops } from "../src/harbour/plan";
import { distance, pathways, sites } from "../src/land";
import { coachX, Journey, townX } from "../src/rail/journey";
import { gates, roadAt } from "../src/skyway/road";
import { hikeRoute, square } from "../src/skyway/walk";

describe("Дорога у реки", () => {
  const paths = pathways(forestObstacles);

  test("по другую сторону гор доступен только проход у начала тропы", () => {
    const journey = new Journey();
    const gate = gates.castle;
    const beside = { x: gate.x, z: gate.z + 5 };
    expect(journey.move(beside, { x: gate.x + 0.12, z: beside.z })).toBe(false);
    expect(journey.locked).toBe(false);
    const across = { x: gate.x + 0.12, z: gate.z };
    expect(journey.move(gate, across)).toBe(true);
    expect(journey.onRoad).toBe(true);
    journey.move(across, { ...gate });
    expect(journey.locked).toBe(false);
  });

  test("проход мимо поезда не отправляет в купе", () => {
    const journey = new Journey();
    journey.zone = "road";
    const bend = { x: coachX, z: roadAt(coachX).z };
    expect(journey.legal(bend)).toBe(true);
    expect(journey.hint(bend)).toBe("");
    expect(journey.abroad).toBe(false);
    expect(journey.legal({ x: coachX, z: bend.z + 3 })).toBe(false);
    const seat = journey.board();
    expect(journey.hint(seat)).toContain("купе");
  });

  test("с причала можно проложить путь к лесу через оба города", () => {
    const journey = new Journey();
    journey.town = 1;
    journey.alight();
    const start = { x: townX(1) + harbourStops.pier.x, z: harbourStops.pier.z };
    const route = hikeRoute(start, "home", journey, paths, sites.forest);
    const gatesSeen = route.filter((point) =>
      Object.values(gates).some((gate) => distance(point, gate) < 0.001),
    );
    expect(gatesSeen.map((point) => point.x)).toEqual([
      gates.harbour.x,
      gates.east.x,
      gates.west.x,
      gates.castle.x,
    ]);
    expect(distance(route.at(-1)!, sites.forest)).toBeLessThan(0.01);
    expect(journey.town).toBe(1);
    expect(journey.zone).toBe("village");
  });
  test("у каждого поворота можно выбрать любое направление", () => {
    const journey = new Journey();
    journey.zone = "road";
    for (const x of [70, 305, coachX, 1135, 1253, 1627, 1746]) {
      const { z } = roadAt(x);
      for (const stop of ["home", 0, 1] as const) {
        const route = hikeRoute({ x, z: z + 1.35 }, stop, journey, paths);
        expect(route.length).toBeGreaterThan(0);
        expect(distance(route.at(-1)!, square(stop))).toBeLessThan(0.001);
      }
    }
  });
});
