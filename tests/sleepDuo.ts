import { strict as assert } from "node:assert";
import { openGame, testEngine } from "./browser";
import type { Save } from "../src/rules";

const { page, browser, errors } = await openGame(
  1500,
  850,
  false,
  testEngine,
  true,
);
const { keyboard, clock } = page;
const left = page.frameLocator('iframe[name="winter-first"]');
const right = page.frameLocator('iframe[name="winter-second"]');
const screens = [left, right];

async function advance(frames: number) {
  for (let i = 0; i < frames; i++) {
    await clock.fastForward(80);
  }
}

async function walk(keys: string[], frames: number) {
  for (const key of keys) {
    await keyboard.down(key);
  }
  try {
    await advance(frames);
  } finally {
    for (const key of keys) {
      await keyboard.up(key);
    }
  }
  await advance(5);
}

async function both(first: string, second: string) {
  await keyboard.press(first);
  await keyboard.press(second);
}

async function joinWing() {
  const time = new Date(2026, 8, 1, 16);
  await clock.install({ time });
  await page.locator("#joinGame").press("Enter");
  for (const view of screens) {
    await view
      .locator("#loading")
      .waitFor({ state: "detached", timeout: 26000 });
    if (await view.locator("#saveHero").isVisible()) {
      await view.locator("#saveHero").click();
    }
    await view.locator("#skipSorting").waitFor({ timeout: 26000 });
  }
  await clock.pauseAt(new Date(time.getTime() + 28000));
  await both("Escape", "KeyH");
  await advance(45);
  await both("Digit1", "Enter");
  await advance(5);
  await both("Escape", "KeyH");
  await advance(14);
  assert.equal(await left.locator("#name").textContent(), "Мира");
  assert.equal(await right.locator("#name").textContent(), "Лина");
}

async function chooseBeds() {
  // The ceremony already marked the secret book on each player's compass.
  await walk(["KeyG", "KeyL"], 116);
  for (const view of screens) {
    assert.match(
      await view.locator("#context").innerText(),
      /Книга · Златокрыл/,
    );
  }
  await both("KeyF", "Enter");
  await advance(20);
  await walk(["KeyW", "ArrowUp"], 20);
  for (const view of screens) {
    assert.match(
      (await view.locator("#place").textContent()) ?? "",
      /Гостиная/,
    );
  }
  await walk(["KeyW", "ArrowUp"], 34);
  for (const view of screens) {
    assert.equal(await view.locator("#place").textContent(), "Спальня девочек");
  }
  // Choose different beds to detect any accidental sharing of the saves.
  await walk(["ArrowRight"], 9);
  await walk(["KeyW", "ArrowUp"], 5);
  assert.match(
    await left.locator("#context").innerText(),
    /Выбрать кровать №2/,
  );
  assert.match(
    await right.locator("#context").innerText(),
    /Выбрать кровать №3/,
  );
  await both("KeyF", "Enter");
  await advance(32);
  assert.match(await left.locator("#context").innerText(), /F\s+Спать/);
  assert.match(await right.locator("#context").innerText(), /Enter\s+Спать/);
}

async function checkLight(light: "day" | "night", reminder: boolean) {
  for (const view of screens) {
    assert.equal(
      await view.locator("#calendar").getAttribute("data-light"),
      light,
    );
    const notice = view.locator("#bedtimeNotice");
    assert.equal(await notice.isVisible(), reminder);
    if (reminder) {
      assert.match(await notice.innerText(), /Пора спать/i);
    }
  }
}

async function checkDay(day: number) {
  const saves = await page.evaluate(() =>
    ["winter-spells.v1", "winter-spells.second.v1"].map((key) => {
      const record = localStorage.getItem(key);
      if (!record) {
        throw new Error("Сохранение не найдено " + key);
      }
      return JSON.parse(record) as Save;
    }),
  );
  for (const [i, view] of screens.entries()) {
    const save = saves[i];
    assert.equal(save.house, "wing");
    assert.equal(save.hero, 0);
    assert.equal(save.beds?.[0], i + 1);
    assert.equal(save.day, day);
    assert.equal(
      await view.locator("#date").textContent(),
      day + 1 + " сентября",
    );
    assert.ok(await view.locator("#dream").isHidden());
    assert.ok(await view.locator("#hud").isVisible());
  }
}

async function capture(id: string) {
  const state = await Promise.all(
    screens.map((view) =>
      view
        .locator(
          "#date,#context,#message:not([hidden]),#dream:not([hidden]) .dream-caption",
        )
        .allTextContents(),
    ),
  );
  console.log(id, ...state.map((values) => values.join(" / ")));
  await page.screenshot({
    path: "test-results/rooms/duo-" + id + ".jpg",
    quality: 92,
  });
}

try {
  await joinWing();
  await chooseBeds();
  await checkDay(0);

  // Two active views must not consume ten minutes in five.
  await clock.fastForward(310_000);
  await advance(2);
  await checkLight("day", false);
  await clock.fastForward(305_000);
  await advance(2);
  await checkLight("night", true);

  await keyboard.press("KeyF");
  await advance(5);
  const warning = left.locator("#message");
  assert.ok(await warning.isVisible());
  assert.match(await warning.innerText(), /Нельзя уснуть без второго игрока/);
  await checkLight("night", true);
  await capture("waiting");
  await clock.fastForward(3_600_000);
  await advance(2);
  await checkLight("night", false);
  await checkDay(0);

  // The second confirmation starts one shared night, even after a long wait.
  await keyboard.press("Enter");
  await advance(12);
  for (const view of screens) {
    assert.ok(await view.locator("#dream").isVisible());
    assert.ok(await view.locator("#hud").isHidden());
  }
  await capture("asleep");
  await advance(16);
  for (const view of screens) {
    assert.equal(
      await view.locator(".dream-caption span").innerText(),
      "2 сентября",
    );
  }
  await capture("sunrise");
  await advance(22);
  await checkDay(1);
  await checkLight("day", false);
  await capture("morning");

  // Each calendar is independent even after both players slept together.
  // Navigate the right-hand calendar without borrowing the mouse.
  await keyboard.press("KeyI");
  await keyboard.press("ArrowRight");
  await keyboard.press("Enter");
  await keyboard.press("ArrowRight");
  await keyboard.press("ArrowRight");
  await keyboard.press("Enter");
  await advance(5);
  assert.match(await right.locator(".time-travel").innerText(), /4 декабря/);
  await capture("calendar");
  await keyboard.press("Enter");
  await advance(12);
  assert.equal(await right.locator("#date").textContent(), "4 декабря");
  assert.equal(await left.locator("#date").textContent(), "2 сентября");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
