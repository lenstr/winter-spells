import { describe, expect, test } from "bun:test";
import { Group, Vector3 } from "three";
import { mermaidSwim } from "../src/friendship/mermaidSwim";
import {
  basinRadius,
  acrossWall,
  backZ,
  court,
  entrance,
  gateZ,
  innerGateZ,
  nearbyMember,
  palaceBlocks,
  pillars,
  rearAxis,
  slideInBasin,
  swimObstacles,
  throne,
  towerSites,
  underwaterLocation,
} from "../src/friendship/kingdomPlan";
import {
  floorLevel,
  footing,
  palacePassage,
} from "../src/friendship/palacePassage";
import {
  lakeFloor,
  sandLevel,
  strokeBlend,
  waterline,
} from "../src/friendship/lakeFloor";
import { villageBlocks } from "../src/friendship/cottagePlan";
import {
  cornerTowers,
  shoreWall,
  wingAxis,
  shellAxis,
  guardLane,
} from "../src/friendship/wingPlan";
import { PalaceWatch } from "../src/friendship/palaceWatch";
import { distance, type Point } from "../src/land";

const obstacles = swimObstacles([...palaceBlocks, ...villageBlocks]);

// Apply each movement to the last corrected position, as when a direction
// key stays down. Testing the destination alone would miss a blocked arch.
function swim(start: Point, target: Point) {
  const count = Math.ceil(distance(start, target) / 0.1);
  const dx = (target.x - start.x) / count;
  const dz = (target.z - start.z) / count;
  const position = { ...start };
  return Array.from({ length: count }, () => {
    position.x += dx;
    position.z += dz;
    slideInBasin(position, obstacles);
    return { ...position };
  });
}

describe("Жемчужный дворец", () => {
  test("дозор преследует гостя без разговора, но в тайном ходе его не видит", () => {
    const watch = new PalaceWatch();
    const post = watch.guards[1];
    const guest = { x: shellAxis, z: guardLane };
    for (let i = 0; i < 80; i++) {
      watch.tick(guest, 0.05);
      expect(post.alert).toBeFalse();
    }
    watch.tick({ x: -wingAxis, z: -19.19 }, 0.05);
    guest.x = post.position.x + 0.1;
    watch.tick(guest, 0.05);
    expect(post.alert).toBeTrue();
    for (let i = 0; i < 24; i++) {
      watch.tick(guest, 0.05);
    }
    expect(guest).toEqual({ x: wingAxis, z: 1.2 });
    expect(watch.isLit(-1)).toBeTrue();
    expect(watch.granted).toBeFalse();
  });

  test("обе звезды отпирают трон и задние ворота только для своего игрока", () => {
    const watch = new PalaceWatch();
    const door = palacePassage(watch);
    const second = new PalaceWatch();
    const before = { x: 0, z: innerGateZ + 1.5 };
    door.update(before, 1);
    expect(acrossWall(before, throne, 0, door.doors)).toBeTrue();
    for (const side of [-1, 1]) {
      const rear = { x: rearAxis * side, z: backZ - 1 };
      door.update(rear, 1);
      expect(
        acrossWall(rear, { ...rear, z: backZ + 1 }, 0, door.doors),
      ).toBeTrue();
      const flank = { x: side * shellAxis, z: -11.15 };
      door.update(flank, 1);
      expect(
        acrossWall(flank, { ...flank, x: side * 7 }, 0, door.doors),
      ).toBeTrue();
      watch.tick({ x: side * wingAxis, z: -19.19 }, 0.05);
    }
    expect(watch.granted).toBeTrue();
    expect(second.granted).toBeFalse();
    door.update(before, 1);
    expect(acrossWall(before, throne, 0, door.doors)).toBeFalse();
    watch.reset();
    expect(watch.granted).toBeFalse();
    watch.arrive(true);
    expect(watch.granted).toBeTrue();
  });
  test("после открытия ворот путь от Лиры к королю идёт по прямой", () => {
    const route = swim(entrance, throne);
    const speakers = new Set(route.map((point) => nearbyMember(point)?.name));
    speakers.delete(undefined);
    expect([...speakers]).toEqual(["Лира", "Страж Риф", "Король Нерей"]);
    expect(route.every(({ x }) => Math.abs(x) < 0.001)).toBe(true);
    expect(
      route.some((point) => underwaterLocation(point) === "Жемчужная галерея"),
    ).toBe(true);

    const end = route.at(-1)!;
    expect(underwaterLocation(end)).toBe("Тронный зал");
    expect(end.z).toBeGreaterThan(throne.z + 1);
    expect(nearbyMember(end)?.position).toEqual(throne);
    const behind = { x: throne.x, z: throne.z - 2.5 };
    expect(nearbyMember(behind)).toBeUndefined();
    expect(distance(swim(end, entrance).at(-1)!, entrance)).toBeLessThan(0.001);
  });

  for (const name of ["Лира", "Янтарка", "Коралла"]) {
    test(`${name} доступна для беседы, сквозь неё нельзя проплыть`, () => {
      const mermaid = court.find((resident) => resident.name === name)!;
      const way = name === "Лира" ? entrance : { x: mermaid.position.x, z: 21 };
      const approach =
        way === entrance ? entrance : swim(entrance, way).at(-1)!;
      expect(distance(approach, way)).toBeLessThan(0.001);
      const end = swim(approach, mermaid.position).at(-1)!;
      expect(nearbyMember(end)).toBe(mermaid);
      expect(underwaterLocation(end)).toBe(mermaid.place);
      expect(distance(end, mermaid.position)).toBeGreaterThan(0.8);
      const back = swim(end, way).at(-1)!;
      expect(distance(back, way)).toBeLessThan(0.001);
      if (way !== entrance) {
        expect(distance(swim(back, entrance).at(-1)!, entrance)).toBeLessThan(
          0.001,
        );
      }
    });
  }

  for (const [index, member] of court.slice(0, 3).entries()) {
    test(`${member.name} плывёт, останавливается для беседы и продолжает путь`, () => {
      const root = new Group();
      const home = member.position;
      root.position.set(home.x, -4.5, home.z);
      const advance = mermaidSwim(index, home, { root, update() {} });
      const visitor = new Vector3(entrance.x, -4.5, entrance.z);
      const resident = { ...member, position: root.position };
      const moving = swimObstacles([], [resident]);
      let time = 0;
      function tick(speaking = false) {
        time += 0.05;
        advance(time, 0.05, visitor, speaking);
      }
      for (let i = 0; i < 40; i++) {
        tick();
      }
      const stop = root.position.clone();
      expect(distance(stop, home)).toBeGreaterThan(0.9);
      expect(distance(moving[0], stop)).toBeLessThan(0.01);
      visitor.copy(stop);
      visitor.z += 2;
      tick();
      expect(nearbyMember(visitor, 3.35, [resident])).toBe(resident);
      visitor.z += 4;
      for (let i = 0; i < 30; i++) {
        tick(true);
      }
      expect(root.position.equals(stop)).toBeTrue();
      for (let i = 0; i < 30; i++) {
        tick();
      }
      expect(distance(root.position, stop)).toBeGreaterThan(0.5);
      expect(distance(moving[0], root.position)).toBeLessThan(0.01);
    });
  }

  test("башня у лестницы останавливает пловца, вокруг крыла можно обойти по дну", () => {
    const tower = towerSites.find(({ x, z }) => x > 0 && z === gateZ)!;
    const { x, z, radius } = tower;
    const start = { x: x - 1.15, z: z + 4 };
    const contact = swim(start, tower).at(-1)!;
    expect(distance(contact, tower)).toBeGreaterThan(radius);
    expect(contact.z).toBeGreaterThan(z);
    const along = swim(
      { x: 7, z: gateZ + 1.05 },
      { x: shoreWall + 2.1, z: gateZ + 1.05 },
    );
    const outside = { x: shoreWall + 2.1, z: backZ - 3 };
    const around = [...along, ...swim(along.at(-1)!, outside)];
    expect(around.every((point) => distance(point, tower) > radius)).toBe(true);
    expect(around.at(-1)!.z).toBeLessThan(z);
    expect(around.at(-1)!.x).toBeGreaterThan(x + radius);
    expect(distance(around.at(-1)!, outside)).toBeLessThan(0.001);
  });

  test("между шпилями и поверхностью остаётся большой слой воды", () => {
    for (const tower of [...cornerTowers, ...towerSites]) {
      expect(waterline - tower.peak).toBeGreaterThan(12);
    }
  });

  test("подъём к дворцу и оба спуска непрерывны, у ворот нет скачка высоты", () => {
    expect(lakeFloor(entrance)).toBe(sandLevel);
    const hall = { x: 0, z: 1.2 };
    for (const side of [-1, 1]) {
      const x = side * rearAxis;
      const path = [
        ...swim(entrance, hall),
        ...swim({ x, z: backZ + 2 }, { x, z: backZ - 7 }),
      ];
      let level = sandLevel;
      for (const point of path) {
        const height = lakeFloor(point);
        expect(Math.abs(height - level)).toBeLessThan(0.12);
        level = height;
      }
      expect(level).toBe(sandLevel);
      const door = palacePassage();
      const inside = { x, z: backZ + 2 };
      const outside = { x, z: backZ - 2 };
      expect(acrossWall(inside, outside, 0, door.doors)).toBeTrue();
      door.update(inside, 1);
      expect(acrossWall(inside, outside, 0, door.doors)).toBeFalse();
      door.update(entrance, 2);
      expect(acrossWall(inside, outside, 0, door.doors)).toBeTrue();
      door.update(outside, 1);
      expect(acrossWall(inside, outside, 0, door.doors)).toBeFalse();
    }
  });

  test("новые крылья проходимы от арок до дальних залов и обратно к трону", () => {
    for (const side of [-1, 1]) {
      const x = side * shellAxis;
      const entry = swim({ x: 0, z: 1.2 }, { x, z: 1.2 }).at(-1)!;
      expect(entry.x).toBeCloseTo(x);
      const path = swim(entry, { x, z: -18.9 });
      expect(path.every((p) => lakeFloor(p) === floorLevel)).toBeTrue();
      expect(underwaterLocation(path.at(-1)!)).toBe(
        side < 0 ? "Звёздная обсерватория" : "Бальный зал",
      );
      const turn = swim(path.at(-1)!, { x, z: -11.65 }).at(-1)!;
      const hall = swim(turn, { x: side * 6.4, z: turn.z }).at(-1)!;
      expect(underwaterLocation(hall)).toBe("Тронный зал");
    }
  });

  test("ускорение плавно поднимает героя, отпускание возвращает на дно", () => {
    let lift = strokeBlend(0, true, 1 / 60);
    expect(lift).toBeGreaterThan(0);
    expect(lift).toBeLessThan(0.2);
    lift = strokeBlend(lift, true, 1);
    expect(lift).toBe(1);
    expect(strokeBlend(lift, false, 1)).toBe(0);
  });

  test("створки открываются с обеих сторон и не выдают трон за закрытой дверью", () => {
    const a = palacePassage();
    const b = palacePassage();
    const before = { x: 0, z: innerGateZ + 0.25 };
    expect(nearbyMember(before, 8, court, a.doors)).toBeUndefined();
    expect(acrossWall(before, throne, 0, a.doors)).toBeTrue();
    const stopped = { ...before };
    slideInBasin(stopped, obstacles, a.doors);
    expect(stopped.z).toBeGreaterThan(before.z);
    a.update(before, 1);
    expect(acrossWall(before, throne, 0, a.doors)).toBeFalse();
    expect(acrossWall(before, throne, 0, b.doors)).toBeTrue();
    expect(a.portals[0].amount).toBe(0);
    a.update(entrance, 2);
    expect(a.portals[1].amount).toBe(0);
    a.update({ x: 0, z: innerGateZ - 2 }, 1);
    expect(a.portals[1].amount).toBe(1);
  });

  test("обе боковые комнаты доступны из галереи, а за дворцом снова можно плыть", () => {
    const center = { x: 0, z: 1.2 };
    expect(footing(entrance)).toBe(0);
    expect(footing(center)).toBe(1);
    for (const side of [-1, 1]) {
      const wing = { x: side * 5.9, z: center.z };
      const end = swim(center, wing).at(-1)!;
      expect(distance(end, wing)).toBeLessThan(0.001);
      expect(underwaterLocation(end)).toBe(
        side < 0 ? "Зал золотой арфы" : "Коралловый сад",
      );
      expect(swim(end, { ...wing, z: -6 }).at(-1)!.z).toBeGreaterThan(
        innerGateZ,
      );
      const exit = { x: side * 5.4, z: backZ - 1 };
      const outside = swim({ ...exit, z: backZ + 3 }, exit).at(-1)!;
      expect(distance(outside, exit)).toBeLessThan(0.001);
      expect(footing(outside)).toBe(0);
    }
  });

  test("попадание точно в центр опоры не оставляет пловца внутри", () => {
    const column = pillars[0];
    const position = { x: column.x, z: column.z };
    slideInBasin(position, obstacles);
    expect(distance(position, column)).toBeGreaterThan(column.radius);
    expect(distance(position, column)).toBeLessThan(1);
  });

  test("кромка рифа сохраняет направление и позволяет вернуться в озеро", () => {
    for (let i = 0; i < 16; i++) {
      const angle = (i * Math.PI) / 8;
      const x = Math.cos(angle);
      const z = Math.sin(angle);
      const edge = { x: 2 * x * basinRadius, z: 2 * z * basinRadius };
      slideInBasin(edge, obstacles);
      expect(edge.x).toBeCloseTo(x * basinRadius);
      expect(edge.z).toBeCloseTo(z * basinRadius);
      const inside = { x: edge.x - x, z: edge.z - z };
      slideInBasin(inside, obstacles);
      expect(Math.hypot(inside.x, inside.z)).toBeCloseTo(basinRadius - 1);
    }
  });
});
