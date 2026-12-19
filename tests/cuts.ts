import { chromium } from "playwright-core";
import { chromePath } from "./browser";
import { bundleGame } from "../scripts/bundle";

// Sample film cuts without encoding 1440 images. Advance every simulation tick,
// only asking the renderer for the frames we need for a continuity check.
const chosen = process.argv.slice(2).map(Number);
const frames = chosen.length
  ? chosen
  : [
      16, 83, 156, 204, 258, 330, 424, 502, 602, 680, 747, 796, 841, 905, 983,
      1045, 1098, 1131, 1175, 1201, 1244, 1289, 1374, 1416,
    ];
const browser = await chromium.launch({
  executablePath: chromePath(),
  headless: true,
  args: ["--use-angle=metal"],
});
try {
  const page = await browser.newPage({
    offline: true,
    viewport: { width: 896, height: 504 },
  });
  page.on("pageerror", (error) => console.error(error.message.slice(0, 200)));
  await page.setContent("<canvas></canvas>");
  await page.addScriptTag({
    content: await bundleGame("scripts/animation.ts"),
  });
  let start = 0;
  for (const frame of frames) {
    const image = await page.evaluate(
      async ({ start, frame }) => {
        const reel = await window.show;
        for (let i = start; i < frame; i++) {
          reel.frameAt(i, false);
        }
        return reel.frameAt(frame);
      },
      { start, frame },
    );
    await Bun.write(
      "test-results/cuts/" + frame + ".jpg",
      Buffer.from(image, "base64"),
    );
    start = frame + 1;
  }
  console.log("Проверено кадров", frames.length);
} finally {
  await browser.close();
}
