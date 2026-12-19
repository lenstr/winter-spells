import { describe, expect, test } from "bun:test";
import { lesson, schedule } from "../src/academic/lessons";
import { daysPerYear, schoolDate } from "../src/calendar";

function classes(day: number, completed: number[] = []) {
  return Array.from(
    schedule(day, completed).matchAll(/data-action="class-(\d)"/g),
    (match) => Number(match[1]),
  );
}

describe("Школьные занятия", () => {
  test("порядок меняется каждый день, завершённые уроки доступны снова", () => {
    for (let day = 0; day < daysPerYear; day++) {
      const order = classes(day);
      expect(order).not.toEqual(classes((day + 1) % daysPerYear));
      expect([...order].sort()).toEqual([0, 1, 2, 3]);
      expect(schedule(day, [])).toContain(schoolDate(day).label);
      expect(classes(day, order)).toEqual(order);
      expect(schedule(day, order)).toContain("Все уроки пройдены");
    }
    expect(schedule(0, [3, 3, 1])).toContain("Пройдено 2 из 4");
  });

  test("каждое занятие 1 сентября можно пройти по рисунку", () => {
    const keys = [
      [1, 2, 0],
      [0, 3, 0, 1, 1, 2],
      [1, 3, 0, 4, 2],
      [0, 1, 2, 1, 0, 2],
    ];
    for (const [index, steps] of keys.entries()) {
      const sounds: boolean[] = [];
      let completions = 0;
      const practice = lesson(
        index,
        0,
        () => {
          completions++;
        },
        (good) => sounds.push(good),
      );
      for (const correct of steps) {
        const before = practice.html;
        expect(practice.answer((correct + 1) % 3)).toBeString();
        expect(sounds.at(-1)).toBe(false);
        expect(practice.html).toBe(before);
        expect(completions).toBe(0);
        practice.answer(correct);
        expect(sounds.at(-1)).toBe(true);
        expect(practice.html).not.toBe(before);
      }
      practice.answer(0);
      expect(completions).toBe(1);
      expect(practice.html).toContain('data-action="schedule"');
      expect(practice.html).toContain('data-action="close"');
      expect(practice.html).not.toContain("data-answer=");
    }
  });

  test("во все 84 дня на экране есть подходящий ответ для каждого шага", () => {
    for (let day = 0; day < daysPerYear; day++) {
      for (const index of classes(day)) {
        let completed = false;
        const practice = lesson(
          index,
          day,
          () => {
            completed = true;
          },
          () => {},
        );
        for (let step = 0; step < 6 && !completed; step++) {
          const html = practice.html;
          expect(html).not.toMatch(/undefined|NaN/);
          const answers = html.matchAll(/data-answer="(\d+)"/g);
          for (const match of answers) {
            if (!practice.answer(Number(match[1]))) {
              break;
            }
          }
        }
        expect(completed).toBe(true);
      }
    }
  });
});
