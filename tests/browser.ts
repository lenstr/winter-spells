import { chromium } from "playwright-core";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

export const chromePath = () => {
  const localChrome =
    "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser";
  return (
    process.env.CHROMIUM_PATH ??
    (existsSync(localChrome) ? localChrome : undefined)
  );
};
export async function openGame(width = 1440, height = 860, hasTouch = false) {
  const executablePath = chromePath();
  const browser = await chromium.launch({
    executablePath,
    headless: true,
    args: [
      "--enable-unsafe-swiftshader",
      "--disable-background-timer-throttling",
      "--use-angle=metal",
    ],
  });
  const errors: string[] = [];
  const page = await browser.newPage({
    viewport: { width, height },
    offline: true,
    hasTouch,
  });
  page.setDefaultTimeout(12000);
  page.on("pageerror", (error) => {
    errors.push(error.message);
    console.error(error);
  });
  page.on("console", (message) => {
    if (message.type() === "error") {
      errors.push(message.text());
    }
    if (["warning", "error"].includes(message.type())) {
      console.log(message.text().slice(0, 320));
    }
  });
  const url = pathToFileURL(resolve("dist/WinterSpells.html")).href;
  await page.goto(url);
  await page.waitForSelector("#loading", { state: "detached", timeout: 18000 });
  async function snapshot(id: string) {
    await page.screenshot({ path: `test-results/${id}.png` });
    console.log(id, await page.locator("#hud").innerText());
  }
  async function travel(place: string) {
    await page.evaluate(() => document.getElementById("map")!.click());
    await page
      .locator(`[data-action="${place}"]`)
      .evaluate((button: HTMLElement) => button.click());
    await page.waitForTimeout(320);
    await page.waitForFunction(
      () =>
        !document.getElementById("objective")?.textContent?.includes("В пути"),
      undefined,
      { timeout: 42000 },
    );
    await page.waitForTimeout(330);
  }
  return { page, browser, snapshot, travel, errors };
}
