import { describe, expect, test } from "bun:test";
import { forestObstacles } from "../src/estate/forestPlan";
import { harbourStops } from "../src/harbour/plan";
import { distance, onFloor, pathways, sites } from "../src/land";
import { coachX, Journey, townX } from "../src/rail/journey";
import { farmSites, gates, roadAt, roadGap } from "../src/skyway/road";
import { farmLayout } from "../src/skyway/farmPlan";
import {
  groundHeight,
  registerTree,
  terrainColumn,
  terrainVertex,
} from "../src/skyway/countryTerrain";
import {
  countryBlocks,
  countryDismount,
  countryFree,
  countryHeight,
  countryLanding,
} from "../src/skyway/country";
import { hikeRoute, square } from "../src/skyway/walk";

describe("Дорога у реки", () => {
  const paths = pathways(forestObstacles);

  test("в долину можно вернуться с обеих обочин перевала", () => {
    const journey = new Journey();
    const gate = gates.castle;
    for (const z of [gate.z - 7, gate.z, gate.z + 5, gate.z + 8.5]) {
      const start = { x: gate.x - 0.23, z };
      const next = { x: gate.x + 0.1, z };
      expect(journey.move(start, next)).toBe(true);
      expect(journey.onRoad).toBe(true);
      expect(next).toEqual({ x: gate.x + 0.1, z });
      expect(journey.move(next, start)).toBe(true);
      expect(journey.locked).toBe(false);
      expect(onFloor(start.x, start.z)).toBe(true);
    }
  });

  test("у арок железной дороги можно пройти к туннелю, не попав на перевал", () => {
    const journey = new Journey();
    for (const z of [44, 58, 68, 80, 90, 100]) {
      const start = { x: gates.castle.x, z };
      const next = { x: start.x + 0.1, z };
      expect(onFloor(next.x, z)).toBe(true);
      expect(journey.move(start, next)).toBe(false);
      expect(journey.locked).toBe(false);
      expect(countryFree(next)).toBe(false);
    }
  });

  test("проход мимо поезда не отправляет в купе", () => {
    const journey = new Journey();
    journey.zone = "road";
    const bend = { x: coachX, z: roadAt(coachX).z };
    expect(journey.legal(bend)).toBe(true);
    expect(journey.hint(bend)).toBe("");
    expect(journey.abroad).toBe(false);
    const verge = { x: coachX, z: bend.z + 7 };
    journey.move(bend, verge);
    expect(roadGap(verge)).toBeCloseTo(7);
    expect(journey.legal(verge)).toBe(true);
    expect(journey.height(verge)).toBeCloseTo(
      groundHeight(verge.x, verge.z) + 0.04,
    );
    expect(journey.blocks({ ...verge, y: journey.height(verge)! + 1.8 })).toBe(
      false,
    );
    const seat = journey.board();
    expect(journey.hint(seat)).toContain("купе");
  });

  test("можно пройти по настилу моста, но не через перила и воду", () => {
    const x = 307;
    const lane = roadAt(x);
    expect(lane.bridge).toBe(true);
    expect(countryHeight(x, lane.z)).toBe(lane.y);
    const start = { x, z: lane.z };
    const side = { x, z: lane.z + 7 };
    const journey = new Journey();
    journey.zone = "road";
    journey.move(start, side);
    expect(roadGap(side)).toBeGreaterThan(1.3);
    expect(roadGap(side)).toBeLessThan(1.7);
    expect(journey.blocks({ x, y: lane.y + 1.9, z: lane.z + 1.94 })).toBe(true);
    const end = 309.75;
    expect(countryFree({ x: end, z: roadAt(end).z + 2.1 })).toBe(false);
    const river = { x, z: 0 };
    expect(countryFree(river)).toBe(false);
    const bank = countryLanding(river)!;
    expect(countryFree(bank)).toBe(true);
    expect(distance(bank, river)).toBeLessThan(18);
  });

  test("грифон не садится на узкий мост даже при поиске запасной площадки", () => {
    for (const x of [307, 1728, 1747]) {
      const lane = roadAt(x);
      expect(lane.bridge).toBe(true);
      for (const z of [lane.z, -240]) {
        const spot = countryLanding({ x, z })!;
        expect(countryFree(spot, 1.28)).toBe(true);
        expect(roadAt(spot.x).bridge && roadGap(spot) < 4).toBe(false);
        expect(countryFree(countryDismount(spot, 0))).toBe(true);
      }
    }
  });

  test("высота на склоне совпадает с двумя треугольниками 3D-сетки", () => {
    const left = terrainColumn(462);
    const right = terrainColumn(465);
    const a = terrainVertex(left, 63);
    const b = terrainVertex(right, 63);
    const c = terrainVertex(left, 66);
    const d = terrainVertex(right, 66);
    expect(groundHeight(463, 64)).toBeCloseTo((a + b + c) / 3, 5);
    expect(groundHeight(464, 65)).toBeCloseTo((d + b + c) / 3, 5);
    expect(Math.abs(countryHeight(463, 64) - roadAt(463).y)).toBeGreaterThan(
      0.5,
    );
    expect(
      countryBlocks({ x: 463, z: 64, y: countryHeight(463, 64) - 0.1 }),
    ).toBe(true);
  });

  test("за домом можно сесть на луг, спешиться и обойти двор по компасу", () => {
    const journey = new Journey();
    journey.zone = "road";
    for (const point of [
      { x: 244, z: 46 },
      { x: 369, z: -68 },
      { x: 1544, z: 59 },
    ]) {
      const spot = countryLanding(point)!;
      expect(spot).toEqual(point);
      const rider = countryDismount(spot, 0.25);
      expect(distance(spot, rider)).toBeGreaterThan(1.3);
      expect(countryFree(rider)).toBe(true);
      for (const goal of ["home", 0, 1] as const) {
        const route = hikeRoute(rider, goal, journey, paths);
        expect(distance(route.at(-1)!, square(goal))).toBeLessThan(0.01);
        let from = rider;
        for (const waypoint of route) {
          const next = { ...waypoint };
          journey.move(from, next);
          expect(distance(next, waypoint)).toBeLessThan(0.05);
          from = next;
          if (roadGap(next) < 0.01) {
            break;
          }
        }
        expect(roadGap(from)).toBeLessThan(0.01);
      }
    }
  });

  test("мельницы, дома, ограды и деревья совпадают с преградами на земле", () => {
    for (const farm of farmSites) {
      const plan = farmLayout(farm);
      const flip = farm.z > 0 ? -1 : 1;
      const obstacles = [
        plan.pasture,
        ...plan.plots,
        ...plan.garden.trees,
        ...plan.garden.gates,
      ];
      if (farm.mill) {
        obstacles.push({ x: plan.millX, z: plan.millZ });
      }
      for (const item of obstacles) {
        const point = { x: farm.x + flip * item.x, z: farm.z + flip * item.z };
        expect(countryFree(point)).toBe(false);
      }
    }
    const tree = { x: 463, z: 64 };
    expect(countryFree(tree)).toBe(true);
    registerTree(tree.x, tree.z, 6, 8);
    expect(countryFree(tree)).toBe(false);
    expect(
      countryBlocks({ ...tree, y: countryHeight(tree.x, tree.z) + 2 }),
    ).toBe(true);
    const landing = countryLanding(tree)!;
    expect(distance(tree, landing)).toBeGreaterThan(1.5);
    expect(distance(tree, landing)).toBeLessThan(5);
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
