import { strict as assert } from "node:assert";
import { firstDecember } from "../src/friendship/story";
import { loadSave } from "../src/rules";
import { openGame } from "./browser";

const { page, browser, errors } = await openGame(1440, 810);
const { clock, keyboard: keys } = page;

async function advance(count: number) {
  for (let i = 0; i < count; i++) {
    await clock.fastForward(80);
  }
}

try {
  const time = new Date(2026, 11, 1, 8);
  await clock.install({ time });
  await clock.pauseAt(new Date(time.getTime() + 5000));
  await page.evaluate(
    (save) => {
      localStorage.setItem("winter-spells.v1", JSON.stringify(save));
      localStorage.setItem(
        "winter-spells.second.v1",
        JSON.stringify({ ...save, house: "star" }),
      );
      location.hash = "duo";
    },
    { ...loadSave(null), day: firstDecember, house: "wing" },
  );
  await page.reload();
  const views = ["winter-first", "winter-second"].map((id) =>
    page.frameLocator("iframe[name=" + id + "]"),
  );
  for (const view of views) {
    await view
      .locator("#loading.ready")
      .waitFor({ state: "attached", timeout: 26000 });
  }
  await advance(16);
  await keys.press("KeyM");
  await keys.press("KeyO");
  await advance(3);
  for (const view of views) {
    await view
      .locator("[data-action=lake]")
      .evaluate((button: HTMLElement) => button.click());
  }
  await advance(3);
  await keys.down("KeyG");
  await keys.down("KeyL");
  for (let i = 0; i < 32; i++) {
    await advance(6);
    if (
      (await views[0].locator("#routeCompass").isHidden()) &&
      (await views[1].locator("#routeCompass").isHidden())
    ) {
      break;
    }
  }
  await keys.up("KeyG");
  await keys.up("KeyL");
  await advance(7);
  for (const view of views) {
    assert.match(await view.locator("#context").innerText(), /Эмма/);
  }
  await keys.press("KeyF");
  await keys.press("Enter");
  await advance(8);
  for (const view of views) {
    assert.match(await view.locator("#friend-story").innerText(), /браслет/);
  }
  await keys.press("KeyD");
  await keys.press("KeyF");
  await keys.press("Enter");
  await advance(7);
  const records = await page.evaluate(() =>
    ["winter-spells.v1", "winter-spells.second.v1"].map((id) =>
      localStorage.getItem(id),
    ),
  );
  const saves = records.map((raw) => loadSave(raw).friendship);
  console.log("Прогресс при отказе слева и согласии справа", saves);
  assert.deepEqual(saves, [undefined, "sonya"]);
  assert.ok(await views[0].locator(".errand").isVisible());
  assert.ok(await views[1].locator("#routeCompass").isVisible());
  assert.deepEqual(errors, []);
} finally {
  await page.screenshot({ path: "test-results/friendship/duo.jpg" });
  await browser.close();
}
