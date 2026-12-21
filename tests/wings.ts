import { strict as assert } from "node:assert";
import { bundleGame } from "../scripts/bundle";
import { accelerateWalks, openGame } from "./browser";
import { wingStops } from "../src/castle/wingPlan";

const { browser, page, errors, followRoute } = await openGame(1280, 800);

async function choose(action: string) {
  await page
    .locator('#paper [data-action="' + action + '"]')
    .first()
    .evaluate((el: HTMLElement) => el.click());
}

async function playTowerInstruments() {
  const { keyboard } = page;
  const instrument = page.locator("#recital[open]");
  await instrument.waitFor();
  assert.equal(await instrument.getAttribute("data-instrument"), "organ");
  await keyboard.down("Digit1");
  await keyboard.down("Digit3");
  assert.equal(await instrument.locator("button.sounding").count(), 2);
  await page.screenshot({ path: "test-results/wings/organ.jpg" });
  await keyboard.up("Digit1");
  await keyboard.up("Digit3");
  await keyboard.press("Escape");
  await instrument.waitFor({ state: "detached" });

  await keyboard.down("KeyA");
  await keyboard.down("KeyS");
  try {
    await page
      .getByText("Сыграть на арфе", { exact: false })
      .first()
      .waitFor({ timeout: 4000 });
  } finally {
    await keyboard.up("KeyA");
    await keyboard.up("KeyS");
  }
  await keyboard.press("KeyF");
  await instrument.waitFor();
  assert.equal(await instrument.getAttribute("data-instrument"), "harp");
  await instrument.locator(".recital-listen").click();
  await instrument.locator(".harp-string.sounding").first().waitFor();
  await page.screenshot({ path: "test-results/wings/harp.jpg" });
  await instrument.locator(".recital-exit").click();
  await instrument.waitFor({ state: "detached" });
}

try {
  const probe = await browser.newPage();
  probe.on("pageerror", (error) => console.error(error.message));
  await probe.setContent("<body><canvas></canvas><div id=hud></div></body>");
  await probe.addScriptTag({
    content: await bundleGame("tests/wingGeometry.ts"),
  });
  const result = await probe.evaluate(
    () =>
      (
        window as unknown as {
          wingGeometry: { checks: number; blocked: string[] };
        }
      ).wingGeometry,
  );
  assert.ok(result.checks > 100);
  assert.deepEqual(result.blocked, []);
  console.log("Проверено линий прохода", result.checks);
  await probe.close();

  await page.evaluate(accelerateWalks);
  for (const id of [0, 6, 1, 2, 5, 4, 3, 7]) {
    const room = wingStops[id];
    await page.locator("#map").evaluate((el: HTMLElement) => el.click());
    if (id === 0) {
      await choose("atlas-castle");
      await choose("atlas-wings");
      await page.waitForTimeout(360);
      await page.screenshot({ path: "test-results/wings/map.jpg" });
    }
    await choose("wing-" + id);
    await followRoute();
    await page.waitForTimeout(230);
    await page.screenshot({ path: "test-results/wings/room-" + id + ".jpg" });
    assert.equal(await page.locator("#place").textContent(), room.title);
    console.log(room.title);
    if ("focus" in room) {
      await page.keyboard.down("KeyW");
      await page.waitForFunction(
        (label) =>
          !document.getElementById("context")?.hidden &&
          document.getElementById("context")?.innerText.includes(label),
        room.action,
        { timeout: 3500 },
      );
      await page.keyboard.up("KeyW");
      assert.ok(
        (await page.locator("#context").innerText()).includes(room.action),
      );
      await page.keyboard.press("KeyF");
      await page.waitForTimeout(180);
      if (id === 2) {
        await playTowerInstruments();
      }
    }
  }
  await page.locator("#map").evaluate((el: HTMLElement) => el.click());
  await choose("atlas-valley");
  await choose("yard");
  await followRoute();
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
