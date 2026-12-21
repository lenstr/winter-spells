import { describe, expect, test } from "bun:test";
import { Group, Vector3 } from "three";
import {
  cottageAt,
  cottageFront,
  cottageHalfDepth,
  cottageHalfWidth,
  cottageSites,
  cottageWalls,
  openCottages,
  villageBlocks,
} from "../src/friendship/cottagePlan";
import {
  acrossWall,
  entrance,
  palaceBlocks,
  royalFamily,
  slideInBasin,
  swimObstacles,
  underwaterLocation,
} from "../src/friendship/kingdomPlan";
import { mermaidSwim } from "../src/friendship/mermaidSwim";
import { distance, type Point } from "../src/land";

const obstacles = swimObstacles([...palaceBlocks, ...villageBlocks]);

function followPath(start: Point, destination: Point) {
  const count = Math.ceil(distance(start, destination) / 0.1);
  const position = { ...start };
  for (let i = 0; i < count; i++) {
    position.x += (destination.x - start.x) / count;
    position.z += (destination.z - start.z) / count;
    slideInBasin(position, obstacles);
  }
  expect(distance(position, destination)).toBeLessThan(0.001);
  return position;
}

describe("Подводная деревня", () => {
  for (const home of openCottages) {
    test(`${home.name} — можно зайти с тропинки, осмотреться и выйти`, () => {
      for (const offset of [-0.6, 0, 0.6]) {
        const x = home.x + offset;
        const porch = followPath(entrance, { x, z: cottageFront + 2.5 });
        expect(cottageAt(porch)).toBeUndefined();
        const inside = followPath(porch, { x, z: home.z });
        expect(underwaterLocation(inside)).toBe(home.name);
        const outside = followPath(inside, porch);
        expect(cottageAt(outside)).toBeUndefined();
        followPath(outside, entrance);
      }
    });

    test(`${home.name} — три глухие стены и один проход в фасаде`, () => {
      const { x, z } = home;
      const back = { x, z: z - cottageHalfDepth - 1 };
      expect(acrossWall(home, back, 0, cottageWalls)).toBeTrue();
      for (const sign of [-1, 1]) {
        const side = { x: x + sign * (cottageHalfWidth + 1), z };
        expect(acrossWall(home, side, 0, cottageWalls)).toBeTrue();
        const jamb = { x: x + sign * 2.5, z: cottageFront + 0.5 };
        expect(acrossWall(home, jamb, 0, cottageWalls)).toBeTrue();
      }
      const door = { x, z: cottageFront + 1 };
      expect(acrossWall(home, door, 0.46, cottageWalls)).toBeFalse();
    });
  }

  test("у всех русалок свободный путь вокруг домов", () => {
    const visitor = new Vector3(entrance.x, -10.44, entrance.z);
    for (const [index, member] of royalFamily.slice(0, 3).entries()) {
      const root = new Group();
      root.position.set(member.position.x, -9, member.position.z);
      const swim = mermaidSwim(index, member.position, { root, update() {} });
      let margin = Infinity;
      for (let i = 0; i < 400; i++) {
        swim(i / 10, 0.1, visitor, false);
        for (const site of cottageSites) {
          margin = Math.min(
            margin,
            distance(root.position, site) - site.radius,
          );
        }
      }
      expect(margin).toBeGreaterThan(0.9);
    }
  });
});
