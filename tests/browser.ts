import { chromium, firefox, webkit } from "playwright-core";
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
export const campaignProfile = process.env.WINTER_TEST_PROFILE;

const chromiumOptions = {
  executablePath: chromePath(),
  headless: true,
  args: [
    "--enable-unsafe-swiftshader",
    "--disable-background-timer-throttling",
    "--use-angle=metal",
  ],
};

// Only opt in for portable checks. Several other suites rely on DevTools
// features such as Chromium's report of the fonts used for actual glyphs.
export const testEngine = process.env.ENGINE ?? "chromium";

export function launchBrowser(engine: string) {
  switch (engine) {
    case "webkit":
      return webkit.launch({ executablePath: process.env.WEBKIT_PATH });
    case "firefox":
      return firefox.launch({ executablePath: process.env.FIREFOX_PATH });
    case "chromium":
      return chromium.launch(chromiumOptions);
    default:
      throw new Error("Неизвестный движок " + engine);
  }
}

export async function openGame(
  width = 1440,
  height = 860,
  hasTouch = false,
  engine = "chromium",
  watchWelcome = false,
  watchCreator = false,
) {
  const errors: string[] = [];
  const settings = { viewport: { width, height }, offline: true, hasTouch };
  // Every chapter of a full playthrough starts another browser process.
  // All progress must reach the next chapter via the game's own storage.
  const browser = campaignProfile
    ? await chromium.launchPersistentContext(campaignProfile, {
        ...chromiumOptions,
        ...settings,
      })
    : await launchBrowser(engine);
  const page =
    "pages" in browser
      ? (browser.pages()[0] ?? (await browser.newPage()))
      : await browser.newPage(settings);
  page.setDefaultTimeout(12000);
  page.on("pageerror", (error) => {
    errors.push(error.message);
    console.error(error);
  });
  page.on("console", (message) => {
    if (
      message.type() === "error" ||
      /WebGL: INVALID|GL_INVALID/.test(message.text())
    ) {
      errors.push(message.text());
    }
    if (["warning", "error"].includes(message.type())) {
      console.log(message.text().slice(0, 320));
    }
  });
  const url = pathToFileURL(
    resolve(process.env.GAME_FILE ?? "dist/WinterSpells.html"),
  ).href;
  await page.goto(url);
  await page.waitForSelector("#loading", { state: "detached", timeout: 18000 });
  if (!watchCreator && (await page.locator("#saveHero").isVisible())) {
    await page.locator("#saveHero").click();
  }
  if (!watchWelcome && (await page.locator("#skipSorting").isVisible())) {
    await page.locator("#skipSorting").click();
    await page.locator("#hud").waitFor();
  }
  async function snapshot(id: string) {
    await page.screenshot({ path: `test-results/${id}.png` });
    console.log(id, await page.locator("#hud").innerText());
  }
  async function followRoute() {
    await page.keyboard.down("KeyG");
    try {
      // Even at the current destination, give the game a frame to turn
      // towards the requested viewpoint before checking the HUD.
      await page.evaluate(async () => {
        await new Promise(requestAnimationFrame);
        await new Promise(requestAnimationFrame);
      });
      await page.waitForFunction(
        () => {
          const compass = document.getElementById("routeCompass");
          const objective = document.getElementById("objective");
          return compass?.hidden && !objective?.textContent?.includes("В пути");
        },
        undefined,
        { timeout: 42000 },
      );
    } finally {
      await page.keyboard.up("KeyG");
    }
  }
  async function travel(place: string) {
    await page.evaluate(() => document.getElementById("map")!.click());
    await page
      .locator(`[data-action="${place}"]`)
      .evaluate((button: HTMLElement) => button.click());
    await followRoute();
    await page.waitForTimeout(330);
  }
  return { page, browser, snapshot, travel, followRoute, errors };
}

// Advance the game's clock by a fixed amount per rendered frame. Other
// requestAnimationFrame users receive the same timestamp for the same frame.
export function accelerateWalks() {
  const request = window.requestAnimationFrame.bind(window);
  let frame = -1;
  let simulated = performance.now();
  window.requestAnimationFrame = (callback) =>
    request((timestamp) => {
      if (timestamp !== frame) {
        frame = timestamp;
        simulated += 85;
      }
      callback(simulated);
    });
}
