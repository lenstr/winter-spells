import { chromium } from "playwright-core";
import { existsSync } from "node:fs";

export function launch() {
  const local = "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser";
  return chromium.launch({
    executablePath:
      process.env.CHROMIUM_PATH ?? (existsSync(local) ? local : undefined),
    headless: true,
    args: [
      "--disable-background-timer-throttling",
      "--use-angle=metal",
      "--enable-unsafe-swiftshader",
    ],
  });
}
