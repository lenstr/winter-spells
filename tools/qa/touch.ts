import { strict as assert } from "node:assert";
import { exercisePage, type GamePage, type Point } from "./game_page";

async function route(game: GamePage) {
  const page = game.page;
  const input = await page.context().newCDPSession(page);
  async function send(
    phase: "touchStart" | "touchMove" | "touchEnd",
    ...points: Point[]
  ) {
    await input.send("Input.dispatchTouchEvent", {
      type: phase,
      touchPoints: points.map(([x, y], id) => ({ x, y, id })),
    });
  }
  async function reveal(id: string) {
    for (let i = 0; i < 17 && !game.view().buttons[id]; i++) {
      const [width, height] = game.view().size;
      const from: Point = [width * 0.52, height * 0.79];
      await send("touchStart", from);
      for (let j = 1; j <= 6; j++) {
        await send("touchMove", [from[0], from[1] - j * 18]);
      }
      await send("touchEnd");
      await game.next();
      await game.next();
    }
    assert.ok(game.view().buttons[id], "Visible button " + id);
  }
  async function travel(destination: string) {
    await game.touch("map");
    await game.at("map");
    const id = "to/" + destination;
    await game.touch(id);
    await game.until(
      ([v]) => v.route === destination && !!v.buttons.guide,
      "route to " + destination,
    );
  }
  async function hold() {
    const at = game.view().buttons.guide;
    await send("touchStart", at);
    try {
      await game.until(([v]) => !v.route, "hold guide to arrival", 47000);
    } finally {
      await send("touchEnd");
    }
    await game.next();
  }
  await game.ready();
  if (process.argv.includes("--phone")) {
    const state = game.view();
    assert(state.mobile && state.economy);
    assert(
      state.screen[0] > state.size[0],
      "keep extra samples for the mobile scene",
    );
  }
  await game.save("landscape");
  await game.touch("hero");
  await game.until(([v]) => v.hero === "Лев", "touch hero portrait");
  await travel("bells");
  const started = game.view().point;
  await page.waitForTimeout(380);
  await game.next();
  assert.deepEqual(game.view().point, started);
  await page.keyboard.down("KeyG");
  await game.until(
    ([v]) => Math.hypot(v.point[0] - started[0], v.point[1] - started[1]) > 2,
    "follow with G",
  );
  await page.keyboard.up("KeyG");
  await page.waitForTimeout(260);
  const stopped = game.view().point;
  await page.waitForTimeout(390);
  await game.next();
  assert.deepEqual(game.view().point, stopped);
  await game.touch("cancel_route");
  await game.until(([v]) => !v.route, "cancel travel");
  await travel("bells");
  await hold();
  assert.equal(game.view().place, "Колокольня");
  await game.touch("use");
  await game.until(
    ([v]) => !!v.buttons["note/0"] || !!v.buttons["note/1"],
    "start bells",
  );
  await game.save("bells");
  await page.setViewportSize({ width: 390, height: 844 });
  await game.until(
    ([v]) => v.size[0] === 390 && v.size[1] === 844,
    "turn to portrait",
  );
  await game.save("portrait");
  await game.touch("pause");
  await game.at("pause");
  await reveal("quality");
  const previous = game.view().economy;
  await game.touch("quality");
  await game.until(([v]) => v.economy !== previous, "change quality");
  const view = game.view();
  if (!view.mobile) assert(view.screen[0] < 330);
  else assert(view.screen[0] >= 390);
  await game.touch("close");
  await game.at("play");
  await travel("yard");
  await hold();
  assert.ok(game.view().place.includes("Двор"));
  const origin: Point = [78, 749];
  await send("touchStart", origin);
  await send("touchMove", [78, 679]);
  const start = game.view().point;
  // Keep the original contact when the jump button greys out in the air.
  const jump = game.view().buttons.jump;
  assert.ok(jump);
  await send("touchStart", [78, 679], jump);
  await game.until(([v]) => v.altitude > 0.22, "jump while moving");
  assert.ok(game.view().buttons["unavailable/jump"]);
  await send("touchStart", [78, 679], jump, game.view().buttons.cast);
  await game.until(
    ([v]) => v.cast > 0 && v.altitude > 0,
    "wand with three touches",
  );
  await game.save("jump_cast");
  await send("touchEnd");
  assert.ok(
    Math.hypot(
      start[0] - game.view().point[0],
      start[1] - game.view().point[1],
    ) > 0.4,
  );
  await page.waitForTimeout(870);
  await game.touch("griffin");
  await game.until(([v]) => v.air && !!v.buttons.use, "mount on touch");
  await page.waitForTimeout(1330);
  await game.save("air");
  await game.touch("use");
  await game.until(([v]) => v.race > 0.05, "start race");
  await send("touchStart", game.view().buttons.jump);
  await page.waitForTimeout(590);
  await send("touchEnd");
  await game.touch("griffin");
  await game.until(([v]) => !v.air, "touch landing");
  await game.touch("journal");
  await game.at("journal");
  await game.save("journal");
  console.log("TOUCH_OK", game.view().hero, game.view().screen);
}
await exercisePage("touch", route, {
  viewport: { width: 844, height: 390 },
  mobile: true,
});
