import { strict as assert } from "node:assert";
import { openGame } from "./browser";

const width = Number(process.env.WIDTH) || 1280;
const height = Math.round((width * 9) / 16);
const { page, browser, travel, errors } = await openGame(width, height);
async function sample(site: string) {
  const result = await page.evaluate(async () => {
    const frame = () =>
      new Promise<number>((resolve) => requestAnimationFrame(resolve));
    const gaps: number[] = [];
    const first = await frame();
    let previous = first;
    while (gaps.length < 90) {
      const now = await frame();
      gaps.push(now - previous);
      previous = now;
    }
    const ordered = gaps.sort((a, b) => a - b);
    const art = document.querySelector<HTMLCanvasElement>("#world")!;
    return {
      width: art.width,
      height: art.height,
      fps: (gaps.length * 1000) / (previous - first),
      median: ordered[Math.floor(ordered.length / 2)],
      p95: ordered[Math.floor(ordered.length * 0.95)],
      stutters: gaps.filter((gap) => gap > 50).length,
    };
  });
  const { fps, median, p95, stutters } = result;
  console.log(
    site,
    result.width + "×" + result.height,
    fps.toFixed(1) + " FPS",
    median.toFixed(1) + " ms median",
    p95.toFixed(1) + " ms p95",
    stutters + " frames >50 ms",
  );
}
try {
  await sample("yard");
  for (const id of ["hall", "stars", "bells", "lake"]) {
    await travel(id);
    await sample(id);
  }
  await page.keyboard.press("Escape");
  await page.locator("[data-action=graphics]").click();
  await page.keyboard.press("Escape");
  await page.waitForTimeout(1000);
  await sample("lake (economy)");
  await page.keyboard.press("KeyB");
  await page.waitForTimeout(2500);
  await sample("flight (economy)");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
