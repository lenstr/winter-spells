import { strict as assert } from "node:assert";
import { awards, loadSave, stars } from "../src/rules";
import { campaignProfile, openGame, accelerateWalks } from "./browser";

const { browser, page, errors, travel, followRoute } = await openGame(
  1280,
  720,
);
const keyboard = page.keyboard;
const ending = page.locator("#epilogue");
const journal = page.locator("#paper");
const capture = async (id: string) =>
  page.screenshot({ path: "test-results/ending-" + id + ".png" });
async function reload() {
  await page.reload();
  await page.waitForSelector("#loading", { state: "detached" });
  await page.evaluate(accelerateWalks);
}
async function resolveLastLetter() {
  const log = loadSave(null);
  log.caught = stars.map((_, i) => i);
  log.medals = awards.filter((id) => id !== "letter");
  log.letter = true;
  log.seals = ["stars", "hall", "bells"];
  log.aurora = true;
  log.beacons = [0, 1, 2];
  log.errands = true;
  await page.evaluate(
    (save) => localStorage.setItem("winter-spells.v1", JSON.stringify(save)),
    log,
  );
  await reload();
  await keyboard.press("Tab");
  await keyboard.press("Tab");
  assert.equal(await page.locator("#name").textContent(), "Мира");
  await travel("garden");
  await page
    .locator("#context")
    .filter({ hasText: "Разбудить цветок" })
    .waitFor();
  await keyboard.press("KeyC");
  await page.locator("#message").filter({ hasText: "Семь наград" }).waitFor();
  await keyboard.press("KeyJ");
}

async function verifyCampaign() {
  const raw = await page.evaluate(() =>
    localStorage.getItem("winter-spells.v1"),
  );
  const progress = loadSave(raw);
  assert.deepEqual(progress.medals, awards);
  assert.equal(progress.seals.length, 3);
  assert.equal(progress.caught.length, stars.length);
  assert.equal(progress.beacons.length, 3);
  assert.ok(
    progress.record > 0 && progress.raceBest > 0 && progress.lakeBest > 0,
  );
  assert.equal(progress.hero, 1);
  if (progress.economy) {
    await keyboard.press("Escape");
    await journal.locator("[data-action=graphics]").click();
    await keyboard.press("Escape");
  }
  await page.evaluate(accelerateWalks);
  await keyboard.press("KeyJ");
}

try {
  if (campaignProfile) {
    await verifyCampaign();
  } else {
    await resolveLastLetter();
  }
  await journal.locator(".summary").filter({ hasText: "7 / 7" }).waitFor();
  await journal.locator("[data-action=finale]").click();
  await followRoute();
  await ending.waitFor({ timeout: 26000 });
  for (const [i, delay] of [16, 25, 26].entries()) {
    await page.evaluate(async (count) => {
      for (let j = 0; j < count; j++) {
        await new Promise((resolve) => requestAnimationFrame(resolve));
      }
    }, delay);
    await capture("act" + i);
  }
  const curtain = page.locator("#epilogue.curtain");
  await curtain.waitFor();
  await page.screenshot({
    path: "test-results/ending-act3.png",
    animations: "disabled",
  });
  assert.equal(await curtain.locator("div i").count(), 2);
  await page.waitForSelector("#paper[data-view=finale]");
  await page.waitForTimeout(360);
  await capture("prize");
  await journal.locator("[data-action=iva]").click();
  await page.waitForTimeout(540);
  await capture("iva");
  assert.equal(await page.locator("#name").textContent(), "Ива");
  await reload();
  assert.equal(await page.locator("#name").textContent(), "Ива");
  await keyboard.press("Escape");
  await journal.locator("[data-action=finale]").click();
  await followRoute();
  await ending.waitFor();
  await page.locator("#skip").click();
  await keyboard.press("Escape");
  await keyboard.press("Tab");
  assert.equal(await page.locator("#name").textContent(), "Мира");
  await page.locator("#hud").waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "Семь наград, постановка, Ива, сохранение, повтор и пропуск проверены",
  );
} finally {
  await browser.close();
}
