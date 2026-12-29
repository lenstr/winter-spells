import { strict as assert } from "node:assert";
import type { Page } from "playwright-core";
import { exercisePage, type GamePage } from "./game_page";

type Input = {
  x?: number;
  y?: number;
  rx?: number;
  ry?: number;
  held?: number[];
  left?: number;
  right?: number;
} | null;
type Inputs = [Input, Input];
type TestWindow = Window & { setTestPads: (input: Inputs) => void };

async function devices(page: Page) {
  await page.addInitScript(() => {
    let connected: (Gamepad | null)[] = [];
    Object.defineProperty(navigator, "getGamepads", {
      configurable: true,
      value: () => connected,
    });
    (window as TestWindow).setTestPads = (input) => {
      const before = connected;
      connected = input.map((state, i) => {
        if (!state) return null;
        const buttons = Array.from({ length: 17 }, (_, index) => {
          let value = state.held?.includes(index) ? 1 : 0;
          if (index === 6) value = state.left ?? value;
          if (index === 7) value = state.right ?? value;
          return { pressed: value > 0.5, touched: value > 0, value };
        });
        return {
          id: "Standard Controller " + (i + 1),
          mapping: "standard",
          index: i,
          connected: true,
          timestamp: performance.now(),
          buttons,
          axes: [state.x ?? 0, state.y ?? 0, state.rx ?? 0, state.ry ?? 0],
        } as Gamepad;
      });
      for (let i = 0; i < 2; i++) {
        if (Boolean(before[i]) === Boolean(connected[i])) continue;
        const event = new Event(
          connected[i] ? "gamepadconnected" : "gamepaddisconnected",
        );
        Object.defineProperty(event, "gamepad", {
          value: connected[i] ?? before[i],
        });
        window.dispatchEvent(event);
      }
    };
  });
}
async function pads(game: GamePage, first: Input, second: Input) {
  await game.page.evaluate(
    (input) => (window as TestWindow).setTestPads(input),
    [first, second] as Inputs,
  );
  await game.next();
  await game.next();
}

const pressed = (button: number) => ({ held: [button] });
async function check(game: GamePage) {
  await game.until(
    (v) => v.length === 2 && v.every((view) => view.page === "creator"),
    "two designers",
  );
  await pads(game, {}, {});
  console.log(
    "BROWSER_SEATS",
    game.views.map((view) => view.device),
  );
  assert.deepEqual(
    game.views.map((view) => view.device),
    [0, 1],
  );
  await pads(game, pressed(0), pressed(0));
  await game.until(
    (v) => v.every((view) => view.page === "assembly"),
    "A in both wardrobes",
  );
  await pads(game, {}, {});
  await pads(game, pressed(1), pressed(1));
  await pads(game, {}, {});
  await game.until(
    (v) => v.every((view) => view.step === "choice"),
    "independent choices",
  );
  await pads(game, {}, pressed(15));
  await pads(game, {}, {});
  assert.equal(game.view(0).focus, "house/0");
  assert.equal(game.view(1).focus, "house/1");
  await game.save("select");
  await pads(game, pressed(0), pressed(0));
  await pads(game, {}, {});
  assert.equal(game.view(0).house, "wing");
  assert.equal(game.view(1).house, "grove");
  await pads(game, pressed(1), pressed(1));
  await pads(game, {}, {});
  await game.until(
    (v) => v.every((view) => view.page === "play"),
    "both in courtyard",
  );
  await game.save("ready");
  const [left, right] = game.views.map((view) => view.point);
  await pads(game, { x: 0.11 }, { y: 0.1 });
  assert.deepEqual(game.view().point, left);
  assert.deepEqual(game.view(1).point, right);
  await pads(game, { x: -1 }, { y: -1 });
  await game.until(
    ([a, b]) => a.point[0] < left[0] - 0.68 && b.point[1] < right[1] - 0.68,
    "separate axes",
  );
  assert.ok(Math.abs(game.view().point[1] - left[1]) < 0.08);
  assert.ok(Math.abs(game.view(1).point[0] - right[0]) < 0.08);
  await pads(game, {}, {});
  const bearing = game.view(1).yaw;
  await pads(game, { held: [0] }, { rx: 0.9 });
  await game.until(
    ([a, b]) => a.altitude > 0.2 && Math.abs(b.yaw - bearing) > 0.21,
    "jump and second camera",
  );
  await pads(game, {}, {});
  await pads(game, { right: 0.92 }, {});
  await game.until(([a, b]) => a.cast > 0 && b.cast === 0, "RT only on first");
  await pads(game, {}, {});
  await pads(game, { x: -1 }, {});
  await pads(game, null, {});
  assert.deepEqual(
    game.views.map((view) => view.device),
    [-1, 1],
  );
  await game.page.waitForTimeout(510);
  await game.next();
  const stopped = game.view().point;
  await pads(game, null, { x: 1 });
  await pads(game, null, {});
  assert.ok(
    Math.hypot(
      game.view().point[0] - stopped[0],
      game.view().point[1] - stopped[1],
    ) < 0.08,
  );
  await pads(game, {}, {});
  await pads(game, pressed(8), pressed(9));
  await game.until(
    ([a, b]) => a.page === "map" && b.page === "pause",
    "separate menus",
  );
  await pads(game, {}, {});
  await game.save("map_pause");
  const opened = game.view(1).focus;
  await pads(game, {}, { y: 0.94 });
  assert.notEqual(game.view(1).focus, opened);
  await pads(game, {}, {});
  await pads(game, pressed(1), pressed(1));
  await pads(game, {}, {});
  await game.until((v) => v.every((view) => view.playing), "leave menus");
  await pads(game, null, null);
  await pads(game, {}, null);
  assert.deepEqual(
    game.views.map((view) => view.device),
    [-1, 0],
  );
  const home = game.views.map((v) => v.point);
  await game.page.keyboard.down("KeyW");
  await pads(game, { y: 1 }, null);
  await game.until(
    ([a, b]) =>
      a.point[1] < home[0][1] - 0.65 && b.point[1] > home[1][1] + 0.65,
    "WASD plus one gamepad",
  );
  await game.page.keyboard.up("KeyW");
  await pads(game, {}, null);
  await pads(game, {}, {});
  assert.deepEqual(
    game.views.map((view) => view.device),
    [1, 0],
  );
  await game.save("reassigned");
  console.log("HOTPLUG_OK");
}
await exercisePage("pads", check, {
  prepare: devices,
  viewport: { width: 1500, height: 850 },
  args: ["--duo"],
  touch: false,
});
