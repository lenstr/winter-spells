import { strict as assert } from "node:assert";
import { bundleGame } from "../scripts/bundle";
import { launchBrowser } from "./browser";

const browser = await launchBrowser("chromium");
try {
  const page = await browser.newPage({ offline: true });
  await page.addScriptTag({
    content: await bundleGame("tests/swimmingScene.ts"),
  });
  const { maxStep, reach } = await page.evaluate(() => window.swimming);
  console.log("Плавание после десяти минут игры", { maxStep, reach });
  assert.ok(reach > 0.12, "Кисть должна двигаться во время гребка");
  assert.ok(
    maxStep < 0.1,
    "Кисть перескочила на 10 см за один кадр при 60 кадрах/с",
  );
} finally {
  await browser.close();
}
