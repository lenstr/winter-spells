import { strict as assert } from "node:assert";
import { bundleGame } from "../scripts/bundle";
import { launchBrowser } from "./browser";

const browser = await launchBrowser("chromium");
try {
  const page = await browser.newPage({
    offline: true,
    viewport: { width: 390, height: 844 },
  });
  await page.setContent("<canvas></canvas>");
  await page.addScriptTag({
    content: await bundleGame("tests/railwayScene.ts"),
  });
  const result = await page.evaluate(() => window.railwayFlight);
  assert.equal(result.flights, 5);
  assert.equal(result.walks, 3);
  assert.ok(result.farthest > 75, "Мало места за виадуком");
  // The engine's chimney and snow on its roof reach 22 m.
  assert.ok(result.minAltitude > 23 && Number.isFinite(result.minAltitude));
  console.log("Полёт и пеший путь за виадук", result);
} finally {
  await browser.close();
}
