import { strict as assert } from "node:assert";
import { accelerateWalks, openGame } from "./browser";

const { browser, page, errors, travel } = await openGame(1280, 720);
const target = page.locator("#target");
async function hover(x: number, y: number) {
  await page.mouse.move(x, y);
  await target.waitFor({ timeout: 1800 });
  const box = await target.boundingBox();
  assert.ok(box);
  assert.ok(Math.abs(x - box.x - box.width / 2) < box.width * 0.52);
  assert.ok(Math.abs(y - box.y - box.height / 2) < box.height * 0.52);
}
try {
  await hover(658, 381);
  await page.waitForTimeout(330);
  await page.screenshot({ path: "test-results/target-star.png" });
  await page.mouse.click(658, 381);
  await target.waitFor({ state: "hidden" });
  await page.locator("#score").filter({ hasText: "1" }).waitFor();
  await page.evaluate(accelerateWalks);
  await travel("bells");
  await page.waitForTimeout(450);
  await page.screenshot({ path: "test-results/target-before.png" });
  await hover(641, 321);
  await page.waitForTimeout(180);
  await page.screenshot({ path: "test-results/target-bell.png" });
  await page.mouse.down();
  await page.mouse.move(840, 378, { steps: 10 });
  await target.waitFor({ state: "hidden" });
  await page.mouse.up();
  await page.keyboard.press("p");
  await page.locator("#studio").waitFor();
  assert.equal(await target.isVisible(), false);
  assert.deepEqual(errors, []);
  console.log(
    "Наведение, точный щелчок, отпускание и вращение камеры проверены",
  );
} finally {
  await browser.close();
}
