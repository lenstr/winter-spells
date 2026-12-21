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
  palaceHalfWidth,
  pillars,
  slideInBasin,
  swimObstacles,
  throne,
  towerSites,
  underwaterLocation,
} from "../src/friendship/kingdomPlan";
import { footing, palacePassage } from "../src/friendship/palacePassage";
import { distance, type Point } from "../src/land";

const obstacles = swimObstacles(palaceBlocks);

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
  test("по прямой от входа можно поговорить с Лирой и доплыть до короля", () => {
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
      const end = swim(entrance, mermaid.position).at(-1)!;
      expect(nearbyMember(end)).toBe(mermaid);
      expect(underwaterLocation(end)).toBe(mermaid.place);
      expect(distance(end, mermaid.position)).toBeGreaterThan(0.8);
      expect(distance(swim(end, entrance).at(-1)!, entrance)).toBeLessThan(
        0.001,
      );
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

  test("башня останавливает пловца, а под углом можно скользить вокруг неё", () => {
    const tower = towerSites.find(({ x, z }) => x > 0 && z === gateZ)!;
    const { x, z, radius } = tower;
    const start = { x, z: z + 4 };
    const contact = swim(start, tower).at(-1)!;
    expect(contact.x).toBeCloseTo(x);
    expect(contact.z).toBeGreaterThan(z + radius);
    const along = swim(contact, { x: palaceHalfWidth + 2.4, z: z - 3 });
    expect(along.find((p) => Math.abs(p.x - 7) < 0.1)!.z).toBeGreaterThan(z);
    const outside = { x: palaceHalfWidth + 2.4, z: backZ - 3 };
    const around = [...along, ...swim(along.at(-1)!, outside)];
    expect(around.every((point) => distance(point, tower) > radius)).toBe(true);
    expect(around.at(-1)!.z).toBeLessThan(z);
    expect(around.at(-1)!.x).toBeGreaterThan(x + radius);
    expect(distance(around.at(-1)!, outside)).toBeLessThan(0.001);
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
