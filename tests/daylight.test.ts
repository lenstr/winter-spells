import { describe, expect, test } from "bun:test";
import { BedtimeNotice, SchoolClock } from "../src/daylight";

describe("Школьные часы", () => {
  test("вечереет на десятой минуте, ночь длится до сна", () => {
    const clock = new SchoolClock();
    clock.tick(0, 0, true);
    clock.tick(0, 540_000, true);
    expect(clock.darkness).toBe(0);
    clock.tick(0, 570_000, true);
    expect(clock.darkness).toBeCloseTo(0.5);
    clock.tick(0, 599_999, true);
    expect(clock.night).toBe(false);
    clock.tick(0, 600_000, true);
    expect(clock.night).toBe(true);
    clock.tick(0, 24 * 3600_000, true);
    expect(clock.darkness).toBe(1);
    expect(clock.night).toBe(true);
    clock.morning();
    expect(clock.milliseconds).toBe(0);
    expect(clock.darkness).toBe(0);
  });

  test("общее время идёт один раз, пока играет хотя бы один герой", () => {
    const clock = new SchoolClock();
    clock.tick(1, 100, true);
    clock.tick(0, 200, true);
    clock.tick(1, 300, false);
    clock.tick(0, 400, false);
    clock.tick(0, 900_000, false);
    clock.tick(1, 901_000, true);
    clock.tick(1, 901_100, false);
    expect(clock.milliseconds).toBe(400);
  });

  test("сохранённая ночь не заканчивается при загрузке", () => {
    expect(new SchoolClock(600_000).night).toBe(true);
    expect(new SchoolClock(580_000).milliseconds).toBe(580_000);
    for (const invalid of [-1, NaN, Infinity]) {
      expect(new SchoolClock(invalid).milliseconds).toBe(0);
    }
  });
});

describe("Пора спать", () => {
  test("показывается на семь секунд один раз за ночь", () => {
    const notice = new BedtimeNotice(false);
    expect(notice.update(0, false, true)).toBe(false);
    expect(notice.update(123, true, true)).toBe(true);
    expect(notice.update(7122, true, true)).toBe(true);
    expect(notice.update(7123, true, true)).toBe(false);
    expect(notice.update(9200, true, true)).toBe(false);
    expect(new BedtimeNotice(true).update(0, true, true)).toBe(false);
    expect(notice.update(9400, false, true)).toBe(false);
    expect(notice.update(609400, true, true)).toBe(true);
  });

  test("меню не отнимает время у подсказки, сон её убирает", () => {
    const notice = new BedtimeNotice(false);
    expect(notice.update(0, true, false)).toBe(false);
    expect(notice.update(8000, true, true)).toBe(true);
    expect(notice.update(9000, true, false)).toBe(false);
    expect(notice.update(30000, true, true)).toBe(true);
    expect(notice.update(35999, true, true)).toBe(true);
    expect(notice.update(36000, true, true)).toBe(false);
    notice.update(37000, false, true);
    expect(notice.update(638000, true, true)).toBe(true);
    expect(notice.update(639000, false, true)).toBe(false);
  });
});
