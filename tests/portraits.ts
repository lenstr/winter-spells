import { strict as assert } from "node:assert";
import { bundleGame } from "../scripts/bundle";
import { launchBrowser, testEngine } from "./browser";

const browser = await launchBrowser(testEngine);
const folder = process.env.PORTRAITS ?? "portraits";
try {
  const page = await browser.newPage({
    offline: true,
    viewport: { width: 1440, height: 900 },
  });
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (line) => {
    if (line.type() === "error") {
      errors.push(line.text());
    }
  });
  await page.setContent('<body style="margin:0"></body>');
  await page.addScriptTag({
    content: await bundleGame("tests/portraitScene.ts"),
  });
  for (const season of ["autumn", "winter", "spring", "summer"] as const) {
    const sheet = await page.evaluate((s) => window.drawPortraits(s), season);
    assert.equal(sheet.error, 0);
    assert.ok(sheet.triangles > 0);
    console.log(season, sheet);
    await page.screenshot({
      path: "test-results/" + folder + "/" + season + ".png",
    });
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
