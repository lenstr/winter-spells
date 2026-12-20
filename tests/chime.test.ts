import { describe, expect, test } from "bun:test";
import {
  chargeTime,
  EchoDuel,
  protection,
  reflections,
  returnTime,
  vanishTime,
} from "../src/chime/duel";
import { errand, finished, riddles, tones } from "../src/chime/story";
import { loadSave, newYear } from "../src/rules";

describe("Тринадцатый звон", () => {
  test("загадки учат всем трём знакам до начала дуэли", () => {
    const answers = riddles.map<number>((riddle) => riddle.answer);
    expect(answers.sort()).toEqual(tones.map((_, index) => index));
  });

  test("каждую атаку можно отразить ровно один раз", () => {
    const duel = new EchoDuel();
    duel.tick(60);
    expect(duel.phase).toBe("challenge");
    duel.start();
    let previous = -1;
    for (let turn = 1; turn <= reflections; turn++) {
      expect(duel.phase).toBe("charge");
      expect(duel.symbol).not.toBe(previous);
      previous = duel.symbol;
      duel.cast(duel.symbol);
      expect(duel.hits).toBe(turn - 1);
      duel.tick(chargeTime);
      duel.tick(duel.flight * 0.6);
      expect(duel.phase).toBe("attack");
      duel.cast(duel.symbol);
      duel.cast(duel.symbol);
      expect(duel.hits).toBe(turn);
      expect(duel.phase).toBe("counter");
      expect(duel.travel).toBeCloseTo(0.6);
      duel.tick(returnTime / 2);
      expect(duel.travel).toBeCloseTo(0.3);
      duel.tick(returnTime + 1);
    }
    expect(duel.phase).toBe("vanish");
    duel.tick(vanishTime);
    expect(duel.phase).toBe("won");
    duel.start();
    expect(duel.phase).toBe("won");
  });

  test("после ошибки и пропуска даётся больше времени, после поражения можно повторить", () => {
    const duel = new EchoDuel();
    duel.start();
    const first = duel.flight;
    for (let i = 1; i <= protection; i++) {
      duel.tick(chargeTime);
      const duration = duel.flight;
      if (i === 1) {
        duel.cast((duel.symbol + 1) % tones.length);
      } else {
        duel.tick(duration);
      }
      duel.cast(duel.symbol);
      expect(duel.phase).toBe("hurt");
      expect(duel.hits).toBe(0);
      expect(duel.misses).toBe(i);
      expect(duel.flight).toBeGreaterThan(duration);
      duel.tick(2);
    }
    expect(duel.phase).toBe("lost");
    duel.start();
    expect(duel.misses).toBe(0);
    expect(duel.flight).toBe(first);
    expect(duel.phase).toBe("charge");
  });

  test("обе развязки сохраняют дуэт, новый год сбрасывает задание", () => {
    const data = loadSave(null);
    const restore = (chime: string) =>
      loadSave(JSON.stringify({ ...data, chime }));
    expect(data.chime).toBeUndefined();
    expect(restore("unknown").chime).toBeUndefined();
    expect(errand(restore("bells").chime).site).toBe("bells");
    expect(errand(restore("stones").chime).site).toBe("stones");
    expect(finished(restore("return").chime)).toBe(false);
    for (const ending of ["friends", "truth"] as const) {
      const completed = restore(ending);
      expect(completed.chime).toBe(ending);
      expect(finished(completed.chime)).toBe(true);
      expect(errand(completed.chime).site).toBe("yard");
      expect(newYear(completed).chime).toBeUndefined();
    }
  });
});
