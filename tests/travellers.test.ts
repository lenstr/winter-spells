import { describe, expect, test } from "bun:test";
import { distance } from "../src/land";
import { countryFree, countryHeight } from "../src/skyway/country";
import { farmSites, gates, roadAt, roadGap } from "../src/skyway/road";
import { travellers } from "../src/skyway/travellers";

describe("Попутчики от школы до Лунной Гавани", () => {
  test("жители встречаются на перевале, у каждой фермы и на мостах", () => {
    const stops = travellers.flatMap(({ stops }) => stops);
    expect(stops.some((stop) => stop.x > gates.castle.x && stop.x < 100)).toBe(
      true,
    );
    for (const farm of farmSites) {
      const atStall = stops.some(
        (stop) =>
          Math.abs(stop.x - farm.x) < 4 &&
          Math.abs(stop.z - farm.z) < 1 &&
          stop.wait >= 3,
      );
      expect(atStall, "Ферма у отметки " + farm.x).toBe(true);
    }

    let start: number | undefined;
    for (let x = gates.castle.x; x <= gates.harbour.x + 1; x++) {
      if (roadAt(x).bridge) {
        start ??= x;
      } else if (start !== undefined) {
        const left = start;
        expect(
          stops.some((stop) => stop.x >= left && stop.x < x),
          "Мост у отметки " + left,
        ).toBe(true);
        start = undefined;
      }
    }
  });

  test("у каждого жителя свой разговор и доступная остановка у тропы", () => {
    const names = new Set<string>();
    for (const traveller of travellers) {
      expect(names.has(traveller.name)).toBe(false);
      names.add(traveller.name);
      expect(traveller.question.length).toBeLessThanOrEqual(24);
      expect(traveller.question.endsWith("?")).toBe(true);
      expect(traveller.reply.trim().length).toBeGreaterThan(0);
      const lines = traveller.stops.map((stop) => stop.line);
      expect(new Set([...lines, traveller.reply]).size).toBe(lines.length + 1);
      expect(
        traveller.stops.some((stop) => roadGap(stop) < 1.6 && stop.wait >= 3),
      ).toBe(true);
    }
  });

  for (const { name, stops } of travellers) {
    test(name + " проходит весь маршрут без препятствий и обрывов", () => {
      for (let leg = 1; leg < stops.length; leg++) {
        const from = stops[leg - 1];
        const to = stops[leg];
        const samples = Math.ceil(distance(from, to) / 0.12);
        expect(samples).toBeGreaterThan(0);
        let y = countryHeight(from.x, from.z);
        for (let i = 0; i <= samples; i++) {
          const t = i / samples;
          const x = from.x + (to.x - from.x) * t;
          const z = from.z + (to.z - from.z) * t;
          const height = countryHeight(x, z);
          expect(countryFree({ x, z }, 0.4)).toBe(true);
          expect(Math.abs(height - y)).toBeLessThan(0.17);
          y = height;
        }
      }
    });
  }
});
