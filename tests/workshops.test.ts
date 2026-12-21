import { describe, expect, test } from "bun:test";
import { schoolMove, schoolFloor, inSchool } from "../src/academic/plan";
import {
  bannerZ,
  bayCentre,
  plinth,
  SecretDoors,
} from "../src/castle/secretPlan";
import { sides, wingTrail, wingStops, wingOpen } from "../src/castle/wingPlan";
import { playerName, readProfile } from "../src/character/profile";
import { friendTarget } from "../src/friendship/story";
import { loadSave, newYear } from "../src/rules";

describe("Тайники за флажками", () => {
  for (const side of sides) {
    const door = { x: 33 * side, z: bannerZ };
    const chamber = { x: bayCentre * side, z: bannerZ };
    test("Флажок открывает один проход · " + side, () => {
      const secrets = new SecretDoors();
      function cross() {
        const next = { ...chamber };
        expect(schoolMove(door, next, secrets)).toBe(true);
        return next;
      }
      expect(secrets.flag(door)).toBe(true);
      expect(cross()).toEqual(door);
      secrets.wing(side).open = true;
      secrets.update(0.1);
      expect(cross()).toEqual(door);
      secrets.update(0.7);
      expect(cross()).toEqual(chamber);
      expect(secrets.flag(door)).toBe(false);
      expect(secrets.flag({ ...door, x: -door.x })).toBe(true);
      expect(inSchool(chamber)).toBe(true);
      expect(schoolFloor(chamber)).toBe(9);
      expect(wingOpen({ ...chamber, x: side * plinth }, false)).toBe(false);
      expect(wingOpen({ x: side * 35, z: bannerZ + 2 }, false)).toBe(false);
      secrets.reset();
      expect(cross()).toEqual(door);
    });
    test("Выходы в коридор обходят пьедестал · " + side, () => {
      for (const z of [-3.6, 0, 3.6]) {
        const source = { x: 43.9 * side, z: bannerZ + z };
        let from = source;
        for (const to of wingTrail(side, source, wingStops[side < 0 ? 1 : 4])) {
          for (let step = 0; step <= 20; step++) {
            const t = step / 20;
            expect(
              wingOpen(
                {
                  x: from.x + (to.x - from.x) * t,
                  z: from.z + (to.z - from.z) * t,
                },
                false,
              ),
            ).toBe(true);
          }
          from = to;
        }
        expect(from.z).toBe(-55);
      }
    });
  }
});
describe("Герой и инвентарь", () => {
  test("Имя игрока можно безопасно показать на табличке", () => {
    expect(playerName("Жан-Люк О’Брайен")).toBe("Жан-Люк О’Брайен");
    expect(playerName("Я".repeat(51))).toHaveLength(50);
    expect(readProfile({ name: " 123 ", slot: 0 })).toBeUndefined();
    expect(
      readProfile({
        name: "<Ника>",
        slot: 1,
        robe: -3,
        colour: 55,
        style: 1.75,
      }),
    ).toEqual({ name: "Ника", slot: 1, robe: 0, colour: 0, style: 0 });
  });
  test("Подарки остаются до нового учебного года", () => {
    const profile = {
      name: "Искра",
      slot: 0,
      robe: 3,
      style: 2,
      colour: 4,
    } as const;
    const data = {
      ...loadSave(null),
      profile,
      souvenirs: [3, 0, 7, -1, 0, "1"],
      friendship: "dive",
      rescue: "pearl",
    };
    const save = loadSave(JSON.stringify(data));
    expect(save.souvenirs).toEqual([0, 3]);
    expect(save.profile).toEqual(profile);
    expect(friendTarget(save)).toBe("emma");
    const happy = loadSave(JSON.stringify({ ...save, reunited: true }));
    expect(friendTarget(happy)).toBeUndefined();
    const next = newYear(happy);
    expect(next.profile).toBeUndefined();
    expect(next.souvenirs).toBeUndefined();
    expect(next.reunited).toBeUndefined();
  });
});
