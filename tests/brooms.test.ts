import { describe, expect, test } from "bun:test";
import { mapPosition, pins } from "../src/cartography";
import { estateBlocks } from "../src/estate/layout";
import { floorHeight, pathways, sites } from "../src/land";
import {
  goals,
  laneOffset,
  onPitch,
  pitch,
  pitchEntry,
  pitchFork,
} from "../src/pitchPlan";
import { Quarters, secretDoors } from "../src/quarters";
import { loadSave, newYear } from "../src/rules";

describe("Шкафы с мётлами", () => {
  for (const door of secretDoors) {
    for (const hero of [0, 1, 2]) {
      const height = hero === 1 ? 4.2 : 0;
      test(door.house.name + " · герой " + hero, () => {
        const save = { ...loadSave(null), house: door.house.id, hero };
        const rooms = new Quarters(save);
        expect(rooms.open(door)).toBe(true);
        rooms.update(1.4, door.approach);
        const aisle = door.world(0, 12.35, height);
        const cabinet = door.world(-2.75, 12.35, height);
        const next = { ...cabinet };
        expect(rooms.move(aisle, next)).toBe(true);
        expect(rooms.nearBrooms(next)).toBe(true);
        expect(rooms.bedAt(next)).toBeUndefined();
        expect(rooms.nearBrooms(door.world(-2.75, 12.35, 4.2 - height))).toBe(
          false,
        );
        const bed = door.world(-3, 14.5, height);
        expect(rooms.nearBrooms(bed)).toBe(false);
        expect(rooms.bedAt(bed)).toBe(0);
        const inside = door.world(-4.36, 12.35, height);
        rooms.move(next, inside);
        expect(door.local(inside).x).toBeGreaterThan(-3.7);
      });
    }
  }

  test("метла сохраняется до начала новой игры", () => {
    const profile = { ...loadSave(null), house: "star", broom: true };
    const save = loadSave(JSON.stringify(profile));
    expect(save.broom).toBe(true);
    expect(newYear(save).broom).toBeUndefined();
    expect(
      loadSave(JSON.stringify({ ...profile, house: null })).broom,
    ).toBeUndefined();
    expect(
      loadSave(JSON.stringify({ ...profile, broom: "false" })).broom,
    ).toBeUndefined();
  });
});

describe("Поле для полётов", () => {
  const paths = pathways(estateBlocks);
  test("карта приводит к западным кольцам по боковой тропе", () => {
    expect(mapPosition(pitchEntry)).toEqual(pins.pitch);
    expect(onPitch(pitchFork)).toBe(false);
    expect(onPitch(pitchEntry)).toBe(true);
    for (const z of [-laneOffset, 0, laneOffset]) {
      const entrance = { ...pitchEntry, z: pitchEntry.z + z };
      expect(paths.route(sites.yard, entrance)).toContainEqual(pitchFork);
      expect(paths.route(entrance, sites.yard)).toContainEqual(pitchFork);
    }
  });

  test("на газоне можно сесть, стойки не закрывают проёмы", () => {
    for (const goal of goals) {
      expect(paths.free(goal.x, goal.z)).toBe(false);
      expect(paths.free(goal.x, goal.z, 0.28, goal.y)).toBe(true);
    }
    let blocked = 0;
    for (
      let x = pitch.x - pitch.length / 2;
      x <= pitch.x + pitch.length / 2;
      x += 0.5
    ) {
      for (
        let z = pitch.z - pitch.width / 2;
        z <= pitch.z + pitch.width / 2;
        z += 0.5
      ) {
        if (
          !onPitch({ x, z }) ||
          goals.some((goal) => Math.hypot(goal.x - x, goal.z - z) < 0.76)
        ) {
          continue;
        }
        if (!paths.free(x, z, 0.32) || floorHeight(x, z) !== 0) {
          blocked++;
        }
      }
    }
    expect(blocked).toBe(0);
  });
});
