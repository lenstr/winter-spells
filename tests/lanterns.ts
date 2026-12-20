import { strict as assert } from "node:assert";
import { openGame } from "./browser";

const { page, browser, errors } = await openGame(1280, 720, true);
const target = page.locator("#target");
const gate = [112, 413] as const;
const stairs = [510, 393] as const;
const tree = [1062, 279] as const;

// Inspect the rendered glass instead of the switch state. A lingering halo
// or an accidentally dimmed neighbour should also fail this check.
async function brightness() {
  const image = await page.screenshot();
  return page.evaluate(
    async (source) => {
      const picture = new Image();
      picture.src = source;
      await picture.decode();
      const canvas = document.createElement("canvas");
      canvas.width = picture.width;
      canvas.height = picture.height;
      const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
      ctx.drawImage(picture, 0, 0);
      function sample(x: number, y: number, radius: number) {
        const size = radius * 2;
        const pixels = ctx.getImageData(
          x - radius,
          y - radius,
          size,
          size,
        ).data;
        let light = 0;
        for (let i = 1; i < pixels.length; i += 4) {
          light += pixels[i];
        }
        return Math.round(light / (size * size));
      }
      return {
        gate: sample(112, 421, 19),
        other: sample(1239, 421, 19),
        stairs: sample(509, 394, 6),
        tree: sample(1057, 280, 6),
      };
    },
    "data:image/png;base64," + image.toString("base64"),
  );
}

async function cast(x: number, y: number) {
  await page.mouse.move(x, y);
  await target.waitFor({ timeout: 2000 });
  await page.mouse.click(x, y);
  await target.waitFor({ state: "hidden" });
}

try {
  await page.waitForTimeout(500);
  const lit = await brightness();
  await cast(...gate);
  await cast(...stairs);
  await cast(...tree);
  await page.waitForTimeout(1200);
  const dark = await brightness();
  console.log({ lit, dark });
  for (const key of ["gate", "stairs", "tree"] as const) {
    assert.ok(lit[key] - dark[key] > 45, key);
  }
  assert.ok(dark.other > lit.other - 26);
  await page.touchscreen.tap(...gate);
  await page.waitForTimeout(1200);
  const relit = await brightness();
  console.log({ relit });
  assert.ok(relit.gate > lit.gate - 26);
  assert.ok(relit.stairs < lit.stairs - 45);
  assert.ok(relit.tree < lit.tree - 45);
  assert.equal(await page.locator("#score").innerText(), "0");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
