import { strict as assert } from "node:assert";
import { mkdir } from "node:fs/promises";
import { bundleGame } from "../scripts/bundle";
import { farmSites, gates } from "../src/skyway/road";
import { launchBrowser } from "./browser";

const output = "test-results/on-foot";
await mkdir(output, { recursive: true });
const browser = await launchBrowser("chromium");
try {
  const page = await browser.newPage({
    offline: true,
    viewport: { width: 1280, height: 720 },
  });
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (
      message.type() === "error" ||
      /WebGL: INVALID|GL_INVALID/.test(message.text())
    ) {
      errors.push(message.text());
    }
  });
  await page.setContent("<canvas></canvas>");
  await page.exposeFunction(
    "saveFootstep",
    async (name: string, image: string) => {
      await Bun.write(`${output}/${name}.jpg`, Buffer.from(image, "base64"));
      console.log("Пройдено · " + name);
    },
  );
  await page.addScriptTag({
    content: await bundleGame("tests/onFootScene.ts"),
  });
  const result = await page.evaluate(() => window.onFoot);
  assert.deepEqual(errors, []);
  const farms = farmSites.map(({ x }) => x);
  assert.deepEqual(result.outward, farms, "Фермы по пути к морю");
  assert.deepEqual(
    result.inbound,
    [...farms].reverse(),
    "Фермы на обратном пути",
  );
  assert.equal(
    result.coachCrossings,
    2,
    "Проход мимо вагона в обоих направлениях",
  );
  assert.ok(result.walked > 2 * (gates.harbour.x - gates.castle.x));
  console.log("Пешком через фермы и мельницы", result);
} finally {
  await browser.close();
}
