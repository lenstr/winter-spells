import { strict as assert } from "node:assert";
import { loadSave } from "../src/rules";
import { openGame, accelerateWalks } from "./browser";

const width = Number(process.env.WIDTH ?? 1280);
const height = Number(process.env.HEIGHT ?? 720);
const { page, browser, errors, travel, followRoute } = await openGame(
  width,
  height,
  width < 768,
);
const { keyboard } = page;
const panel = page.locator("#paper");
const context = page.locator("#context");
const marker = page.locator(".sign.errand:visible");

async function choice(action: string) {
  const button = panel.locator('[data-action="' + action + '"]').last();
  await button.waitFor();
  assert.ok(await button.isEnabled(), action);
  await button.evaluate((element: HTMLElement) => element.click());
}

async function capture(name: string) {
  await page.screenshot({
    path: `test-results/friendship/${width}-${name}.jpg`,
    quality: 90,
    animations: "disabled",
  });
}

async function stage() {
  const raw = await page.evaluate(() =>
    localStorage.getItem("winter-spells.v1"),
  );
  return loadSave(raw).friendship;
}

async function follow(expected: string) {
  assert.equal(await stage(), expected);
  await page.locator("#routeCompass").waitFor();
  await followRoute();
  await page.waitForTimeout(300);
}

async function interact(label: string) {
  await context.filter({ hasText: label }).waitFor();
  await keyboard.press("KeyF");
  await panel.waitFor();
  await page.waitForTimeout(350);
}

async function findEmma() {
  await page.evaluate(accelerateWalks);
  await keyboard.press("KeyK");
  await choice("month-3");
  await choice("day-0");
  await choice("time-travel");
  await travel("lake");
  assert.equal(await marker.innerText(), "!");
  await capture("lake");
  await interact("Эмма");
  await capture("emma");
  const request = await panel.locator("#friend-story").innerText();
  assert.match(request, /браслет дружбы/);
  await choice("close");
  assert.equal(await stage(), undefined);
  await marker.waitFor();
  await interact("Эмма");
  assert.equal(await panel.locator("#friend-story").innerText(), request);
  await choice("friend-accept");
  await page.locator("#routeCompass").waitFor();
  await page.reload();
  await page.locator("#loading").waitFor({ state: "detached" });
  await page.evaluate(accelerateWalks);
  await keyboard.press("KeyJ");
  await panel.locator(".friendship").waitFor();
  assert.match(await panel.innerText(), /Колокольня/);
  await capture("journal");
  await choice("friend-guide");
  await follow("sonya");
}

async function feedKitten() {
  await interact("Соня");
  await capture("sonya");
  await choice("close");
  await interact("Соня");
  await choice("friend-ask");
  assert.match(await panel.innerText(), /котёнок/);
  await choice("friend-bakery");
  await follow("bakery");
  await interact("Собрать булочки");
  await capture("bakery");
  const basket = panel.locator("[data-action=friend-rolls]");
  for (const number of [2, 0, 1]) {
    assert.ok(await basket.isDisabled());
    await choice("friend-roll-" + number);
  }
  await choice("friend-rolls");
  await follow("rolls");
  await interact("Соня");
  await choice("friend-share");
  assert.match(await panel.innerText(), /Рыжик/);
  await capture("amulet");
  await choice("friend-amulet");
  await follow("amulet");
}

async function swim() {
  await interact("Эмма");
  await choice("close");
  assert.equal(await stage(), "amulet");
  await interact("Эмма");
  await choice("friend-dive");
  assert.equal(await stage(), "dive");
  await page.waitForTimeout(400);
  await capture("jetty");
  await keyboard.down("KeyW");
  try {
    await context.filter({ hasText: "Нырнуть" }).waitFor({ timeout: 4000 });
  } finally {
    await keyboard.up("KeyW");
  }
  await capture("water");
  await keyboard.press("KeyF");
  await context.filter({ hasText: "Всплыть" }).waitFor();
  await page.waitForTimeout(550);
  assert.ok(await page.locator("#actions").isHidden());
  await capture("dive");
  await keyboard.press("KeyX");
  assert.ok(await page.locator("#broom").isHidden());
  await keyboard.press("KeyF");
  await context.filter({ hasText: "Нырнуть" }).waitFor();
  await page.waitForTimeout(360);
  assert.ok(await page.locator("#actions").isVisible());
  await capture("surface");
}

try {
  await findEmma();
  await feedKitten();
  await swim();
  assert.deepEqual(errors, []);
  console.log(
    "Браслет дружбы · пройдены оба отказа, дневник, пекарня, амулет и погружение",
  );
} catch (error) {
  await capture("failure");
  console.log(
    await stage(),
    await page.locator("#hud").innerText(),
    await panel.textContent().then((text) => text?.slice(0, 200)),
  );
  throw error;
} finally {
  await browser.close();
}
