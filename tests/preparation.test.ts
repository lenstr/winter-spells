import { expect, test } from "bun:test";
import { prepare } from "../src/preparation";

function destination() {
  const steps: string[] = [];
  function* build() {
    steps.push("paving");
    yield;
    steps.push("houses");
    yield;
    steps.push("port");
    return { name: "Лунная Гавань" };
  }
  function* warm() {
    steps.push("program");
    yield;
    steps.push("texture");
  }
  return { steps, task: prepare(build(), warm) };
}

test("На подходе за кадр выполняется один этап, повторный вход использует ту же модель", () => {
  const { task, steps } = destination();
  for (const [i, step] of [
    "paving",
    "houses",
    "port",
    "program",
    "texture",
  ].entries()) {
    expect(steps).toHaveLength(i);
    expect(task.advance()).toBe(true);
    expect(steps.at(-1)).toBe(step);
  }
  expect(task.advance()).toBe(false);
  const town = task.finish();
  expect(task.finish()).toBe(town);
  expect(steps).toHaveLength(5);
});

test("Прямое прибытие на любом этапе достраивает город и пропускает оставшийся прогрев", () => {
  for (let frames = 0; frames <= 4; frames++) {
    const { task, steps } = destination();
    for (let i = 0; i < frames; i++) {
      task.advance();
    }
    expect(task.finish().name).toBe("Лунная Гавань");
    expect(task.advance()).toBe(false);
    expect(steps.slice(0, 3)).toEqual(["paving", "houses", "port"]);
    expect(steps).toHaveLength(Math.max(3, frames));
  }
});
