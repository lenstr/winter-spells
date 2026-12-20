import { nextLandmark } from "../src/focus";
import { pins } from "../src/cartography";
import { describe, expect, test } from "bun:test";
import { randomSequence } from "../src/random";
import { elevation, estateBlocks } from "../src/estate/layout";
import {
  canSummon,
  chambers,
  clearance,
  distance,
  floorHeight,
  flightLimit,
  flightHalfWidth,
  inCourtyard,
  inPassage,
  onFloor,
  onLake,
  shoreline,
  pathways,
  placeAt,
  siteIds,
  sites,
  staircase,
  trackOffset,
  viaductPiers,
  railway,
  type Point,
  type Site,
} from "../src/land";

const paths = pathways([]);

describe("Непрерывная территория замка", () => {
  test("из двора можно пройти через часы в большой зал и вернуться по лестнице", () => {
    expect(staircase(3)).toBe(0);
    expect(staircase(-6)).toBe(2);
    expect(staircase(-14)).toBe(4);
    expect(floorHeight(6, -6)).toBe(0);
    expect(floorHeight(6, -14)).toBe(4);

    const steps = [1, 0, -3, -6, -9, -12, -14, -19, -25, -30, chambers.hall.z];
    let position = { x: 0, z: steps[0] };
    for (const z of [...steps, ...steps.slice(0, -1).reverse()]) {
      const next = { x: 0, z };
      paths.slide(next, position);
      expect(next.z).toBeCloseTo(z);
      expect(floorHeight(next.x, next.z)).toBeCloseTo(staircase(z));
      position = next;
    }
    expect(inPassage(0, -25)).toBe(true);
    expect(onFloor(1.6, -25)).toBe(false);
    expect(placeAt(chambers.hall)).toBe("hall");
    expect(placeAt(position)).toBe("yard");
  });

  test("перила держат героя на своей стороне, а край террасы не даёт упасть", () => {
    for (const side of [-1, 1]) {
      const onSteps = { x: 8 * side, z: -6 };
      paths.slide(onSteps, { x: 2.5 * side, z: -6 });
      expect(floorHeight(onSteps.x, onSteps.z)).toBe(2);
      const outside = { x: 0, z: -6 };
      paths.slide(outside, { x: 6 * side, z: -6 });
      expect(floorHeight(outside.x, outside.z)).toBe(0);
      expect(outside.x * side).toBeGreaterThan(onSteps.x * side);
      const edge = { x: 6 * side, z: -9 };
      paths.slide(edge, { x: 6 * side, z: -13 });
      expect(floorHeight(edge.x, edge.z)).toBe(4);
      expect(edge.z).toBeLessThan(-12);
    }
  });

  test("обе боковые арки соединяют башни с двором на одной высоте", () => {
    const courtyard = { x: 0, z: 1.5 };
    for (const room of ["stars", "bells"] as const) {
      const x = Math.sign(chambers[room].x) * 24;
      const next = { x, z: 1.5 };
      paths.slide(next, courtyard);
      expect(next.x).toBeCloseTo(x);
      expect(placeAt(next)).toBe(room);
      expect(floorHeight(next.x, next.z)).toBe(0);
      expect(inPassage(Math.sign(x) * 15, 1.5)).toBe(true);
      expect(onFloor(Math.sign(x) * 15, 4)).toBe(false);
      const back = { ...courtyard };
      paths.slide(back, next);
      expect(back.x).toBeCloseTo(0);
      expect(inCourtyard(back)).toBe(true);
    }
  });

  test("нельзя пройти сквозь планетарий или опоры колоколов", () => {
    const planetarium = { x: -29, z: 1.5 };
    paths.slide(planetarium, { x: -24, z: 1.5 });
    expect(planetarium.x).toBeGreaterThan(-26);
    expect(planetarium.x).toBeLessThan(-25);
    for (const side of [-1, 1]) {
      const z = 1.5 + side * 4.35;
      const support = { x: 31, z };
      paths.slide(support, { x: 26, z });
      expect(support.x).toBeGreaterThan(28);
      expect(support.x).toBeLessThan(29);
    }
  });

  test("за южными воротами открывается долина, по краям карты движение останавливается", () => {
    const meadow = { x: 0, z: 60 };
    paths.slide(meadow, { x: 0, z: 14 });
    expect(meadow.z).toBeCloseTo(60);
    expect(inCourtyard(meadow)).toBe(false);
    expect(onFloor(5, 19)).toBe(false);
    const edge = { x: 0, z: flightLimit.south + 35 };
    paths.slide(edge, meadow);
    expect(edge.z).toBeCloseTo(flightLimit.south, 0);
    expect(trackOffset(edge.x, edge.z)).toBeGreaterThan(75);
    paths.slide(meadow, edge);
    expect(meadow.z).toBeCloseTo(60);
    expect(onFloor(0, flightLimit.south + 0.01)).toBe(false);
    expect(onFloor(edge.x, edge.z)).toBe(true);
    expect(onFloor(-69, 50)).toBe(true);
    expect(onFloor(-76, 50)).toBe(false);
    expect(onFloor(-65, -53)).toBe(false);
  });
});

// Check intermediate points as well as turns. A valid pair of waypoints can
// still cut a corner at a narrow doorway during automatic travel.
function firstBlocked(
  path: ReturnType<typeof pathways>,
  from: Point,
  to: Point,
) {
  const waypoints = path.route(from, to);
  expect(waypoints.length).toBeGreaterThan(0);
  expect(distance(waypoints.at(-1)!, to)).toBeLessThan(0.001);
  let start = from;
  for (const end of waypoints) {
    const steps = Math.max(1, Math.ceil(distance(start, end) / 0.04));
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const x = start.x + (end.x - start.x) * u;
      const z = start.z + (end.z - start.z) * u;
      if (!path.free(x, z)) {
        return { start, end, x, z };
      }
    }
    start = end;
  }
  return null;
}

describe("Поляна за железной дорогой", () => {
  test("у каждого тоннеля можно пройти сквозь крайние арки и сесть на траву", () => {
    const valley = pathways(estateBlocks);
    for (const side of [-1, 1]) {
      for (const station of [72, 84, 96]) {
        const angle = (side * station) / railway.radius;
        const x = Math.sin(angle) * railway.radius;
        const z = railway.centre + Math.cos(angle) * railway.radius;
        expect(valley.clearLine({ x, z: z - 6 }, { x, z: z + 6 }, 0.3)).toBe(
          true,
        );
        expect(canSummon(x, z)).toBe(false);
      }
      const landing = { x: 94 * side, z: 110 };
      expect(valley.clearLine({ x: side * 58, z: 110 }, landing, 1)).toBe(true);
      expect(valley.nearest(landing, true)).toEqual(landing);
      expect(flightHalfWidth(landing.z)).toBeGreaterThan(Math.abs(landing.x));
      expect(elevation(landing.x, landing.z)).toBeLessThan(0);
      expect(elevation(side * 110, 73)).toBeGreaterThan(12);
      expect(onFloor(side * 110, 73)).toBe(false);
    }
  });

  test("под каждой доступной аркой есть проход, а внутрь опор и башен попасть нельзя", () => {
    for (const pier of viaductPiers) {
      if (Math.abs(pier.station) > 90) {
        continue;
      }
      const at = (offset: number) => ({
        x: (railway.radius + offset) * pier.sine,
        z: railway.centre + (railway.radius + offset) * pier.cosine,
      });
      const base = at(0);
      expect(onFloor(base.x, base.z)).toBe(false);
      if (pier.towerHeight) {
        const tower = at(-railway.towerOffset);
        expect(onFloor(tower.x, tower.z)).toBe(false);
      }
      expect(firstBlocked(paths, at(-10), at(10))).toBeNull();
      const angle = (pier.station - railway.span / 2) / railway.radius;
      const x = railway.radius * Math.sin(angle);
      const z = railway.centre + railway.radius * Math.cos(angle);
      expect(onFloor(x, z)).toBe(true);
      expect(canSummon(x, z)).toBe(false);
    }
  });

  test("из дальних углов есть пеший маршрут к замку и обратно", () => {
    for (const x of [flightLimit.west, 0, flightLimit.east]) {
      const edge = { x, z: flightLimit.south };
      expect(firstBlocked(paths, edge, sites.hall)).toBeNull();
      expect(firstBlocked(paths, sites.hall, edge)).toBeNull();
      expect(paths.nearest(edge, true)).toEqual(edge);
      const rider = paths.dismount(edge, Math.PI);
      expect(canSummon(rider.x, rider.z)).toBe(true);
      expect(distance(edge, rider)).toBeGreaterThan(0.6);
      expect(distance(edge, rider)).toBeLessThan(2);
    }
  });

  test("сразу за путями Иней садится на дальнюю поляну", () => {
    const target = { x: 0, z: railway.radius + railway.centre + 0.1 };
    const spot = paths.nearest(target, true);
    expect(trackOffset(spot.x, spot.z)).toBeGreaterThan(0);
    expect(distance(spot, target)).toBeLessThan(12);
    expect(canSummon(spot.x, spot.z)).toBe(true);
  });
});

describe("Мельница", () => {
  test("проход через дверь мельницы открыт, а взлёт и посадка под крышей запрещены", () => {
    const room = { x: 53, z: -24 };
    expect(paths.clearLine(sites.mill, room)).toBe(true);
    expect(onFloor(56, -24)).toBe(false);
    expect(inPassage(53, -22)).toBe(true);
    expect(canSummon(room.x, room.z)).toBe(false);
    expect(canSummon(sites.mill.x, sites.mill.z)).toBe(true);
    expect(distance(room, paths.nearest(room, true))).toBeGreaterThan(5);
  });
});

describe("Маршруты по карте", () => {
  test("все метки связаны с двором в обоих направлениях", () => {
    for (const id of siteIds) {
      if (id === "yard") {
        continue;
      }
      expect(firstBlocked(paths, sites.yard, sites[id])).toBeNull();
      expect(firstBlocked(paths, sites[id], sites.yard)).toBeNull();
    }
  });

  test("маршруты между тремя залами не срезают углы проходов", () => {
    for (const room of [sites.stars, sites.bells]) {
      expect(firstBlocked(paths, sites.hall, room)).toBeNull();
      expect(firstBlocked(paths, room, sites.hall)).toBeNull();
    }
    expect(firstBlocked(paths, sites.stars, sites.bells)).toBeNull();
  });

  test("камера в прыжке проходит над основанием фонаря", () => {
    const lights = pathways([[6, 14, 0.67, 1.3, 0.32, 2.19, 0.15, 2.48, 0]]);
    expect(lights.free(6.5, 14)).toBe(false);
    expect(lights.free(6.5, 14, 0.07, 1.8)).toBe(true);
    expect(lights.free(6.3, 14, 0.07, 1.8)).toBe(false);
    expect(lights.free(6.3, 14, 0.07, 2.3)).toBe(true);
    expect(lights.free(6, 14, 0.07, 2.5)).toBe(true);
  });

  test("даже длинный шаг упирается в дерево, а маршрут огибает его", () => {
    const woods = pathways([[5, 34, 1]]);
    const from = { x: 8, z: 34 };
    const to = { x: 2, z: 34 };
    const walking = { ...to };
    woods.slide(walking, from);
    expect(walking.x).toBeGreaterThanOrEqual(6.28);
    expect(walking.x).toBeLessThan(6.5);
    expect(woods.free(6.1, 34)).toBe(false);
    expect(woods.free(6.1, 34, 0)).toBe(true);
    expect(firstBlocked(woods, from, to)).toBeNull();
  });
});

describe("Прокладка пути", () => {
  test("короткий и длинный обход сохраняют сторону и порядок поворотов", () => {
    const start = { x: 12, z: 34 };
    const end = { x: -2, z: 34 };
    const woods = pathways([[5, 34, 4]]);
    const turns = [
      { x: 6.5, z: 38.5 },
      { x: -2, z: 38 },
    ];
    expect(woods.route(start, end)).toEqual([...turns, end]);
    const edge = { x: -2.25, z: 34.25 };
    expect(woods.route(start, edge)).toEqual([...turns, edge]);
    const tree = pathways([[5, 34, 1]]);
    const walk = tree.route(start, { x: 2, z: 34 });
    expect(walk[0]).toEqual({ x: 4.5, z: 35.5 });
    walk.shift();
    walk[0].x = 0;
    expect(tree.route(start, { x: 2, z: 34 })).toEqual([
      { x: 4.5, z: 35.5 },
      { x: 2, z: 34 },
    ]);
    start.z = 40;
    expect(tree.route(start, { x: 2, z: 34 })).toEqual([{ x: 2, z: 34 }]);
  });

  test("вдоль открытых полос проверка совпадает с шагом в семь сантиметров", () => {
    const terrain = pathways([
      [0, 152.48, 0.06],
      [2, 20, 0.13],
      [-25, 30, 2],
    ]);
    const random = randomSequence(190);
    function precise(a: Point, b: Point, margin: number) {
      const count = Math.ceil(distance(a, b) / 0.07);
      for (let i = 1; i <= count; i++) {
        const x = a.x + (b.x - a.x) * (i / count);
        const z = a.z + (b.z - a.z) * (i / count);
        if (
          !terrain.free(x, z, margin) ||
          !onFloor(x - 0.045, z) ||
          !onFloor(x + 0.045, z) ||
          !onFloor(x, z - 0.045) ||
          !onFloor(x, z + 0.045)
        ) {
          return false;
        }
      }
      return true;
    }
    for (const [x, z] of [
      [0, 20],
      [-24, 42],
      [53, -25],
      [2, 94],
      [0, 103],
      [0, 153],
      [68, 40],
    ]) {
      for (let i = 0; i < 96; i++) {
        const point = () => ({
          x: x + random() * 14 - 7,
          z: z + random() * 14 - 7,
        });
        const a = point();
        const b = point();
        const margin = [0, 0.27, 0.31, 1.5][i % 4];
        expect(terrain.clearLine(a, b, margin)).toBe(precise(a, b, margin));
      }
    }
  });
});

describe("Полёт и посадка", () => {
  test("над шпилями высота больше, чем над поляной, на переходе нет скачка", () => {
    expect(clearance(0, -43)).toBeGreaterThan(clearance(0, 39));
    expect(clearance(-26, 1.5)).toBeGreaterThan(clearance(-26, 44));
    for (let z = -50; z < 60; z++) {
      const change = clearance(0, z + 1) - clearance(0, z);
      expect(Math.abs(change)).toBeLessThanOrEqual(1);
    }
  });

  test("посадка над залами и лестницей перенаправляется на открытую ровную площадку", () => {
    for (const target of [...Object.values(chambers), { x: 0, z: -6 }]) {
      expect(canSummon(target.x, target.z)).toBe(false);
      const { x, z } = paths.nearest(target, true);
      expect(canSummon(x, z)).toBe(true);
      expect(paths.free(x, z, 1.32)).toBe(true);
      expect(floorHeight(x, z)).toBe(0);
    }
    expect(canSummon(sites.yard.x, sites.yard.z)).toBe(true);
  });

  test("на краю поляны после спешивания можно сразу взлететь снова", () => {
    const woods = pathways([[50.56, -8, 0.87]]);
    for (const p of [
      { x: 48.2, z: -8 },
      { x: -48.01, z: -23 },
      { x: 0, z: 22.01 },
      { x: 11.59, z: 16.79 },
    ]) {
      for (let i = 0; i < 16; i++) {
        const step = woods.dismount(p, (i * Math.PI) / 8);
        expect(canSummon(step.x, step.z)).toBe(true);
        expect(woods.free(step.x, step.z, 0.65)).toBe(true);
        expect(distance(p, step)).toBeGreaterThan(0.6);
      }
    }
  });

  test("для посадки нужен больший запас места, чем для ходьбы", () => {
    const woods = pathways([[4, 35, 1]]);
    const edge = { x: 5.5, z: 35 };
    expect(woods.nearest(edge)).toEqual(edge);
    const landing = woods.nearest(edge, true);
    expect(distance(landing, { x: 4, z: 35 })).toBeGreaterThanOrEqual(2.32);
    expect(woods.free(landing.x, landing.z, 1.32)).toBe(true);
  });
});

test("граница воды и льда совпадает с изрезанным берегом озера", () => {
  expect(onLake({ x: 30, z: 42 })).toBe(true);
  expect(onLake(sites.yard)).toBe(false);
  for (let i = 0; i < 112; i++) {
    const [x, z] = shoreline((2 * Math.PI * i) / 112);
    expect(onLake({ x: 30 + x * 0.992, z: 42 - z * 0.992 })).toBe(true);
    expect(onLake({ x: 30 + x * 1.008, z: 42 - z * 1.008 })).toBe(false);
  }
});

test("Стрелками с каждой отметки карты можно добраться до остальных", () => {
  for (const start of siteIds) {
    const reached = new Set<Site>([start]);
    for (const id of reached) {
      for (const key of ["ArrowUp", "ArrowRight", "ArrowDown", "ArrowLeft"]) {
        const next = nextLandmark(pins[id], key);
        if (next) {
          reached.add(next);
        }
      }
    }
    expect(Array.from(reached).sort()).toEqual([...siteIds].sort());
  }
});
