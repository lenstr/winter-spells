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
  if (process.env.FOREST_SHOTS) {
    await page.setViewportSize({ width: 1152, height: 648 });
    await page.exposeFunction(
      "saveForest",
      async (name: string, src: string) => {
        await Bun.write(
          `test-results/forest/${name}.jpg`,
          Buffer.from(src.split(",")[1], "base64"),
        );
      },
    );
  }
  await page.addScriptTag({
    content: await bundleGame("tests/railwayScene.ts"),
  });
  const result = await page.evaluate(() => window.railwayFlight);
  assert.deepEqual(result.residents, [
    "Яр",
    "Вега",
    "Тихон",
    "Ворон",
    "Терна",
    "Гром",
  ]);
  assert.equal(result.forestSeasons, 4, "Лес должен быть виден во все сезоны");
  assert.equal(result.openClearings, 4 * 3, "Луг должен оставаться открытым");
  assert.equal(result.flights, 5);
  assert.equal(result.walks, 4);
  assert.ok(result.farthest > 230, "Мало места за виадуком");
  assert.ok(result.hillLanding > 0.5, "Не проверена посадка на склоне");
  assert.ok(result.highestFootstep > 1, "Не удалось подняться на холм");
  // The engine's chimney and snow on its roof reach 22 m.
  assert.ok(result.minAltitude > 23 && Number.isFinite(result.minAltitude));
  console.log("Полёт и пеший путь за виадук", result);
} finally {
  await browser.close();
}
