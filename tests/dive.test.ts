import { describe, expect, test } from "bun:test";
import { Dive, moonPool } from "../src/friendship/dive";
import { immersion, sites } from "../src/land";

const centre = { x: 30, z: 42 };

function winterSwimmer() {
  const swimmer = new Dive();
  swimmer.setWinter(true);
  swimmer.setAmulet(true);
  return swimmer;
}

describe("Нырок в Лунное озеро", () => {
  test("зимой полынью видит только владелец амулета", () => {
    const first = winterSwimmer();
    const second = new Dive();
    second.setWinter(true);
    expect(first.opening).toBe(moonPool);
    expect(first.canDive(moonPool)).toBe(true);
    expect(second.opening).toBeUndefined();
    expect(second.toggle(moonPool)).toBe(false);
    expect(second.immersionAt(moonPool)).toBe(0);
    for (const point of [sites.lake, { x: 22, z: 38 }, centre]) {
      expect(first.immersionAt(point)).toBe(0);
      expect(first.canDive(point)).toBe(false);
    }
  });

  test("с открытой водой можно плавать и без амулета, а нырять только с ним", () => {
    const swimmer = new Dive();
    expect(swimmer.immersionAt(centre)).toBe(immersion(centre));
    expect(swimmer.toggle(centre)).toBe(false);
    swimmer.setAmulet(true);
    expect(swimmer.opening).toBeUndefined();
    expect(swimmer.toggle(sites.lake)).toBe(false);
    expect(swimmer.toggle(centre)).toBe(true);
    swimmer.update(0.47, centre);
    expect(swimmer.amount).toBeCloseTo(0.5);
    expect(swimmer.toggle(centre)).toBe(true);
    swimmer.update(0.5, centre);
    expect(swimmer.amount).toBe(0);
    expect(swimmer.immersionAt(centre)).toBe(1);
  });

  test("ни берег, ни край рифа не прерывают нырок и не создают новую полынью", () => {
    const swimmer = winterSwimmer();
    expect(swimmer.toggle(moonPool)).toBe(true);
    for (const point of [moonPool, centre, sites.lake, { x: 43, z: 0 }]) {
      expect(swimmer.update(1, point)).toBe(1);
      expect(swimmer.diving).toBe(true);
      expect(swimmer.amount).toBe(1);
      expect(swimmer.opening).toBe(moonPool);
    }
    expect(swimmer.toggle(moonPool)).toBe(true);
    expect(swimmer.update(1, moonPool)).toBe(1);
    expect(swimmer.diving).toBe(false);
    expect(swimmer.amount).toBe(0);
    expect(swimmer.immersionAt(centre)).toBe(0);
    expect(swimmer.opening).toBe(moonPool);
  });

  test("при смене сезона и потере амулета погружение завершается", () => {
    const swimmer = winterSwimmer();
    swimmer.toggle(moonPool);
    swimmer.update(1, moonPool);
    swimmer.setWinter(false);
    expect(swimmer.diving).toBe(false);
    expect(swimmer.opening).toBeUndefined();
    expect(swimmer.toggle(centre)).toBe(true);
    swimmer.update(1, centre);
    swimmer.setAmulet(false);
    expect(swimmer.diving).toBe(false);
    expect(swimmer.amount).toBe(0);
    expect(swimmer.canDive(centre)).toBe(false);
  });
});
