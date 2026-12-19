import { describe, expect, test } from "bun:test";
import {
  daysPerYear,
  firstDayOfSeason,
  nextDay,
  schoolDate,
  seasons,
} from "../src/calendar";
import { almanac } from "../src/almanac";
import { houses } from "../src/houses";
import { loadSave } from "../src/rules";
import { immersion, onLake, onPier, pathways, sites } from "../src/land";

describe("Учебный год", () => {
  test("новая игра и старое сохранение начинаются осенью", () => {
    const start = loadSave(null);
    expect(schoolDate(start.day)).toEqual({
      number: 1,
      season: "autumn",
      month: 0,
      label: "1 сентября",
    });
    for (const day of [undefined, null, false, "21", -1, 84, 99, 2.4]) {
      const restored = loadSave(
        JSON.stringify({ caught: [2], seals: ["hall"], day }),
      );
      expect(restored.day).toBe(0);
      expect(restored.caught).toEqual([2]);
      expect(restored.seals).toEqual(["hall"]);
    }
  });

  test("календарь выделяет сегодняшний день и позволяет выбрать все 84 даты", () => {
    for (let day = 0; day < daysPerYear; day++) {
      const { month, number, label } = schoolDate(day);
      const html = almanac(day);
      expect(html.match(/data-month="/g)).toHaveLength(12);
      expect(html.match(/data-day="/g)).toHaveLength(7);
      expect(html.match(/aria-pressed="true"/g)).toHaveLength(2);
      expect(html).toContain(`data-month="${month}" aria-current="true"`);
      expect(html).toContain(
        `aria-label="${label}" aria-current="date" aria-pressed="true">${number}</button>`,
      );
      expect(html.match(/aria-current="date"/g)).toHaveLength(1);
      expect(html).toContain('type="button" disabled');
      const draft = almanac(nextDay(day), day);
      expect(draft).toContain("Перейти · " + label);
      expect(draft).not.toContain("disabled");
      expect(draft).toContain(`data-day="${number - 1}" aria-label="${label}"`);
    }
  });

  test("семь дней на месяц, три месяца на сезон, после августа новый сентябрь", () => {
    expect(daysPerYear).toBe(84);
    let date = 0;
    for (const season of seasons) {
      expect(firstDayOfSeason(season)).toBe(date);
      for (let i = 0; i < 3; i++) {
        const month = Math.floor(date / 7);
        for (let number = 1; number <= 7; number++) {
          const info = schoolDate(date);
          expect(info.season).toBe(season);
          expect(info.month).toBe(month);
          expect(info.number).toBe(number);
          date = nextDay(date);
        }
      }
    }
    expect(date).toBe(0);
    expect(schoolDate(83).label).toBe("7 августа");
  });
});

describe("Лунное озеро", () => {
  test("пристань сухая, с неё можно спуститься в воду", () => {
    expect(onLake(sites.lake)).toBe(true);
    expect(onPier(sites.lake)).toBe(true);
    expect(immersion(sites.lake)).toBe(0);
    expect(immersion({ x: 22, z: 38 })).toBe(0);
    expect(immersion({ x: 24, z: 39.5 })).toBeGreaterThan(0);
    expect(immersion({ x: 24, z: 39.5 })).toBeLessThan(1);
    expect(immersion({ x: 30, z: 42 })).toBe(1);
    expect(immersion(sites.yard)).toBe(0);
  });

  test("при посадке над водой Иней находит берег", () => {
    const routes = pathways([]);
    const lake = { x: 30, z: 42 };
    const bank = routes.nearest(lake, true);
    expect(onLake(bank)).toBe(false);
    expect(routes.free(bank.x, bank.z)).toBe(true);
  });
});

test("Зачисление в один из четырёх факультетов сохраняется вместе с датой", () => {
  const save = loadSave(null);
  expect(save.house).toBeUndefined();
  expect(new Set(houses.map((house) => house.id)).size).toBe(4);
  for (const house of houses) {
    const student = { ...save, house: house.id, day: 19 };
    expect(loadSave(JSON.stringify(student))).toEqual(student);
  }
  expect(
    loadSave(JSON.stringify({ ...save, house: "bad-id" })).house,
  ).toBeUndefined();
});
