import { describe, expect, test } from "bun:test";
import { schoolDate } from "../src/calendar";
import { loadSave, newYear } from "../src/rules";
import {
  bakery,
  bakeryReady,
  firstDecember,
  friendTarget,
  hasAmulet,
  nextErrand,
  visitingFriends,
} from "../src/friendship/story";

describe("Браслет дружбы", () => {
  test("до согласия Эмма ждёт на пристани только первого декабря", () => {
    const save = loadSave(null);
    expect(visitingFriends(save)).toBeFalse();
    save.day = firstDecember;
    expect(schoolDate(save.day).label).toBe("1 декабря");
    expect(friendTarget(save)).toBe("emma");
    save.day++;
    expect(friendTarget(save)).toBeUndefined();
  });

  test("после смены дня и перезагрузки дневник ведёт к текущей цели", () => {
    for (const [stage, target, action, amulet] of [
      ["sonya", "sonya", "bells", false],
      ["bakery", undefined, "wing-" + bakery.id, false],
      ["rolls", "sonya", "bells", false],
      ["amulet", "emma", "lake", true],
      ["dive", undefined, "lake", true],
    ] as const) {
      const save = loadSave(
        JSON.stringify({
          ...loadSave(null),
          day: firstDecember + 29,
          friendship: stage,
        }),
      );
      expect(save.friendship).toBe(stage);
      expect(visitingFriends(save)).toBeTrue();
      expect(friendTarget(save)).toBe(target);
      expect(hasAmulet(save)).toBe(amulet);
      expect(nextErrand(stage).action).toBe(action);
      expect(bakeryReady(save, bakery.desk)).toBe(stage === "bakery");
      expect(newYear(save).friendship).toBeUndefined();
    }
  });

  test("неизвестное состояние не выдаёт амулет и не портит календарь", () => {
    const save = loadSave(
      JSON.stringify({
        ...loadSave(null),
        day: firstDecember,
        friendship: "finished",
      }),
    );
    expect(save.friendship).toBeUndefined();
    expect(hasAmulet(save)).toBeFalse();
    expect(friendTarget(save)).toBe("emma");
  });
});
