import { strict as assert } from "node:assert";
import { launchBrowser, testEngine } from "./browser";
import { bundleGame } from "../scripts/bundle";

const browser = await launchBrowser(testEngine);
const page = await browser.newPage({ offline: true, hasTouch: true });
const errors: string[] = [];
page.on("pageerror", (error) => {
  errors.push(error.message);
  console.error(error.message.slice(0, 200));
});
page.setDefaultTimeout(9000);
const { keyboard } = page;
try {
  const game = await Bun.file(
    process.env.GAME_FILE ?? "dist/WinterSpells.html",
  ).text();
  const styles = game.slice(
    game.indexOf("<style>"),
    game.indexOf("</style>") + 8,
  );
  const script = await bundleGame("tests/recitalProbe.ts");
  const scene = `<!doctype html>${styles}<body><div hidden id="modal"></div><script>${script}</script></body>`;
  await page.setContent(scene);
  await page.locator("[data-recordings]").waitFor({ state: "attached" });
  const recordings = JSON.parse(
    (await page.locator("body").getAttribute("data-recordings"))!,
  );
  console.log("Звук арфы и органа", recordings);
  for (const [i, expected] of [261.63, 130.81].entries()) {
    const { hz, loudest, tail } = recordings[i];
    assert.ok(loudest > 0.02 && loudest < 0.5);
    assert.ok(Math.abs(hz - expected) < 12);
    assert.ok(tail < 0.001);
  }
  const dialog = page.locator("#recital");
  for (const instrument of ["harp", "organ"]) {
    await page.getByText(instrument, { exact: true }).click();
    for (const [width, height] of [
      [1280, 800],
      [390, 844],
      [320, 568],
      [844, 390],
      [568, 320],
      [521, 540],
    ]) {
      await page.setViewportSize({ width, height });
      await page.screenshot({
        path: `test-results/recital/${instrument}-${width}.jpg`,
      });
      const fits = await dialog.evaluate(
        (element) =>
          element.scrollHeight <= element.clientHeight &&
          element.scrollWidth <= element.clientWidth,
      );
      assert.ok(fits, `${instrument} ${width}×${height}`);
    }
    await page.setViewportSize({ width: 390, height: 844 });
    const note = (i: number) => dialog.locator(`[data-note="${i}"]`);
    await keyboard.down("Digit1");
    assert.ok((await note(0).getAttribute("class"))!.includes("sounding"));
    await keyboard.down("Digit5");
    assert.equal(await dialog.locator("button.sounding").count(), 2);
    await keyboard.up("Digit1");
    await keyboard.up("Digit5");
    await dialog.locator(".recital-listen").tap();
    await dialog.locator("button.sounding").first().waitFor();
    await note(6).tap();
    assert.equal(await dialog.getAttribute("data-phase"), "listen");
    await page.locator("[data-phase=answer]").waitFor();
    await note(7).tap();
    assert.match(await dialog.innerText(), /Попробуй/);
    const sequence = instrument === "harp" ? [0, 2, 4, 2] : [4, 2, 1, 0];
    for (const pitch of sequence) {
      await note(pitch).tap();
    }
    assert.equal(await dialog.getAttribute("data-phase"), "won");
    await keyboard.press("KeyR");
    await page.locator("[data-phase=listen]").waitFor();
    await dialog.locator(".recital-free").tap();
    assert.equal(await dialog.getAttribute("data-phase"), "free");
    await keyboard.press("Escape");
    assert.ok(await dialog.isHidden());
  }
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("about:blank#duo");
  await page.setContent(scene);
  const left = page.frameLocator('[name="winter-first"]');
  const right = page.frameLocator('[name="winter-second"]');
  await left.getByText("organ", { exact: true }).click();
  await keyboard.down("Digit1");
  await right.getByText("harp", { exact: true }).click();
  await keyboard.down("Numpad7");
  assert.ok(await left.locator('[data-note="0"].sounding').isVisible());
  assert.ok(await right.locator('[data-note="6"].sounding').isVisible());
  await keyboard.up("Digit1");
  await keyboard.up("Numpad7");
  await keyboard.press("Escape");
  assert.ok(await left.locator("#recital").isHidden());
  assert.ok(await right.locator("#recital").isVisible());
  await keyboard.press("KeyH");
  assert.ok(await right.locator("#recital").isHidden());
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
