import { strict as assert } from "node:assert";
import { exercisePage, type GamePage, type Point } from "./game_page";

async function start(game: GamePage, finger: boolean) {
  await game.until(
    (v) => v.length === 2 && v.every((item) => item.page === "creator"),
    "both wardrobes",
  );
  for (const id of [0, 1]) {
    if (finger) {
      await game.touch("submit", id);
    } else {
      await game.click("submit", id);
    }
    await game.at("assembly", id);
  }
  await game.until(
    (v) => v.every((item) => item.partner_visible),
    "both in the queue",
  );
  await game.save("queue");
  const { keyboard } = game.page;
  if (finger) {
    await game.touch("skip");
    await game.touch("skip", 1);
  } else {
    await keyboard.press("Escape");
    await keyboard.press("KeyH");
  }
  await game.until(
    (v) => v.every((item) => item.step === "choice"),
    "two choices",
  );
  if (finger) {
    await game.touch("house/0");
    await game.touch("house/1", 1);
  } else {
    await keyboard.press("Digit1");
    await keyboard.press("ArrowRight");
    await keyboard.press("Enter");
  }
  await game.until(
    ([a, b]) => a.house === "wing" && b.house === "grove",
    "separate crests",
  );
  if (finger) {
    await game.touch("skip");
    await game.touch("skip", 1);
  } else {
    await keyboard.press("Escape");
    await keyboard.press("KeyH");
  }
  await game.until(
    (v) => v.every((item) => item.playing && item.route === "residence"),
    "enter courtyard",
  );
  await game.save("welcome");
  for (const side of [0, 1]) {
    if (finger) {
      await game.touch("cancel_route", side);
    } else {
      await game.click("cancel_route", side);
    }
    await game.until((v) => !v[side].route, "cancel route " + side);
  }
  await game.until(
    ([a, b]) => a.partner === "Лина" && b.partner === "Мира",
    "overhead names",
  );
  await game.save("both");
}

async function keys(game: GamePage) {
  await start(game, false);
  const { page } = game;
  const { keyboard } = page;
  await keyboard.press("KeyU");
  await game.until(
    ([a, b]) => a.partner === "Марк" && b.hero === "Марк",
    "other name changes",
  );
  const first = game.view().point;
  for (const [direction, axis, sign] of [
    ["ArrowRight", 0, 1],
    ["ArrowLeft", 0, -1],
    ["ArrowUp", 1, -1],
    ["ArrowDown", 1, 1],
  ] as const) {
    const before = game.view(1).point;
    await keyboard.down(direction);
    await game.until(
      ([, b]) => sign * (b.point[axis] - before[axis]) > 0.63,
      "follow " + direction,
    );
    await keyboard.up(direction);
    await page.waitForTimeout(330);
    await game.next();
    assert.deepEqual(game.view().point, first);
    assert.ok(
      Math.abs(game.view(1).point[1 - axis] - before[1 - axis]) < 0.043,
      "isolated axis",
    );
  }
  const pos = game.view(1).point;
  await keyboard.down("KeyW");
  await keyboard.down("ArrowDown");
  await game.until(
    ([a, b]) => a.point[1] < first[1] - 0.7 && b.point[1] > pos[1] + 0.7,
    "opposite movement",
  );
  await keyboard.up("ArrowDown");
  await keyboard.up("KeyW");
  await keyboard.press("KeyN");
  await game.until(([a, b]) => !a.air && b.air, "second takes off");
  await page.waitForTimeout(1170);
  await game.save("one_rider");
  await keyboard.press("KeyB");
  await game.until(([a, b]) => a.air && b.air, "two griffins");
  await page.waitForTimeout(1480);
  await game.save("two_riders");
  await keyboard.press("Escape");
  await game.at("pause");
  await game.click("duo");
  await game.until((v) => v.length === 1 && v[0].playing, "solo");
  assert.equal(game.view().house, "wing");
  await keyboard.press("Escape");
  await game.at("pause");
  await game.click("duo");
  await game.until(
    (v) => v.length === 2 && v[0].partner === "Марк" && v[1].playing,
    "duo restored",
  );
  assert.equal(game.view(1).house, "grove");
  const stays = game.view().point;
  await keyboard.press("KeyZ");
  await game.at("schedule", 1);
  await keyboard.press("ArrowDown");
  await keyboard.press("ArrowDown");
  await game.until(
    ([, b]) => b.focus === "school/2",
    "second selects astronomy",
  );
  await keyboard.press("Enter");
  await game.until(([, b]) => b.route === "school/2", "second follows compass");
  await keyboard.down("KeyL");
  try {
    await game.until(
      ([, b]) => !b.route && !!b.buttons.use,
      "reach astronomy",
      47000,
    );
  } finally {
    await keyboard.up("KeyL");
  }
  await keyboard.press("Enter");
  await game.at("lesson", 1);
  assert.deepEqual(game.view().point, stays);
  assert.equal(game.view().place, "Двор замка");
  await game.save("school");
  for (const answer of [1, 3, 0, 4, 2]) {
    await game.until(
      ([, b]) => b.focus === "answer/0",
      "new exercise starts at A",
      2400,
    );
    for (let i = 0; i < answer; i++) {
      await keyboard.press("ArrowRight");
    }
    await game.until(
      ([, b]) => b.focus === "answer/" + answer,
      "select ray " + answer,
      3500,
    );
    await keyboard.press("Enter");
    await game.next();
  }
  await game.until(
    ([, b]) => b.lessons.length === 1,
    "second finished astronomy",
  );
  await game.save("solved");
  await keyboard.press("KeyH");
  await game.at("play", 1);
  await page.waitForTimeout(890);
  await page.reload();
  await game.next();
  await page.locator("#loading").waitFor({ state: "hidden" });
  await game.next();
  await game.until(
    (v) => v.length === 2 && v.every((item) => item.playing),
    "two saved sessions",
  );
  assert.deepEqual(
    game.views.map((item) => item.lessons),
    [[], [2]],
  );
  assert.deepEqual(
    game.views.map((item) => item.hero),
    ["Мира", "Марк"],
  );
  await game.save("reloaded");
  console.log(
    "PAIR_KEYS",
    game.views.map((v) => [v.hero, v.house, v.lessons]),
  );
}

async function hands(game: GamePage) {
  await start(game, true);
  const { page } = game;
  const input = await page.context().newCDPSession(page);
  async function send(
    phase: "touchStart" | "touchMove" | "touchEnd" | "touchCancel",
    ...points: Point[]
  ) {
    await input.send("Input.dispatchTouchEvent", {
      type: phase,
      touchPoints: points.map(([x, y], id) => ({ x, y, id })),
    });
  }
  async function resize(width: number, height: number) {
    await page.setViewportSize({ width, height });
    const portrait = width < height * 0.86;
    const target = portrait
      ? [width, Math.floor(height / 2) - 1]
      : [Math.floor(width / 2) - 1, height];
    await game.until(
      (v) =>
        v.every(
          (item) => item.size[0] === target[0] && item.size[1] === target[1],
        ),
      "split orientation " + width,
    );
    await game.next();
    for (const item of game.views) {
      for (const id of [
        "jump",
        "broom",
        "griffin",
        "cast",
        "pause",
        "map",
        "schedule",
        "inventory",
      ]) {
        const [x, y] = item.buttons[id];
        assert.ok(x >= 0 && x < width && y >= 0 && y < height, "visible " + id);
      }
    }
  }
  const [a, b] = game.views.map((view) => view.stick);
  const [l, r] = game.views.map((view) => view.point);
  const north: Point = [a[0], a[1] - 45];
  const east: Point = [b[0] + 45, b[1]];
  await send("touchStart", a, b);
  await send("touchMove", north, east);
  await game.until(
    ([left, right]) =>
      left.point[1] < l[1] - 0.51 && right.point[0] > r[0] + 0.51,
    "both virtual sticks",
  );
  assert.ok(Math.abs(game.view().point[0] - l[0]) < 0.03);
  assert.ok(Math.abs(game.view(1).point[1] - r[1]) < 0.03);
  await send(
    "touchStart",
    north,
    east,
    game.view().buttons.jump,
    game.view(1).buttons.cast,
  );
  await game.until(
    ([left, right]) => left.altitude > 0.1 && right.cast > 0,
    "two sticks, jump and magic",
  );
  assert.equal(game.view().cast, 0);
  assert.equal(game.view(1).altitude, 0);
  await game.save("four_fingers");
  await send("touchCancel");
  await page.waitForTimeout(1040);
  await game.next();
  const after = game.views.map((item) => item.point);
  await page.waitForTimeout(480);
  await game.next();
  for (let i = 0; i < 2; i++) {
    const [x, z] = game.view(i).point;
    assert.ok(
      Math.hypot(x - after[i][0], z - after[i][1]) < 0.09,
      "touch cancellation " + i,
    );
  }
  await resize(568, 320);
  await game.save("horizontal");
  // Move across the divider. The second player must not receive the
  // first player's stick when the finger enters the second viewport.
  const second = game.view(1).point;
  const initialX = game.view().point[0];
  const [sx, sy] = game.view().stick;
  await send("touchStart", [sx, sy]);
  await send("touchMove", [350, sy]);
  await game.until(
    ([first]) => first.point[0] > initialX + 0.54,
    "cross divider",
  );
  await send("touchEnd");
  assert.deepEqual(game.view(1).point, second);
  await game.touch("inventory");
  await game.at("inventory");
  await game.touch("pin");
  await game.until(([item]) => item.tray[0] >= 0, "left bag pinned");
  await game.touch("back");
  await game.at("play");
  assert.equal(game.view(1).tray[0], -1);
  await game.touch("griffin", 1);
  await game.until(
    ([first, other]) => !first.air && other.air && !!other.buttons.use,
    "right griffin",
  );
  await page.waitForTimeout(1320);
  await game.touch("use", 1);
  await game.until(([, other]) => other.race > 0.12, "right race");
  await game.save("horizontal_race");
  await game.touch("griffin", 1);
  await game.until(([, other]) => !other.air, "touch landing");
  await resize(390, 844);
  for (const slot of [0, 1]) {
    await game.touch("schedule", slot);
    await game.at("schedule", slot);
    await game.touch("school/" + slot, slot);
    await game.until(
      (v) => v[slot].route === "school/" + slot && !!v[slot].buttons.guide,
      "school route " + slot,
    );
  }
  const [first, other] = game.views.map((item) => item.buttons.guide);
  await send("touchStart", first, other);
  try {
    await game.until(
      (v) => v.every((item) => !item.route && !!item.buttons.use),
      "both at school",
      49000,
    );
  } finally {
    await send("touchEnd");
  }
  await game.save("two_lessons");
  await game.touch("use", 1);
  await game.at("lesson", 1);
  assert.equal(game.view().page, "play");
  await game.touch("use");
  await game.at("lesson");
  await game.save("lessons");
  await resizeDuringLesson(game);
  for (const answer of [1, 2, 0]) {
    await game.touch("answer/" + answer);
    await game.next();
  }
  for (const answer of [0, 3, 0, 1, 1, 2]) {
    await game.touch("answer/" + answer, 1);
    await game.next();
  }
  await game.until(
    (v) => v.every((item) => item.lessons.length === 1),
    "two separate lesson records",
  );
  assert.deepEqual(
    game.views.map((item) => item.lessons),
    [[0], [1]],
  );
  await game.save("awards");
  console.log(
    "PAIR_TOUCH",
    game.views.map((v) => [v.hero, v.house, v.lessons]),
  );
}

async function resizeDuringLesson(game: GamePage) {
  await game.page.setViewportSize({ width: 320, height: 568 });
  await game.until(
    (v) => v.every((item) => item.size[1] === 283 && item.page === "lesson"),
    "lesson in compact views",
  );
  await game.next();
  await game.save("small_lessons");
}

const modes = process.argv.slice(2);
if (!modes.length || modes.includes("--keys")) {
  await exercisePage("pair-keys", keys, {
    touch: false,
    viewport: { width: 1366, height: 768 },
    args: ["--duo", "--test-folder", crypto.randomUUID().replaceAll("-", "")],
  });
}
if (!modes.length || modes.includes("--hands")) {
  await exercisePage("pair-hands", hands, {
    mobile: true,
    viewport: { width: 320, height: 568 },
    args: ["--duo"],
  });
}
