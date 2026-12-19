import { describe, expect, test } from "bun:test";
import { distance, sites, type Point } from "../src/land";
import {
  coachX,
  doors,
  home,
  Journey,
  platformHeight,
  towns,
  townX,
  trainStop,
} from "../src/rail/journey";
import { streetObstacles } from "../src/rail/streets";
import {
  landmarks,
  TownPlan,
  townBounds,
  townStops,
  type Landmark,
} from "../src/rail/townPlan";

// The compass follows its waypoints directly. Replay each segment using
// manual walking to catch corners that would cut through scenery.
function walk(journey: Journey, from: Point) {
  const goal = journey.target;
  const path = journey.route(from);
  expect(path.length).toBeGreaterThan(0);
  let pos = from;
  for (const stop of path) {
    const start = pos;
    const steps = Math.ceil(distance(start, stop) / 0.1);
    for (let i = 1; i <= steps; i++) {
      const expected = {
        x: start.x + ((stop.x - start.x) * i) / steps,
        z: start.z + ((stop.z - start.z) * i) / steps,
      };
      const next = { ...expected };
      const height = journey.height(pos) ?? 0;
      journey.move(pos, next);
      if (distance(next, expected) > 0.00001) {
        throw new Error(
          `Преграда на пути к (${goal.x}, ${goal.z}) у (${expected.x}, ${expected.z})`,
        );
      }
      if (journey.atStation) {
        const rise = (journey.height(next) ?? 0) - height;
        expect(Math.abs(rise)).toBeLessThan(0.1);
      }
      pos = next;
    }
  }
  expect(distance(pos, goal)).toBeLessThan(0.001);
  return pos;
}

function rideTo(stop: -1 | 0 | 1, journey = new Journey()) {
  const aisle = journey.board();
  journey.sit(aisle);
  journey.depart(stop);
  journey.arrive();
  expect(journey.canAlight(journey.boardView())).toBe(true);
  return journey.alight();
}

describe("Станция и поезд", () => {
  test("от дверей станции можно подняться на перрон и спуститься обратно к замку", () => {
    const journey = new Journey();
    expect(journey.hint(sites.station)).toContain("Открыть");
    journey.enterDoor();
    const threshold = { x: sites.station.x, z: 91.6 };
    expect(journey.legal(threshold)).toBe(false);
    journey.update(1, sites.station);
    expect(journey.legal(threshold)).toBe(true);
    const platform = walk(journey, sites.station);
    expect(journey.height(platform)).toBe(platformHeight);
    expect(journey.hint(platform)).toContain("Дождаться");
    journey.wait();
    for (let i = 0; i < 120 && !journey.docked; i++) {
      journey.update(0.05, platform);
      if (journey.trainDoors > 0) {
        expect(journey.lead).toBe(trainStop);
      }
    }
    expect(journey.docked).toBe(true);
    // A player looking around the station must not miss the train.
    journey.update(30, platform);
    journey.update(1, platform);
    for (const x of doors) {
      expect(journey.hint({ x, z: platform.z })).toBe("Войти в поезд");
    }
    rideTo(0, journey);
    const back = rideTo(-1, journey);
    expect(journey.currentTown).toBe(home);
    expect(journey.docked).toBe(true);
    expect(journey.ascending).toBe(false);
    expect(back.y).toBe(platformHeight);
    const outside = walk(journey, back);
    expect(outside.z).toBeCloseTo(sites.station.z);
    expect(journey.locked).toBe(false);
    expect(journey.doorOpen).toBe(false);
  });

  test("в каждом из трёх купе игроки сидят друг напротив друга и выходят через проход", () => {
    const first = new Journey();
    const second = new Journey(true);
    first.board();
    second.board();
    for (const [index, offset] of [-6, 0, 6].entries()) {
      const centre = { x: coachX + offset, z: 1.5 };
      expect(first.legal(centre)).toBe(true);
      expect(first.hint(centre)).toContain("№" + (index + 1));
      const left = first.sit(centre);
      const right = second.sit(centre);
      expect(left.x).toBeLessThan(centre.x);
      expect(right.x).toBeGreaterThan(centre.x);
      expect(left.x + right.x).toBeCloseTo(2 * centre.x);
      expect(Math.abs(left.angle - right.angle)).toBeCloseTo(Math.PI);
      first.stand();
      expect(second.sitting).toBe(true);
      second.stand();
      expect(first.canAlight(centre)).toBe(false);
      expect(first.canAlight(walk(first, centre))).toBe(true);
    }
    for (const x of [coachX - 3, coachX + 3]) {
      expect(first.legal({ x, z: -2 })).toBe(true);
      expect(first.legal({ x, z: 0 })).toBe(false);
      expect(first.blocks({ x, y: 1, z: 1 })).toBe(true);
    }
  });

  test("выбор направления появляется один раз после посадки, выход доступен после остановки", () => {
    const journey = new Journey();
    const aisle = journey.board();
    journey.depart(0);
    expect(journey.to).toBeUndefined();
    const seat = journey.sit(aisle);
    journey.update(0.3, seat);
    expect(journey.seatProgress).toBeGreaterThan(0);
    expect(journey.seatProgress).toBeLessThan(1);
    expect(journey.pendingChoice).toBe(false);
    journey.update(1, seat);
    expect(journey.pendingChoice).toBe(true);
    journey.ask();
    expect(journey.pendingChoice).toBe(false);
    journey.depart(-1);
    expect(journey.to).toBeUndefined();
    journey.depart(1);
    expect(journey.departure).toBe(towns[1]);
    const duration = journey.remaining;
    journey.update(duration / 2, seat);
    expect(journey.motion).toBe(1);
    expect(journey.canAlight(journey.target)).toBe(false);
    expect(journey.hint(seat)).toContain("Пропустить");
    journey.update(duration / 2, seat);
    expect(journey.arrived).toBe(true);
    expect(journey.motion).toBe(0);
    expect(journey.sitting).toBe(false);
    expect(journey.zone).toBe("coach");
    expect(journey.canAlight(journey.boardView())).toBe(true);
    const city = journey.alight();
    expect(journey.legal(city)).toBe(true);
    expect(journey.currentTown).toBe(towns[1]);
  });

  test("из обеих сторон гавани путь к поезду обходит памятник", () => {
    const journey = new Journey();
    rideTo(1, journey);
    expect(journey.legal({ x: townX(1), z: 0 })).toBe(false);
    for (const side of [-1, 1]) {
      const platform = walk(journey, { x: townX(1) + 2 * side, z: -10 });
      expect(journey.hint(platform)).toBe("Войти в поезд");
    }
  });
});

describe("Цветогорье", () => {
  const city = townX(0);
  function point(id: Landmark) {
    return { x: city + landmarks[id].x, z: landmarks[id].z };
  }

  test("из каждого места на карте можно дойти до любого другого и вернуться к поезду", () => {
    const journey = new Journey();
    const arrival = rideTo(0, journey);
    journey.plan = new TownPlan(streetObstacles);
    expect(journey.inFlowerTown).toBe(true);
    expect(journey.legal(arrival)).toBe(true);
    expect(journey.hint(arrival)).toBe("Войти в поезд");
    for (const destination of townStops) {
      journey.landmark = destination;
      expect(journey.legal(point(destination))).toBe(true);
      for (const origin of townStops) {
        if (origin === destination) {
          continue;
        }
        const end = walk(journey, point(origin));
        expect(end.x).toBeCloseTo(point(destination).x);
        expect(end.z).toBeCloseTo(point(destination).z);
      }
    }
  });

  test("проходы в лавки открыты, стены, фонтан, фонари и граница города непроходимы", () => {
    const plan = new TownPlan(streetObstacles);
    for (const side of [-1, 1]) {
      expect(plan.allows(side * 19.4, -7.9)).toBe(true);
      expect(plan.allows(side * 19.4, -6.2)).toBe(false);
      expect(plan.allows(side * 24.9, -7.9)).toBe(false);
    }
    expect(plan.allows(0, 0)).toBe(false);
    for (const light of streetObstacles) {
      expect(plan.allows(light.x, light.z)).toBe(false);
    }
    expect(plan.allows(townBounds.west - 1, 0)).toBe(false);
    expect(plan.allows(0, townBounds.north - 1)).toBe(false);
    expect(plan.allows(townBounds.east + 1, 0)).toBe(false);
    expect(plan.allows(0, townBounds.south + 1)).toBe(false);
  });

  test("стрелка замечает край круглой клумбы даже между двумя шагами", () => {
    const plan = new TownPlan([{ x: 4.5, z: -53, radius: 0.61 }]);
    // The path clips less than three centimetres of the flower bed.
    const from = { x: 0, z: -52.0001 };
    const to = { x: 10, z: from.z };
    expect(plan.route(from, to).length).toBeGreaterThan(1);
    expect(plan.route({ x: 0, z: -51.99 }, { x: 10, z: -51.99 })).toHaveLength(
      1,
    );
  });

  test("дополнительные преграды требуют обхода, закрытая дорога не превращается в прямую", () => {
    const journey = new Journey();
    rideTo(0, journey);
    journey.landmark = "balloons";
    const start = point("lanterns");
    expect(journey.route(start)).toHaveLength(1);
    journey.plan = new TownPlan([
      { x: 0, z: -54, halfX: 3, halfZ: 1 },
      { x: -4, z: -50, radius: 1 },
    ]);
    expect(journey.route(start).length).toBeGreaterThan(1);
    walk(journey, start);
    journey.plan = new TownPlan([
      { x: 0, z: -54, halfX: townBounds.east - townBounds.west, halfZ: 1 },
    ]);
    expect(journey.route(start)).toEqual([]);
  });
});
