import { describe, expect, test } from "bun:test";
import {
  constrain,
  floorHeight,
  loadSave,
  staircase,
  stars,
  Trial,
  type Save,
} from "../src/rules";

describe("Беглые книги", () => {
  test("засчитывает каждую из пяти книг один раз и завершает игру до отбоя", () => {
    const trial = new Trial("hall");
    expect(trial.strike(-1)).toBe("miss");
    expect(trial.strike(NaN)).toBe("miss");
    expect(trial.strike(1.5)).toBe("miss");
    expect(trial.strike(5)).toBe("miss");
    expect(trial.strike(2)).toBe("book");
    expect(trial.strike(2)).toBe("miss");
    expect(trial.count).toBe(1);

    for (const index of [0, 4, 1]) {
      expect(trial.strike(index)).toBe("book");
    }
    expect(trial.tick(31.99)).toBe("wait");
    expect(trial.strike(3)).toBe("won");
    expect(trial.books.size).toBe(5);
    expect(trial.count).toBe(5);
    expect(trial.finished).toBe(true);
    expect(trial.tick(1)).toBe("wait");
    expect(trial.elapsed).toBe(31.99);
    expect(trial.strike(3)).toBe("wait");
  });

  test("через 32 секунды не разрешает поймать последнюю книгу", () => {
    const trial = new Trial("hall");
    for (let index = 0; index < 4; index++) {
      trial.strike(index);
    }
    expect(trial.tick(31.5)).toBe("wait");
    expect(trial.tick(0.5)).toBe("lost");
    expect(trial.finished).toBe(true);
    expect(trial.strike(4)).toBe("wait");
    expect(trial.tick(1)).toBe("wait");
    expect(trial.count).toBe(4);
  });
});

describe("Лунное притяжение", () => {
  test("требует удержание палочки и попадание в кольцо", () => {
    const trial = new Trial("stars");
    expect(trial.strike(0)).toBe("wait");
    trial.lifted = true;
    trial.tick(0.15);
    expect(trial.strike(0)).toBe("miss");
    expect(trial.lifted).toBe(false);
    expect(trial.round).toBe(0);
    trial.tick(1);
    expect(trial.height).toBe(0);

    trial.lifted = true;
    trial.tick(3);
    expect(trial.height).toBe(1);
    expect(trial.strike(0)).toBe("miss");
    expect(trial.round).toBe(0);
    const top = trial.height;
    trial.tick(0.1);
    expect(trial.height).toBeLessThan(top);
    expect(trial.height).toBeGreaterThan(0);
  });

  test("поднимает луну к двум верхним кольцам и опускает к последнему", () => {
    const trial = new Trial("stars");
    trial.lifted = true;
    trial.tick(1.05);
    expect(trial.strike(0)).toBe("round");
    expect(trial.round).toBe(1);
    expect(trial.strike(0)).toBe("wait");

    trial.lifted = true;
    trial.tick(0.55);
    expect(trial.strike(0)).toBe("round");
    expect(trial.round).toBe(2);

    for (let frame = 0; frame < 60 && trial.height > 0.3; frame++) {
      trial.tick(1 / 60);
    }
    expect(trial.height).toBeGreaterThan(0);
    expect(trial.height).toBeLessThanOrEqual(0.3);
    trial.lifted = true;
    trial.tick(0.1);
    expect(trial.strike(0)).toBe("won");
    expect(trial.finished).toBe(true);
    expect(trial.round).toBe(3);
    const finalHeight = trial.height;
    expect(trial.tick(2)).toBe("wait");
    expect(trial.height).toBe(finalHeight);
  });
});

// Read the notes from the same clock events that animate and sound the bells.
function listen(trial: Trial) {
  const heard: number[] = [];
  for (let frame = 0; frame < 360 && trial.demoTime > 0; frame++) {
    if (trial.tick(1 / 60) === "note") {
      heard.push(trial.highlight);
    }
  }
  expect(trial.demoTime).toBe(0);
  expect(trial.highlight).toBe(-1);
  return heard;
}

describe("Полночный перезвон", () => {
  test("не принимает ответы во время показа и повторяет мелодию после ошибки", () => {
    const trial = new Trial("bells");
    expect(trial.strike(trial.notes[0])).toBe("wait");
    const notes = listen(trial);
    expect(trial.strike(-1)).toBe("wait");
    expect(trial.strike(3)).toBe("wait");
    expect(trial.strike(notes[0])).toBe("note");
    expect(trial.strike((notes[1] + 1) % 3)).toBe("wrong");
    expect(trial.count).toBe(0);
    expect(trial.round).toBe(0);
    expect(listen(trial)).toEqual(notes);

    trial.strike(notes[0]);
    trial.replay();
    expect(trial.count).toBe(0);
    expect(listen(trial)).toEqual(notes);
  });

  test("воспроизведение трёх услышанных мелодий приносит победу", () => {
    const trial = new Trial("bells");
    for (const length of [3, 4, 5]) {
      const notes = listen(trial);
      expect(notes).toHaveLength(length);
      expect(notes).toEqual(trial.notes);
      for (const [i, note] of notes.entries()) {
        expect([0, 1, 2]).toContain(note);
        expect(note).not.toBe(notes[i - 1]);
        if (i < length - 1) {
          expect(trial.strike(note)).toBe("note");
        } else {
          expect(trial.strike(note)).toBe(length === 5 ? "won" : "round");
        }
      }
    }
    expect(trial.round).toBe(3);
    expect(trial.finished).toBe(true);
    expect(trial.strike(0)).toBe("wait");
    expect(trial.tick(5)).toBe("wait");
  });
});

describe("Сохранение", () => {
  const fresh: Save = {
    caught: [],
    seals: [],
    hero: 0,
    muted: false,
    economy: false,
    record: 0,
  };

  test("при отсутствии данных или повреждённом JSON начинает новую игру", () => {
    for (const stored of [null, "", "{", "null", "{}"]) {
      expect(loadSave(stored)).toEqual(fresh);
    }
    expect(
      loadSave(JSON.stringify({ caught: "109", seals: "hall", record: -3 })),
    ).toEqual(fresh);
    expect(
      loadSave(JSON.stringify({ caught: [], seals: [], record: -3 })),
    ).toEqual(fresh);
    const first = loadSave(null);
    first.caught.push(0);
    expect(loadSave(null)).toEqual(fresh);
  });

  test("восстанавливает героя, настройки, рекорд, звёзды и печати", () => {
    const save: Save = {
      caught: [0, stars.length - 1],
      seals: ["hall", "stars", "bells"],
      hero: 1,
      muted: true,
      economy: true,
      record: 16.25,
    };
    expect(loadSave(JSON.stringify(save))).toEqual(save);
  });

  test("отбрасывает дубликаты, неизвестные цели и неверные настройки", () => {
    const stored = JSON.stringify({
      caught: [-1, 2, 2, stars.length],
      seals: ["yard", "bells", "bells", "unknown"],
      hero: 3,
      muted: "false",
      economy: 1,
      record: "17",
    });
    expect(loadSave(stored)).toEqual({
      ...fresh,
      caught: [2],
      seals: ["bells"],
    });
  });
});

describe("Лестница и границы замка", () => {
  test("по оси лестницы можно подняться на террасу и вернуться во двор", () => {
    expect(staircase(3)).toBe(0);
    expect(staircase(-6)).toBe(2);
    expect(staircase(-14)).toBe(4);
    expect(floorHeight(6, -6)).toBe(0);
    expect(floorHeight(6, -14)).toBe(4);

    let position = { x: 0, z: 1 };
    for (const z of [0, -3, -6, -9, -12, -14, -12, -9, -6, -3, 0, 1]) {
      const next = { x: 0, z };
      constrain(next, position, "yard", []);
      expect(next.z).toBe(z);
      expect(floorHeight(next.x, next.z)).toBe(staircase(z));
      position = next;
    }
  });

  test("перила не дают сойти со ступеней вбок или попасть на них через стену", () => {
    for (const side of [-1, 1]) {
      const onSteps = { x: 4 * side, z: -6 };
      constrain(onSteps, { x: 3 * side, z: -6 }, "yard", []);
      expect(floorHeight(onSteps.x, onSteps.z)).toBe(2);

      const outside = { x: 3 * side, z: -6 };
      constrain(outside, { x: 4.5 * side, z: -6 }, "yard", []);
      expect(floorHeight(outside.x, outside.z)).toBe(0);
      expect(outside.x * side).toBeGreaterThan(onSteps.x * side);

      const edge = { x: 6 * side, z: -11.9 };
      constrain(edge, { x: 6 * side, z: -12.1 }, "yard", []);
      expect(floorHeight(edge.x, edge.z)).toBe(4);
    }
  });

  test("удерживает во дворе и отодвигает от препятствий с учётом радиуса героя", () => {
    const corner = { x: 20, z: 20 };
    constrain(corner, { x: 13, z: 17 }, "yard", []);
    expect(corner).toEqual({ x: 13.29, z: 17.33 });

    const tree = { x: 5, z: 8 };
    constrain(tree, { x: 7, z: 8 }, "yard", [[5, 8, 1]]);
    expect(Math.hypot(tree.x - 5, tree.z - 8)).toBeCloseTo(1.27);
  });

  test("ограничивает радиус залов и оставляет проход к выходу из башни", () => {
    for (const place of ["hall", "stars", "bells"] as const) {
      const wall = { x: 10, z: 0 };
      constrain(wall, { x: 7, z: 0 }, place, []);
      expect(wall.x).toBeCloseTo(place === "hall" ? 8.28 : 7.32);
    }
    const exit = { x: 0, z: 9 };
    constrain(exit, { x: 0, z: 7 }, "bells", []);
    expect(exit.z).toBeCloseTo(8.14);
  });

  test("нельзя пройти сквозь планетарий или опоры колоколов", () => {
    const planetarium = { x: 0, z: -2.9 };
    constrain(planetarium, { x: 0, z: 1 }, "stars", []);
    expect(planetarium.z + 3).toBeCloseTo(3.47);
    for (const x of [-4.35, 4.35]) {
      const support = { x, z: -2.8 };
      constrain(support, { x, z: -2 }, "bells", []);
      expect(support.z + 3).toBeCloseTo(0.84);
    }
  });
});
