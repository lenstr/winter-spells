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
  const line = await page.evaluate(() => window.drawSonya());
  assert.equal(line.error, 0);
  console.log("Соня", line);
  await page.screenshot({
    path: "test-results/" + folder + "/sonya.png",
    clip: { x: 0, y: 0, width: 1440, height: 300 },
  });
  const { before, speaking, pause } = line;
  for (const frame of [before, speaking, pause]) {
    assert.ok(
      frame.splitColumns < 3,
      "У Сони должна быть одна непрерывная линия губ без второго контура",
    );
  }
  assert.ok(
    speaking.area > Math.max(before.area, pause.area) * 1.2,
    "Соня должна открывать рот во время реплики",
  );
  assert.ok(
    before.bend > 0 && speaking.bend > 0 && pause.bend > 0,
    "У Сони должны быть опущены уголки губ и в паузах, и во время речи",
  );
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
