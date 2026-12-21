import { describe, expect, test } from "bun:test";
import { Quarters, secretDoors, nearBook, type Door } from "../src/quarters";
import { loadSave, newYear } from "../src/rules";

function enter(door: Door, hero: number) {
  const save = { ...loadSave(null), house: door.house.id, hero };
  const quarters = new Quarters(save);
  const position = door.world(0, -3.65);
  expect(quarters.open(door)).toBe(true);
  expect(quarters.move(position, door.world(0, 0))).toBe(false);
  quarters.update(1.4, position);
  function go(x: number, depth: number) {
    const next = door.world(x, depth);
    expect(quarters.move(position, next)).toBe(true);
    Object.assign(position, next);
    return quarters.room(position);
  }
  expect(go(0, -1)).toBe("passage");
  expect(go(0, 1.1)).toBe("lounge");
  return { save, quarters, position, go };
}

describe("Тайные комнаты", () => {
  for (const door of secretDoors) {
    test(door.house.name + " · вход только по своей книге", () => {
      const save = loadSave(null);
      const quarters = new Quarters(save);
      expect(nearBook(door.approach)).toBe(door);
      expect(quarters.open(door)).toBe(false);
      save.house = door.house.id;
      for (const other of secretDoors) {
        expect(quarters.open(other)).toBe(door === other);
      }
      quarters.update(2, door.approach);
      expect(quarters.amount).toBe(1);
      quarters.update(2, door.world(0, -10));
      expect(quarters.door).toBeUndefined();
    });
    test(door.house.name + " · нижний этаж и ограничения лестницы", () => {
      for (const hero of [0, 2]) {
        const { go, position, quarters } = enter(door, hero);
        go(door.layout.stairs * 3.2, 1.1);
        expect(go(door.layout.stairs * 3.2, 9.7)).toBe("lounge");
        expect(door.local(position).depth).toBeLessThan(2);
        go(0, 1.1);
        expect(go(0, 14.2)).toBe("girls");
        expect(quarters.canChange(position)).toBe(false);
        for (const x of [-3, 0, 3]) {
          go(x, 14.2);
          expect(quarters.bedAt(position)).toBe(x / 3 + 1);
        }
        go(0, 13);
        expect(go(0, 4)).toBe("lounge");
        expect(quarters.canChange(position)).toBe(true);
        expect(go(0, -4)).toBeUndefined();
      }
    });
    test(door.house.name + " · два этажа и спуск", () => {
      const { go, position, quarters } = enter(door, 1);
      expect(go(0, 14.4)).toBe("lounge");
      expect(door.local(position).depth).toBeLessThan(11);
      go(0, 1.12);
      go(door.layout.stairs * 3.3, 1.12);
      expect(go(door.layout.stairs * 3.3, 5.25)).toBe("stairs");
      expect(position.y).toBeCloseTo(door.floor + 2.1);
      expect(quarters.canChange(position)).toBe(false);
      expect(go(door.layout.stairs * 3.3, 9.7)).toBe("stairs");
      expect(position.y).toBeCloseTo(door.floor + 4.2);
      go(0, 9.7);
      expect(go(0, 14.25)).toBe("boys");
      expect(quarters.bedAt(position)).toBe(1);
      expect(go(0, 9.75)).toBe("stairs");
      go(door.layout.stairs * 3.4, 9.75);
      expect(go(door.layout.stairs * 3.4, 1.15)).toBe("lounge");
      expect(position.y).toBeCloseTo(door.floor);
      go(0, 1.15);
      expect(go(0, -4.5)).toBeUndefined();
    });
  }
  test("Кровать хранится для каждого героя до начала новой игры", () => {
    const { quarters, save } = enter(secretDoors[0], 0);
    for (let i = 0; i < 3; i++) {
      save.hero = i;
      expect(quarters.bed).toBeUndefined();
      expect(quarters.chooseBed(2 - i)).toBe(true);
      expect(quarters.chooseBed((3 - i) % 3)).toBe(false);
    }
    expect(quarters.chooseBed(-1)).toBe(false);
    expect(quarters.chooseBed(3)).toBe(false);
    const loaded = loadSave(JSON.stringify(save));
    expect(loaded.beds).toEqual({ 0: 2, 1: 1, 2: 0 });
    expect(newYear(loaded).beds).toBeUndefined();
    const damaged = loadSave(
      JSON.stringify({ ...save, beds: { 0: "1", 1: -1, 2: 1, 3: 1 } }),
    );
    expect(damaged.beds).toEqual({ 2: 1 });
  });
});
