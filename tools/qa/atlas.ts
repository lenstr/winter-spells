import { strict as assert } from "node:assert";
import { exercisePage, type GamePage } from "./game_page";

async function keyboard(game: GamePage) {
  const page = game.page;
  const key = (name: string) => page.keyboard.press(name);
  async function focus(id: string) {
    await game.until(([view]) => view.focus === id, "keyboard focus " + id);
  }
  async function tabTo(id: string, reverse = false) {
    for (let i = 0; i < 38; i++) {
      const current = game.view().focus;
      if (current === id) return;
      await key(reverse ? "Shift+Tab" : "Tab");
      await game.until(
        ([view]) => view.focus !== current,
        "next control after " + current,
        2500,
      );
    }
    assert.fail("Cannot tab to " + id);
  }
  await game.ready();
  await key("Escape");
  await game.at("pause");
  await tabTo("restart", true);
  await game.until(
    ([view]) => !!view.buttons.restart,
    "scroll to the final option",
  );
  await game.save("restart-visible");
  await key("Enter");
  await game.at("restart");
  await key("Escape");
  await game.at("pause");
  await tabTo("calendar");
  await key("Enter");
  await game.at("calendar");
  await focus("month/0");
  assert.equal(
    Object.keys(game.view().buttons).filter((k) => k.startsWith("month/"))
      .length,
    12,
  );
  await game.click("month/11");
  await game.touch("day/83");
  await focus("travel_day/83");
  assert.equal(game.view().day, 0);
  await key("Escape");
  await game.at("play");
  assert.equal(game.view().day, 0);
  await key("KeyJ");
  await game.at("journal");
  await key("KeyM");
  await game.at("map");
  await focus("to/yard");
  const frozen = game.view().clock;
  for (const [code, id] of [
    ["ArrowLeft", "to/stars"],
    ["ArrowRight", "to/yard"],
    ["ArrowRight", "to/bells"],
  ]) {
    await key(code);
    await focus(id);
  }
  await tabTo("to/stones");
  await tabTo("to/hall", true);
  await key("ArrowUp");
  await focus("atlas/castle");
  await key("ArrowDown");
  await focus("to/hall");
  await key("ArrowUp");
  await key("ArrowRight");
  await key("Enter");
  await game.until(
    ([view]) => !!view.buttons["rail-route/1"],
    "switch to railway",
  );
  await key("ArrowDown");
  await focus("to/station");
  await key("ArrowDown");
  await focus("rail-route/0");
  await key("ArrowUp");
  await key("ArrowUp");
  await key("ArrowLeft");
  await key("Enter");
  await game.until(([view]) => !!view.buttons["school/0"], "switch to castle");
  await tabTo("schedule");
  await key("Enter");
  await game.at("schedule");
  await key("KeyM");
  await game.at("map");
  await game.touch("atlas/castle");
  await game.touch("atlas/wings");
  await game.until(([view]) => !!view.buttons["school/14"], "wing stops");
  await game.save("classes");
  await key("KeyK");
  await game.at("calendar");
  await game.click("month/3");
  await game.touch("day/24");
  await game.save("draft");
  await focus("travel_day/24");
  assert.equal(game.view().clock, frozen);
  await key("Enter");
  await game.at("play");
  assert.equal(game.view().day, 24);
  await key("KeyM");
  await game.at("map");
  await game.touch("sky-map");
  await game.touch("walk-map");
  await game.until(([v]) => !!v.buttons["walk/1"], "farm chart");
  await game.touch("atlas/valley");
  await game.until(([v]) => !!v.buttons["to/pitch"], "all valley stops");
  await game.save("winter");
  await game.touch("to/hall");
  await game.until(([v]) => v.route === "hall" && !!v.buttons.guide, "compass");
  await page.keyboard.down("KeyG");
  const start = game.view().point;
  await game.until(
    ([v]) => Math.hypot(v.point[0] - start[0], v.point[1] - start[1]) > 2.7,
    "hold to follow",
  );
  await page.keyboard.up("KeyG");
  await page.waitForTimeout(500);
  await game.next();
  const stopped = game.view().point;
  await page.waitForTimeout(500);
  await game.next();
  assert.ok(
    Math.hypot(
      game.view().point[0] - stopped[0],
      game.view().point[1] - stopped[1],
    ) < 0.07,
  );
  await game.touch("cancel_route");
  await game.until(([v]) => !v.route, "cancel compass");
}

await exercisePage("atlas", keyboard);
