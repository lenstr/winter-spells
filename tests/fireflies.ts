import { strict as assert } from "node:assert";
import { openGame } from "./browser";
const { page, browser, errors } = await openGame(1366, 800);
const { clock, keyboard } = page;
async function advance(count: number) {
  for (let i = 0; i < count; i++) {
    await clock.fastForward(80);
  }
}
async function photograph(id: string) {
  await page.evaluate(() => {
    for (const animation of document.getAnimations()) {
      if (animation.effect?.getTiming().iterations !== Infinity) {
        animation.finish();
      }
    }
  });
  const values = await page
    .locator("#place,#objective,#context")
    .allTextContents();
  console.log(id, values.join(" / "));
  await page.screenshot({
    path: "test-results/fireflies/" + id + ".jpg",
    quality: 94,
  });
}
async function action(name: string) {
  await page
    .locator('#paper [data-action="' + name + '"]')
    .first()
    .evaluate((node) => (node as HTMLElement).click());
}
async function walk(key: string, frames: number) {
  await keyboard.down(key);
  await advance(frames);
  await keyboard.up(key);
  await advance(5);
}
try {
  const time = new Date(2026, 8, 1, 16);
  await clock.install({ time });
  await clock.pauseAt(new Date(time.getTime() + 5000));
  await page.reload();
  await page.locator("#loading.ready").waitFor({ state: "attached" });
  await advance(12);
  await keyboard.press("KeyM");
  await action("atlas-castle");
  await advance(4);
  await photograph("map");
  await action("fireflies");
  await advance(6);
  await keyboard.down("KeyG");
  await advance(135);
  await photograph("door");
  await advance(65);
  await keyboard.up("KeyG");
  await advance(8);
  await photograph("entrance");
  const hint = page.locator("#context");
  assert.match(await hint.innerText(), /Поймать светлячка/);
  await walk("KeyD", 4);
  await page
    .locator("#context")
    .evaluate((node) => (node as HTMLElement).click());
  await advance(11);
  await photograph("first");
  for (let i = 2; i <= 5; i++) {
    await keyboard.press(i % 2 ? "KeyF" : "KeyC");
    await advance(11);
    assert.match(
      await page.locator("#objective").innerText(),
      new RegExp(String(i)),
    );
  }
  await advance(16);
  await photograph("rainbow");
  assert.match(await hint.innerText(), /Ещё раз/);
  await keyboard.press("KeyF");
  await advance(8);
  assert.match(await page.locator("#objective").innerText(), /0 из 5/);
  await keyboard.press("KeyM");
  await action("atlas-castle");
  await action("class-3");
  await walk("KeyG", 92);
  assert.equal(await page.locator("#place").textContent(), "Башня ветров");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
