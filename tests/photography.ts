import { strict as assert } from "node:assert";
import { openGame } from "./browser";

const { browser, page, errors } = await openGame(1280, 720, true);
const studio = page.locator("#studio");
const key = (name: string) => page.keyboard.press(name);
const act = (name: string) => studio.locator("[data-shot=" + name + "]").tap();

async function capture(id: string, w: number, h: number) {
  const download = page.waitForEvent("download");
  await act("capture");
  const file = await download;
  const path = "test-results/studio-" + id + ".png";
  await file.saveAs(path);
  const bytes = await Bun.file(path).bytes();
  const header = new DataView(bytes.buffer, bytes.byteOffset);
  assert.equal(header.getUint32(16), w);
  assert.equal(header.getUint32(20), h);
  assert.ok(bytes.length > w * h * 0.25, "Пустой снимок");
  console.log(file.suggestedFilename(), w + " × " + h, bytes.length);
}
try {
  await key("KeyP");
  await studio.waitFor();
  await capture("yard", 1280, 720);
  await act("grid");
  await act("focus");
  await page.mouse.move(160, 396);
  await page.mouse.down();
  await page.mouse.move(641, 424, { steps: 10 });
  await page.mouse.up();
  await page.mouse.wheel(0, -328);
  await page.waitForTimeout(300);
  await page.screenshot({ path: "test-results/studio-frame.png" });
  await act("ratio");
  await capture("cinema", 1280, 536);
  await act("ratio");
  await key("ArrowUp");
  await capture("square", 720, 720);
  await act("reset");
  await key("Escape");
  await page.locator("#hud").waitFor();
  await key("KeyB");
  await page.waitForTimeout(2750);
  await page.locator("#place").filter({ hasText: "Над долиной" }).waitFor();
  await key("Escape");
  await page.locator("#paper [data-action=photo]").tap();
  await studio.waitFor();
  await page.setViewportSize({ width: 390, height: 844 });
  await act("ratio");
  await key("ArrowRight");
  await page.waitForTimeout(260);
  await page.screenshot({ path: "test-results/studio-phone.png" });
  await capture("air", 390, 520);
  await act("exit");
  await page.locator("#hud").waitFor();
  await page.locator("#place").filter({ hasText: "Над долиной" }).waitFor();
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
