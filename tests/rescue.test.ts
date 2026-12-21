import { describe, expect, test } from "bun:test";
import {
  nearbyMember,
  palaceBlocks,
  swimObstacles,
  throne,
} from "../src/friendship/kingdomPlan";
import {
  Encounter,
  RescueMission,
  crabLife,
  gate,
  sharkLife,
  shieldLife,
  swimLimit,
} from "../src/friendship/rescue";
import { distance, type Point } from "../src/land";
import { loadSave, newYear } from "../src/rules";
import { palacePassage } from "../src/friendship/palacePassage";
import { openCottages, villageBlocks } from "../src/friendship/cottagePlan";
import { wingAxis } from "../src/friendship/wingPlan";

const crabs = { x: 0, z: -43.5 };
const shark = { x: 0, z: -60 };
const obstacles = swimObstacles([...palaceBlocks, ...villageBlocks]);

// Follow the actual route around the throne, correcting each step against
// the rock walls. The next step always starts at the corrected position.
function follow(mission: RescueMission, start: Point) {
  const pos = { ...start };
  const passage = palacePassage();
  for (let step = 0; step < 500; step++) {
    const target = mission.guide(pos, obstacles);
    mission.tick(0.05, pos);
    if (!target || mission.battle) {
      return pos;
    }
    const before = { ...pos };
    passage.update(pos, 0.05);
    const amount = Math.min(1, (6.7 * 0.05) / distance(pos, target));
    pos.x += (target.x - pos.x) * amount;
    pos.z += (target.z - pos.z) * amount;
    swimLimit(pos, before, obstacles, mission.open, passage.doors);
  }
  throw new Error("Маршрут застрял в точке " + JSON.stringify(pos));
}

describe("Бой в подводной пещере", () => {
  test("по каждому крабу нужны два попадания, повторный клик сразу не засчитывается", () => {
    const fight = new Encounter("crabs");
    expect(fight.targets.map((foe) => foe.energy)).toEqual([2, 2, 2]);
    expect(fight.hit(3)).toBeFalse();
    expect(fight.hit(0)).toBeTrue();
    expect(fight.hit(0)).toBeFalse();
    expect(fight.blocked).toBeFalse();
    expect(fight.targets[0].energy).toBe(1);
    fight.tick(0.32);
    expect(fight.hit(0)).toBeTrue();
    expect(fight.blocked).toBeTrue();
    expect(fight.attacker).toBe(1);
    expect(fight.won).toBeFalse();
    fight.tick(fight.period);
    expect(fight.shield).toBe(shieldLife);
    expect(fight.hit(0)).toBeFalse();
  });

  test("предупреждение опережает рывок, удар отнимает ровно одно сердце", () => {
    const fight = new Encounter("crabs");
    fight.tick(fight.impact - 1.62);
    expect(fight.warning).toBeFalse();
    fight.tick(0.04);
    expect(fight.warning).toBeTrue();
    expect(fight.charge).toBe(0);
    fight.tick(1.05);
    expect(fight.charge).toBeGreaterThan(0);
    expect(fight.shield).toBe(shieldLife);
    fight.tick(0.54);
    expect(fight.warning).toBeFalse();
    expect(fight.shield).toBe(shieldLife - 1);
    expect(fight.hurt).toBe(1);
    fight.tick(fight.period - fight.elapsed + 0.01);
    expect(fight.hurt).toBe(0);
    expect(fight.shield).toBe(shieldLife - 1);
    expect(fight.attacker).toBe(1);
  });

  test("клик по соседу не защищает, попадание в нападающего прерывает рывок", () => {
    const fight = new Encounter("crabs");
    fight.tick(fight.impact - 0.45);
    expect(fight.hit(2)).toBeTrue();
    expect(fight.warning).toBeTrue();
    expect(fight.charge).toBeGreaterThan(0);
    expect(fight.hit(fight.attacker)).toBeTrue();
    expect(fight.warning).toBeFalse();
    expect(fight.charge).toBe(0);
    fight.tick(0.5);
    expect(fight.shield).toBe(shieldLife);
    fight.tick(fight.period - fight.elapsed + 0.01);
    expect(fight.blocked).toBeFalse();
    fight.tick(fight.impact);
    expect(fight.shield).toBe(shieldLife - 1);
  });

  test("акула недоступна в логове в начале и конце каждого круга", () => {
    const fight = new Encounter("shark");
    for (let i = 0; i < 2; i++) {
      fight.tick(1.3);
      expect(fight.hidden).toBeTrue();
      expect(fight.hit(0)).toBeFalse();
      fight.tick(0.05);
      expect(fight.hidden).toBeFalse();
      fight.tick(fight.impact - fight.elapsed - 0.6);
      expect(fight.hit(0)).toBeTrue();
      expect(fight.blocked).toBeTrue();
      fight.tick(fight.period - fight.elapsed - 0.15);
      expect(fight.hidden).toBeTrue();
      expect(fight.hit(0)).toBeFalse();
      expect(fight.targets[0].energy).toBe(sharkLife - i - 1);
      expect(fight.shield).toBe(shieldLife);
      fight.tick(0.15);
    }
  });
});

describe("Поручение Нерея", () => {
  test("без согласия на задание бои не начинаются, решётка не пропускает", () => {
    const mission = new RescueMission();
    mission.reset();
    mission.tick(10, crabs);
    expect(mission.battle).toBeUndefined();
    expect(mission.guide(crabs, obstacles)).toBeUndefined();
    expect(mission.stage).toBeUndefined();
    expect(mission.opening).toBe(0);
    const pos = { ...shark };
    swimLimit(pos, crabs, obstacles, mission.open);
    expect(pos.z).toBeGreaterThan(gate);
  });

  test("оба крыла дворца связаны с троном и пещерой", () => {
    for (const x of [-5.9, 5.9]) {
      const mission = new RescueMission();
      mission.reset("return");
      const king = follow(mission, { x, z: 5.1 });
      expect(nearbyMember(king)?.position).toBe(throne);
      mission.reset("crabs");
      follow(mission, { x, z: -2.7 });
      expect(mission.battle?.wave).toBe("crabs");
    }
  });

  test("из домов и дальних залов можно вернуться к королю и найти грот", () => {
    for (const start of [
      ...openCottages,
      { x: -wingAxis, z: -20 },
      { x: wingAxis, z: -20 },
    ]) {
      const mission = new RescueMission();
      mission.reset("return");
      expect(nearbyMember(follow(mission, start))?.position).toBe(throne);
      mission.reset("crabs");
      follow(mission, start);
      expect(mission.battle?.wave).toBe("crabs");
    }
  });

  test("стрелка ведёт через два боя и обратно к королю, решётка открывается постепенно", () => {
    const mission = new RescueMission();
    mission.reset("crabs");
    const start = follow(mission, { x: 0, z: throne.z + 2.7 });
    const guards = mission.battle!;
    expect(guards.wave).toBe("crabs");
    for (let i = 0; i < guards.targets.length; i++) {
      for (let hit = 0; hit < crabLife; hit++) {
        expect(mission.open).toBeFalse();
        expect(mission.stage).toBe("crabs");
        expect(guards.hit(i)).toBeTrue();
        mission.tick(0.33, start);
      }
    }
    expect(mission.battle).toBeUndefined();
    expect(mission.stage).toBe("shark");
    mission.tick(0.91, start);
    expect(mission.opening).toBeCloseTo(0.5);
    expect(mission.open).toBeFalse();
    mission.tick(0.95, start);
    expect(mission.open).toBeTrue();
    expect(mission.battle).toBeUndefined();
    const deep = follow(mission, start);
    expect(deep.z).toBeLessThan(gate);
    const boss = mission.battle!;
    expect(boss.wave).toBe("shark");
    mission.tick(1.5, deep);
    for (let hit = 0; hit < sharkLife; hit++) {
      expect(boss.hit(0)).toBeTrue();
      mission.tick(0.35, deep);
    }
    expect(mission.battle).toBeUndefined();
    expect(mission.stage).toBe("return");
    const end = follow(mission, deep);
    expect(nearbyMember(end)?.position).toEqual(throne);
    expect(mission.tracking).toBeFalse();
    expect(mission.stage).toBe("return");
  });

  for (const [wave, station] of [
    ["crabs", crabs],
    ["shark", shark],
  ] as const) {
    test(`После поражения можно повторить бой или отступить · ${wave}`, () => {
      const mission = new RescueMission();
      mission.reset(wave);
      mission.tick(0.05, station);
      const lost = mission.battle!;
      lost.tick(1.5);
      expect(lost.hit(0)).toBeTrue();
      mission.retry();
      expect(mission.battle).toBe(lost);
      for (let i = 0; i < shieldLife; i++) {
        mission.tick(lost.period, station);
      }
      expect(lost.shield).toBe(0);
      expect(lost.hit(0)).toBeFalse();
      expect(mission.stage).toBe(wave);
      mission.retry();
      expect(mission.battle).toEqual(new Encounter(wave));
      const position = { ...station };
      mission.retreat(position);
      mission.tick(0.05, position);
      expect(mission.battle).toBeUndefined();
      expect(position.z).toBeGreaterThan(station.z);
      expect(mission.open).toBe(wave === "shark");
      expect(mission.stage).toBe(wave);
      expect(mission.tracking).toBeTrue();
    });
  }

  test("сохранение помнит этап, но не переносит его в новый учебный год", () => {
    const profile = { ...loadSave(null), friendship: "dive" };
    for (const rescue of ["crabs", "shark", "return", "pearl"] as const) {
      const save = loadSave(JSON.stringify({ ...profile, rescue }));
      expect(save.rescue).toBe(rescue);
      const mission = new RescueMission();
      mission.reset(save.rescue);
      expect(mission.battle).toBeUndefined();
      expect(mission.open).toBe(rescue !== "crabs");
      expect(mission.tracking).toBe(rescue !== "pearl");
      expect(newYear(save).rescue).toBeUndefined();
    }
  });

  test("старое сохранение, неизвестный этап или отсутствие допуска к нырку не дают награду", () => {
    const profile = { ...loadSave(null), friendship: "dive" };
    for (const fields of [
      {},
      { rescue: "unknown" },
      { friendship: "amulet", rescue: "pearl" },
    ]) {
      const save = loadSave(JSON.stringify({ ...profile, ...fields }));
      expect(save.rescue).toBeUndefined();
    }
  });
});
