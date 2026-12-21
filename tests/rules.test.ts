import { describe, expect, test } from "bun:test";
import {
  raceTime,
  awards,
  hasAllAwards,
  heroes,
  nextHero,
  loadLevels,
  loadSave,
  newYear,
  stars,
  Trial,
  type Save,
} from "../src/rules";

test("Время испытания содержит десятую долю секунды и не отделяется от единицы", () => {
  expect(raceTime(8)).toBe("8,0\u00a0с");
  expect(raceTime(14.86)).toBe("14,9\u00a0с");
});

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
    day: 0,
    lessons: [],
    duels: [],
    caught: [],
    seals: [],
    hero: 0,
    muted: false,
    levels: loadLevels(),
    economy: false,
    record: 0,
    beacons: [],
    errands: false,
    letter: false,
    raceBest: 0,
    lakeBest: 0,
    medals: [],
    aurora: false,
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
    first.beacons.push(0);
    first.medals.push("race");
    expect(loadSave(null)).toEqual(fresh);
  });

  test("сохраняет прогресс из версии до открытия долины", () => {
    const legacy = {
      caught: [0, 3],
      seals: ["stars"],
      hero: 1,
      muted: true,
      economy: true,
      record: 18.5,
    } satisfies Partial<Save>;
    expect(loadSave(JSON.stringify(legacy))).toEqual({ ...fresh, ...legacy });
  });

  test("начисляет награду за все девять звёзд из старого сохранения", () => {
    const caught = stars.map((_, i) => i);
    const restored = loadSave(JSON.stringify({ caught, seals: [] }));
    expect(restored.medals).toEqual(["stars"]);
    expect(loadSave(JSON.stringify(restored)).medals).toEqual(["stars"]);
  });

  test("восстанавливает настройки, задания, награды и рекорды трёх игр", () => {
    const save: Save = {
      day: 61,
      lessons: [0, 3],
      duels: [0, 2],
      caught: [0, stars.length - 1],
      seals: ["hall", "stars", "bells"],
      hero: 1,
      muted: true,
      economy: true,
      record: 16.25,
      levels: { score: 68, environment: 0, effects: 100 },
      beacons: [0, 2],
      errands: true,
      letter: true,
      raceBest: 65.25,
      lakeBest: 11.4,
      medals: ["mentor", "skater", "race", "stars", "brew"],
      aurora: true,
    };
    expect(loadSave(JSON.stringify(save))).toEqual(save);
  });

  test("отбрасывает дубликаты, неизвестные цели и неверные настройки", () => {
    const stored = JSON.stringify({
      caught: [-1, 2, 2, stars.length],
      seals: ["yard", "bells", "bells", "unknown"],
      hero: 3,
      lessons: [1, "0", -1, 3, 5, 1.2, 3],
      muted: "false",
      economy: 1,
      record: "17",
      beacons: [3, -1, 0, 0, 2, "1"],
      errands: "true",
      raceBest: -21,
      lakeBest: "12",
      medals: ["unknown", "keeper", "keeper", 0],
    });
    expect(loadSave(stored)).toEqual({
      ...fresh,
      caught: [2],
      lessons: [1, 3],
      seals: ["bells"],
      beacons: [0, 2],
      medals: ["keeper"],
    });
  });
});

describe("Семь огней", () => {
  test("засчитывает только полный набор разных наград", () => {
    const save = loadSave(null);
    save.medals = awards.slice(1);
    save.medals.push(...save.medals, "unknown");
    expect(hasAllAwards(save)).toBe(false);
    save.hero = 2;
    expect(loadSave(JSON.stringify(save)).hero).toBe(0);
    save.hero = 1;
    expect(nextHero(save)).toBe(0);
    save.medals.push(awards[0]);
    expect(hasAllAwards(save)).toBe(true);
    save.hero = nextHero(save);
    expect(heroes[save.hero]).toBe("Ива");
    expect(loadSave(JSON.stringify(save)).hero).toBe(2);
    expect(nextHero(save)).toBe(0);
  });

  test("зелье открывает сияние, выбранное небо сохраняется", () => {
    const settings = { caught: [], seals: [], aurora: true };
    expect(loadSave(JSON.stringify(settings)).aurora).toBe(false);
    const brewed = { ...settings, medals: ["brew"] };
    expect(loadSave(JSON.stringify(brewed)).aurora).toBe(true);
    expect(loadSave(JSON.stringify({ ...brewed, aurora: false })).aurora).toBe(
      false,
    );
  });
});

test("поддерживает независимые уровни звука старых и повреждённых сохранений", () => {
  expect(loadLevels({ score: -5, effects: 750, environment: 71.88 })).toEqual({
    score: 0,
    environment: 72,
    effects: 100,
  });
  for (const input of [
    null,
    undefined,
    24,
    "quiet",
    { score: NaN, effects: "0", environment: false },
  ]) {
    expect(loadLevels(input)).toEqual({
      score: 100,
      effects: 100,
      environment: 100,
    });
  }
  const first = loadSave(null);
  first.levels.score = 5;
  expect(loadSave(null).levels.score).toBe(100);
});
test("Положение инвентаря хранится в пределах экрана", () => {
  function restore(inventoryTray: unknown) {
    const data = { caught: [], seals: [], inventoryTray };
    return loadSave(JSON.stringify(data)).inventoryTray;
  }
  for (const bad of [
    undefined,
    null,
    {},
    { x: 0.9 },
    { x: 1.1, y: 1 },
    { x: 0, y: -1 },
    { x: "0", y: 1 },
  ]) {
    expect(restore(bad)).toBeUndefined();
  }
  for (const point of [
    { x: 0, y: 1 },
    { x: 1, y: 0 },
    { x: 0.7, y: 0.5 },
  ]) {
    expect(restore(point)).toEqual(point);
  }
});

test("Новая игра сохраняет настройки звука, графики и панели предметов", () => {
  const progress = loadSave(null);
  progress.hero = 2;
  progress.day = 66;
  progress.house = "wing";
  progress.seals.push("bells");
  progress.caught.push(0, 2);
  progress.errands = progress.letter = progress.aurora = true;
  progress.record = progress.raceBest = progress.lakeBest = 6;
  progress.beacons.push(0, 1, 2);
  progress.medals.push(...awards);
  progress.muted = progress.economy = true;
  progress.levels.effects = 37;
  progress.inventoryTray = { x: 0.45, y: 1 };
  const again = newYear(progress);
  expect(again).toEqual({
    ...loadSave(null),
    muted: true,
    economy: true,
    levels: progress.levels,
    inventoryTray: progress.inventoryTray,
  });
  expect(again.levels).not.toBe(progress.levels);
  expect(progress.house).toBe("wing");
});
