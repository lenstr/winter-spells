import { strict as assert } from "node:assert";
import { openGame, testEngine } from "./browser";

const { page, browser, errors } = await openGame(1280, 720, true, testEngine);
const { clock, keyboard } = page;
const calendar = page.locator("#calendar");
const notice = page.locator("#bedtimeNotice");
const key = (name: string) => keyboard.press(name);

async function frames(count: number) {
  for (let i = 0; i < count; i++) {
    await clock.fastForward(80);
  }
}

async function photograph(name: string) {
  await page.screenshot({
    path: `test-results/night/${name}.jpg`,
    quality: 92,
    animations: "disabled",
  });
}

async function resize(width: number, height: number) {
  await page.setViewportSize({ width, height });
  await page.waitForFunction(
    (width) => document.querySelector("canvas")!.width === width,
    width,
    { polling: 20 },
  );
  await frames(5);
}

async function reload() {
  await page.reload();
  await page.locator("#loading.ready").waitFor({ state: "attached" });
  await clock.fastForward(850);
  await frames(4);
}

async function clickAction(action: string) {
  await page
    .locator(`[data-action="${action}"]`)
    .evaluate((button: HTMLElement) => button.click());
}

async function reachLake() {
  await key("KeyM");
  await clickAction("lake");
  await frames(3);
  const compass = page.locator("#routeCompass");
  await keyboard.down("KeyG");
  try {
    for (let i = 0; i < 20 && (await compass.isVisible()); i++) {
      await frames(10);
    }
  } finally {
    await keyboard.up("KeyG");
  }
  await frames(16);
  assert.equal(await page.locator("#place").textContent(), "Лунное озеро");
  assert.equal(await calendar.getAttribute("data-light"), "night");
  await photograph("lake");
}

try {
  const start = new Date(2026, 8, 1, 16);
  await clock.install({ time: start });
  await clock.pauseAt(new Date(start.getTime() + 2000));
  await reload();
  await key("Escape");
  await frames(2);
  await clock.fastForward(700_000);
  await key("Escape");
  await frames(6);
  assert.equal(await calendar.getAttribute("data-light"), "day");
  await photograph("day");
  await clock.fastForward(564_000);
  await frames(18);
  await photograph("dusk");
  assert.ok(await notice.isHidden());

  await clock.fastForward(40_000);
  assert.equal(await calendar.getAttribute("data-light"), "night");
  assert.equal((await notice.textContent())?.trim(), "Пора спать");
  assert.ok(await notice.isVisible());
  await frames(25);
  await photograph("night");
  await resize(390, 844);
  await photograph("phone");
  await resize(844, 390);
  await photograph("landscape");
  await clock.fastForward(4100);
  assert.ok(await notice.isVisible(), "табличка исчезла раньше семи секунд");
  await clock.fastForward(200);
  assert.ok(await notice.isHidden(), "табличка осталась после семи секунд");
  await resize(1280, 720);
  await clock.fastForward(3_600_000);
  assert.equal(await calendar.getAttribute("data-light"), "night");
  assert.equal(await page.locator("#date").textContent(), "1 сентября");
  await reachLake();
  await reload();
  assert.equal(await calendar.getAttribute("data-light"), "night");
  assert.ok(await notice.isHidden());

  // Time travel changes the season. Only sleeping starts the next morning.
  await key("KeyK");
  for (const action of ["month-3", "day-3", "time-travel"]) {
    await clickAction(action);
  }
  await frames(26);
  assert.equal(await page.locator("#date").textContent(), "4 декабря");
  assert.equal(await calendar.getAttribute("data-light"), "night");
  await photograph("winter");
  await key("Escape");
  await clickAction("restart");
  await clickAction("confirm-restart");
  await frames(2);
  assert.equal(await calendar.getAttribute("data-light"), "day");
  assert.ok(await notice.isHidden());
  assert.deepEqual(errors, []);
  console.log("Закат, семь секунд напоминания, ночь, зимнее небо и новое утро");
} finally {
  await browser.close();
}
