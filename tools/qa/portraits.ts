// Run the source game's offline portrait fixture entirely in memory.
// Keep every screenshot and log in the Godot project's build directory.
import { resolve, join } from "node:path";
import { mkdir } from "node:fs/promises";
import assert from "node:assert/strict";
import { launch } from "./browser";
import { sourceFixture } from "./source";

type Shape = { area: number; bend: number; splitColumns: number };
type PortraitWindow = Window & {
  drawPortraits(season: string): {
    error: number;
    triangles: number;
    calls: number;
  };
  drawSonya(): { before: Shape; speaking: Shape; pause: Shape; error: number };
};

const folder = resolve("build/reference");
await mkdir(folder, { recursive: true });
const content = await sourceFixture("tests/portraitScene.ts");
const browser = await launch();
try {
  const page = await browser.newPage({
    offline: true,
    viewport: { width: 1440, height: 900 },
  });
  const failures: string[] = [];
  page.on("pageerror", (error) => failures.push(error.message));
  page.on("console", (event) => {
    if (event.type() === "error") {
      failures.push(event.text());
    }
  });
  await page.setContent('<body style="margin:0"></body>');
  await page.addScriptTag({ content });
  for (const season of ["autumn", "winter", "spring", "summer"]) {
    const sheet = await page.evaluate(
      (key) => (window as PortraitWindow).drawPortraits(key),
      season,
    );
    assert.equal(sheet.error, 0);
    assert(sheet.triangles > 0);
    await page.screenshot({ path: join(folder, `portraits_${season}.png`) });
    console.log("REFERENCE", season, sheet);
  }
  const face = await page.evaluate(() =>
    (window as PortraitWindow).drawSonya(),
  );
  assert.equal(face.error, 0);
  await page.screenshot({
    path: join(folder, "sonya.png"),
    clip: { x: 0, y: 0, width: 1440, height: 300 },
  });
  console.log("LIPS", JSON.stringify(face));
  for (const frame of [face.before, face.speaking, face.pause]) {
    assert(frame.splitColumns < 3 && frame.bend > 0);
  }
  assert(
    face.speaking.area > Math.max(face.before.area, face.pause.area) * 1.2,
  );
  assert.deepEqual(failures, []);
} finally {
  await browser.close();
}
