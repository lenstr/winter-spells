import { describe, expect, test } from "bun:test";
import { Duel } from "../src/estate/duel";
import { duelGlades, trails } from "../src/estate/forestPlan";
import { rivals } from "../src/estate/rivals";
import { distance } from "../src/land";
import { loadSave, newYear } from "../src/rules";

describe("Дуэли с кентаврами", () => {
  test("всех троих можно встретить прямо с тропы, каждый предупреждает по-своему", () => {
    expect(duelGlades.length).toBe(3);
    expect(new Set(rivals.map((rival) => rival.warning)).size).toBe(3);
    for (const glade of duelGlades) {
      expect(trails.flat().some((point) => distance(glade, point) < 3.6)).toBe(
        true,
      );
    }
  });

  test("до ответа кентавр не нападает, на одну атаку засчитывается только один взмах", () => {
    for (const index of rivals.keys()) {
      const duel = new Duel(index);
      duel.tick(90);
      expect(duel.phase).toBe("choice");
      expect(duel.cast()).toBe(false);
      duel.start();
      for (let round = 1; round <= 3; round++) {
        expect(duel.cast()).toBe(false);
        duel.tick(duel.windup);
        expect(duel.phase).toBe("attack");
        duel.tick(duel.flight * 0.6);
        expect(duel.cast()).toBe(true);
        expect(duel.intercepted).toBeCloseTo(0.6);
        expect(duel.cast()).toBe(false);
        expect(duel.hits).toBe(round);
        duel.tick(1.1);
      }
      expect(duel.phase).toBe("won");
      duel.tick(90);
      expect(duel.phase).toBe("won");
    }
  });

  test("промах замедляет следующую атаку, а после поражения можно начать заново", () => {
    const duel = new Duel(2);
    duel.start();
    duel.tick(duel.windup);
    duel.cast();
    duel.tick(1.1);
    for (let i = 1; i <= 3; i++) {
      const speed = duel.flight;
      duel.tick(duel.windup);
      duel.tick(speed);
      expect(duel.phase).toBe("hurt");
      expect(duel.misses).toBe(i);
      expect(duel.hits).toBe(1);
      expect(duel.flight).toBeGreaterThan(speed);
      duel.tick(1.26);
    }
    expect(duel.phase).toBe("lost");
    duel.start();
    expect(duel.hits).toBe(0);
    expect(duel.misses).toBe(0);
    expect(duel.phase).toBe("charge");
  });

  test("в сохранение попадают только разные соперники, новая игра сбрасывает победы", () => {
    const old = { caught: [], seals: [] };
    expect(loadSave(JSON.stringify(old)).duels).toEqual([]);
    const progress = loadSave(
      JSON.stringify({ ...old, duels: [2, 1, 2, -1, 3, "0"] }),
    );
    expect(progress.duels).toEqual([1, 2]);
    expect(newYear(progress).duels).toEqual([]);
  });
});
