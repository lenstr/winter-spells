import { describe, expect, test } from "bun:test";
import { ingredients, Recipe, runePoint } from "../src/alchemy";
import { inCottage, onFloor, canSummon, sites } from "../src/land";
import { loadSave } from "../src/rules";

describe("Зельеварня", () => {
  test("доступна через дверь, стены и очаг непроходимы", () => {
    expect(inCottage(sites.brew)).toBe(true);
    expect(inCottage(sites.hut)).toBe(false);
    expect(canSummon(sites.brew.x, sites.brew.z)).toBe(false);
    expect(onFloor(-20.7, 42)).toBe(true);
    expect(onFloor(-20.7, 40)).toBe(false);
    expect(onFloor(-25.8, 42)).toBe(false);
    expect(onFloor(-23.6, 45)).toBe(false);
  });
  test("нужно выбрать три разных ингредиента и закончить каждую руну", () => {
    const recipe = new Recipe(() => 0.31);
    expect(new Set(recipe.order).size).toBe(3);
    for (let i = 0; i < 3; i++) {
      const n = recipe.order[i];
      expect(recipe.trace(recipe.current.path[0])).toBe("wait");
      expect(recipe.select((n + 1) % 3)).toBe("mistake");
      expect(recipe.select(n)).toBe("selected");
      expect(recipe.select(n)).toBe("wait");
      expect(recipe.trace(0)).toBe("wait");
      expect(recipe.progress).toBe(0);
      const path = ingredients[n].path;
      for (const [index, point] of path.entries()) {
        const { x, y } = runePoint(point);
        expect(x).toBeGreaterThan(27);
        expect(y).toBeLessThan(214);
        expect(recipe.next).toBe(point);
        const event = recipe.trace(point);
        const end = i === 2 ? "complete" : "stage";
        expect(event).toEqual(index === path.length - 1 ? end : "point");
      }
    }
    expect(recipe.step).toBe("complete");
    expect(recipe.trace(2)).toBe("wait");
  });
  test("небо доступно после получения награды и помнит настройку", () => {
    const saved = loadSave(null);
    const restore = () => loadSave(JSON.stringify(saved));
    saved.aurora = true;
    expect(restore().aurora).toBe(false);
    saved.medals.push("brew");
    expect(restore().aurora).toBe(true);
    saved.aurora = false;
    expect(restore().aurora).toBe(false);
  });
});
