import { describe, expect, test } from "bun:test";
import * as T from "three";
import { Excursion, activityAt, slidePoint } from "../src/aqua/play";
import { parkCentre, parkBlocks, slides, pools } from "../src/aqua/plan";
import { poolDepth, floorHeight, pathways, distance, sites } from "../src/land";
import { townX } from "../src/rail/journey";
import { landmarks } from "../src/rail/townPlan";

describe("Дальние луга", () => {
  const paths = pathways(parkBlocks);
  test("от входа и из каждого бассейна можно дойти до любой горки", () => {
    const exits = pools.map((pool) => ({
      x: parkCentre.x + pool.x,
      z: parkCentre.z + pool.z,
    }));
    for (const from of [sites.aqua, ...exits]) {
      for (const index of slides.keys()) {
        const destination = slidePoint(index);
        let last = from;
        for (const target of paths.route(from, destination)) {
          expect(paths.clearLine(last, target, 0.28)).toBe(true);
          last = target;
        }
        expect(distance(last, destination)).toBeLessThan(0.05);
      }
    }
  });

  for (const [index, slide] of slides.entries()) {
    test(slide.title + " приводит в свой бассейн с питомцем", () => {
      const camera = new T.PerspectiveCamera();
      const rider = new Excursion();
      const pool = pools[index];
      const entry = slidePoint(index);
      expect(rider.start(sites.aqua)).toBe(false);
      expect(activityAt(entry)).toContain(slide.title);
      for (const dt of [0.08, 1 / 60]) {
        expect(rider.start(entry)).toBe(true);
        expect(rider.splash).toBe(false);
        let highest = 0;
        let elapsed = 0;
        while (rider.active && elapsed < 16) {
          rider.tick(dt, camera);
          elapsed += dt;
          highest = Math.max(highest, rider.position.y);
          expect(camera.matrixWorld.elements.every(Number.isFinite)).toBe(true);
          expect(rider.friend.distanceTo(rider.position)).toBeLessThan(2.6);
        }
        expect(highest).toBeGreaterThan(parkCentre.y + slide.height - 0.18);
        expect(rider.active).toBe(false);
        expect(rider.splash).toBe(true);
        expect(poolDepth(rider.position)).toBe(1);
        expect(poolDepth(rider.friend)).toBeGreaterThan(0);
        const { x, y, z } = rider.position;
        expect(y).toBeCloseTo(floorHeight(x, z));
        expect(
          Math.hypot(x - parkCentre.x - pool.x, z - parkCentre.z - pool.z),
        ).toBeLessThan(pool.radius);
      }
    });
  }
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
    expect(basket.splash).toBe(false);
    expect(distance(basket.position, launch)).toBeCloseTo(0);
  }
});
