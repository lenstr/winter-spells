import { describe, expect, test } from "bun:test";
import { almanac } from "../src/almanac";
import { daysPerMonth, daysPerYear, months, schoolDate } from "../src/calendar";
import {
  isMatchDay,
  isMatchMorning,
  nextMatchDay,
} from "../src/tournament/schedule";

describe("Расписание квиддича", () => {
  test("четвёртое сентября и первое число остальных месяцев", () => {
    for (let day = 0; day < daysPerYear; day++) {
      const { month, number } = schoolDate(day);
      expect(isMatchDay(day)).toBe(number === (month === 0 ? 4 : 1));
    }
  });

  test("ближайший будущий матч, включая начало следующего учебного года", () => {
    expect(nextMatchDay(0)).toBe(3);
    expect(nextMatchDay(3)).toBe(daysPerMonth);
    expect(nextMatchDay(daysPerMonth)).toBe(2 * daysPerMonth);
    expect(nextMatchDay(daysPerYear - daysPerMonth)).toBe(3);
    expect(nextMatchDay(daysPerYear - 1)).toBe(3);
  });

  test("начать можно только в первые пять минут турнирного дня", () => {
    const october = daysPerMonth;
    expect(isMatchMorning(october - 1, 0)).toBe(false);
    expect(isMatchMorning(october, 0)).toBe(true);
    expect(isMatchMorning(october, 299_999)).toBe(true);
    expect(isMatchMorning(october, 300_000)).toBe(false);
    expect(isMatchMorning(october, 600_000)).toBe(false);
  });

  test("при смене месяца подсказка и отметка на числе меняются вместе", () => {
    for (const [month, [, genitive]] of months.entries()) {
      const html = almanac(0, month * daysPerMonth + 2);
      const number = month === 0 ? 4 : 1;
      expect(html.match(/aria-describedby="match-date"/g)).toHaveLength(1);
      expect(html).toContain(
        `data-action="day-${number - 1}" aria-describedby="match-date"`,
      );
      expect(html).toContain(`Квиддич · ${number} ${genitive} утром`);
      expect(html).toContain("первые 5 минут");
    }
  });
});
