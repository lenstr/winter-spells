import { strict as assert } from "node:assert";
import { accelerateWalks, openGame } from "./browser";
const { page, travel, browser, errors } = await openGame(1280, 720, true);
const actors = [
  ["yard", "mentor"],
  ["hall", "librarian"],
  ["stars", "astronomer"],
  ["bells", "warden"],
  ["lake", "skater"],
  ["hut", "keeper"],
];
async function snapshot(id: string) {
  const scroll = await page
    .locator("#modal")
    .evaluate((node) => node.scrollHeight - node.clientHeight);
  assert.ok(scroll <= 2, id + " · реплика вышла за экран");
  await page.screenshot({ path: "test-results/talk-" + id + ".png" });
}
try {
  await page.evaluate(accelerateWalks);
  for (const [site, id] of actors) {
    await travel(site);
    const sign = page.locator('[data-destination="talk-' + id + '"]');
    if (await sign.isVisible()) {
      await sign.tap();
    } else if (site === "hut" || site === "lake") {
      await page.keyboard.press("KeyF");
    } else {
      // The speaker may be outside the current view at the end of a route.
      await sign.evaluate((node: HTMLButtonElement) => node.click());
    }
    await page.waitForSelector("#paper[data-view=dialogue] h2");
    assert.equal(
      await page.locator("#paper h2").innerText(),
      await sign.getAttribute("title"),
    );
    await page.waitForTimeout(760);
    await snapshot(id);
    console.log("Беседа", id);
    if (id === "mentor" || id === "keeper") {
      for (const [width, height] of [
        [393, 852],
        [844, 390],
        [320, 568],
        [1280, 720],
      ]) {
        await page.setViewportSize({ width, height });
        await page.waitForTimeout(281);
        await snapshot(id + width);
      }
    }
    if (id === "mentor") {
      await page.locator("#paper [data-action=journal]").tap();
      await page.waitForSelector("#paper[data-view=journal]");
    }
    await page.keyboard.press("Escape");
    await page.locator("#modal").waitFor({ state: "hidden" });
    await page.locator("#hud").waitFor();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
