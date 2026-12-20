import { describe, expect, test } from "bun:test";
import {
  basinRadius,
  court,
  entrance,
  gateZ,
  nearbyMember,
  palaceBlocks,
  pillars,
  slideInBasin,
  swimObstacles,
  throne,
  towerSites,
  underwaterLocation,
} from "../src/friendship/kingdomPlan";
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
    expect([...speakers]).toEqual(["Лира", "Король Нерей"]);
    expect(route.every(({ x }) => Math.abs(x) < 0.001)).toBe(true);
    expect(
      route.some((point) => underwaterLocation(point) === "Жемчужный дворец"),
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

  test("башня останавливает пловца, а под углом можно скользить вокруг неё", () => {
    const tower = towerSites.find(({ x, z }) => x > 0 && z === gateZ)!;
    const { x, z, radius } = tower;
    const start = { x, z: z + 4 };
    const contact = swim(start, tower).at(-1)!;
    expect(contact.x).toBeCloseTo(x);
    expect(contact.z).toBeGreaterThan(z + radius);
    const around = swim(contact, { x: x + 3.8, z: z - 3 });
    expect(around.every((point) => distance(point, tower) > radius)).toBe(true);
    expect(around.at(-1)!.z).toBeLessThan(z);
    expect(around.at(-1)!.x).toBeGreaterThan(x + radius);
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
