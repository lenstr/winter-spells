import { describe, expect, test } from "bun:test";
import * as T from "three";
import {
  forestGate,
  forestObstacles,
  motherTree,
  trails,
} from "../src/estate/forestPlan";
import {
  canSummon,
  clearance,
  distance,
  floorHeight,
  immersion,
  pathways,
  sites,
} from "../src/land";
import { Excursion } from "../src/rail/excursion";
import { townX } from "../src/rail/journey";
import { landmarks } from "../src/rail/townPlan";

describe("Дальние луга", () => {
  const paths = pathways(forestObstacles);
  test("из лугов можно войти в Запретный лес и пройти по всем тропам", () => {
    expect(paths.clearLine(sites.meadow, sites.forest)).toBe(true);
    expect(paths.clearLine(sites.forest, forestGate)).toBe(true);
    expect(paths.free(motherTree.x, motherTree.z)).toBe(false);
    for (const trail of trails) {
      for (let i = 1; i < trail.length; i++) {
        expect(paths.clearLine(trail[i - 1], trail[i])).toBe(true);
      }
    }
  });

  test("восточный луг сухой, с естественным склоном и свободной посадкой", () => {
    const terrain = [];
    for (const x of [28, 43, 58]) {
      for (const z of [252, 262, 272]) {
        const height = floorHeight(x, z);
        terrain.push(height);
        expect(immersion({ x, z })).toBe(0);
        expect(canSummon(x, z)).toBe(true);
        expect(clearance(x, z)).toBeCloseTo(height + 14);
        expect(paths.nearest({ x, z }, true)).toEqual({ x, z });
      }
    }
    expect(Math.max(...terrain) - Math.min(...terrain)).toBeGreaterThan(1);
  });
});

test("после полёта или его пропуска шар возвращается на площадку", () => {
  const launch = { x: townX(0), z: landmarks.balloons.z };
  const basket = new Excursion();
  const camera = new T.PerspectiveCamera();
  for (const skip of [true, false]) {
    expect(basket.start(launch)).toBe(true);
    for (let i = 0; i < 100; i++) {
      basket.tick(0.05, camera);
    }
    expect(basket.position.y).toBeGreaterThan(14);
    if (skip) {
      basket.finish();
    } else {
      for (let i = 0; i < 300; i++) {
        basket.tick(0.05, camera);
      }
    }
    basket.tick(0.05, camera);
    expect(basket.active).toBe(false);
    expect(distance(basket.position, launch)).toBeCloseTo(0);
  }
});
