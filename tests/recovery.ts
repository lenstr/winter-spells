import { strict as assert } from "node:assert";
import { accelerateWalks, openGame } from "./browser";

const { page, browser, errors, travel } = await openGame(1280, 720);
const { keyboard } = page;
async function visibility(hidden: boolean) {
  await page.evaluate((hidden) => {
    // Exercise the visibility event without creating a real background tab,
    // where Chromium can suspend Playwright along with the animation clock.
    Object.defineProperty(document, "hidden", {
      value: hidden,
      configurable: true,
    });
    document.dispatchEvent(new Event("visibilitychange"));
  }, hidden);
}

async function courtLight(name: string) {
  const shot = await page.screenshot({
    path: "test-results/recovery-" + name + ".png",
  });
  return await page.evaluate(async (data) => {
    const image = document.createElement("img");
    image.src = "data:image/png;base64," + data;
    await image.decode();
    const copy = document.createElement("canvas");
    copy.width = image.width;
    copy.height = image.height;
    const context = copy.getContext("2d")!;
    context.drawImage(image, 0, 0);
    // Compare the courtyard paving, away from moving figures and menus.
    const pixels = context.getImageData(498, 489, 48, 33).data;
    let light = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      light += 0.21 * pixels[i] + 0.72 * pixels[i + 1] + 0.07 * pixels[i + 2];
    }
    return (light * 4) / pixels.length;
  }, shot.toString("base64"));
}

async function restoreGPU() {
  const restored = await page.evaluate(async () => {
    const canvas = document.querySelector<HTMLCanvasElement>("#world")!;
    const gl = canvas.getContext("webgl2")!;
    const context = gl.getExtension("WEBGL_lose_context");
    if (!context) {
      return false;
    }
    const lose = new Promise((resolve) =>
      canvas.addEventListener("webglcontextlost", resolve, { once: true }),
    );
    const resume = new Promise((resolve) =>
      canvas.addEventListener("webglcontextrestored", resolve, { once: true }),
    );
    context.loseContext();
    await lose;
    await new Promise((resolve) => setTimeout(resolve, 300));
    context.restoreContext();
    await resume;
    return !gl.isContextLost();
  });
  assert.equal(restored, true);
}

try {
  const menu = page.locator("#paper[data-view=menu]");
  await keyboard.press("Tab");
  await keyboard.press("Escape");
  await page.setViewportSize({ width: 980, height: 633 });
  await page.waitForTimeout(360);
  await page.screenshot({ path: "test-results/recovery-menu.png" });
  await menu.locator("[data-action=graphics]").click();
  await page.waitForTimeout(230);
  await page.screenshot({ path: "test-results/recovery-economy.png" });
  await menu.locator("[data-action=graphics]").click();
  await keyboard.press("Escape");
  await page.waitForTimeout(450);
  const before = await courtLight("before");
  await restoreGPU();
  await page
    .locator("#message")
    .filter({ hasText: "Игра продолжена" })
    .waitFor();
  await page.waitForTimeout(800);
  const after = await courtLight("after");
  console.log("Яркость двора", before.toFixed(1), after.toFixed(1));
  assert.ok(
    Math.abs(before - after) < 14,
    "Потеря освещения при перезапуске WebGL",
  );
  assert.equal(await page.locator("#name").textContent(), "Лев");
  await page.evaluate(accelerateWalks);
  await travel("hall");
  await keyboard.press("KeyF");
  await page.locator("#meter").filter({ hasText: "книги" }).waitFor();
  await visibility(true);
  await visibility(false);
  await menu.waitFor();
  const clock = await page.locator("#meter").textContent();
  await page.waitForTimeout(800);
  assert.equal(await page.locator("#meter").textContent(), clock);
  await keyboard.press("Escape");
  await page.waitForFunction(
    (value) => document.getElementById("meter")!.textContent !== value,
    clock,
  );
  await keyboard.press("KeyC");
  await page.locator("#objective").filter({ hasText: "1 / 5" }).waitFor();
  await travel("stars");
  await keyboard.press("KeyF");
  await keyboard.down("KeyC");
  await page.locator("#magic.casting").waitFor();
  await keyboard.press("Space");
  await page.locator('#jump[aria-disabled="true"]').waitFor();
  assert.equal(await page.locator("#magic.casting").count(), 1);
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await keyboard.up("KeyC");
  assert.equal(await page.locator("#magic.casting").count(), 0);
  assert.doesNotMatch(
    (await page.locator("#message").textContent()) ?? "",
    /Попробуйте ещё раз/,
  );
  assert.deepEqual(errors, []);
  console.log(
    "Пауза, изменение размера, потеря фокуса и восстановление WebGL прошли проверку",
  );
} finally {
  await browser.close();
}
