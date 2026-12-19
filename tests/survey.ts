import { chromium } from "playwright-core";
import { mkdir } from "node:fs/promises";
import { bundleGame } from "../scripts/bundle";
import { chromePath } from "./browser";
import { seasons } from "../src/calendar";
import type { CameraName } from "./cameras";
import { siteIds } from "../src/land";

// Take the same set of in-engine shots after a lighting or geometry change.
const chosen = process.argv.slice(2) as CameraName[];
const cameras: CameraName[] = chosen.length
  ? chosen
  : [
      ...siteIds,
      "hero",
      "jump",
      "arch",
      "spell",
      "threshold",
      "west",
      "east",
      "bridge",
      "gate",
      "shore",
      "return",
      "paths",
      "stair",
      "front",
      "south",
      "dawn",
      "summit",
      "air",
    ];
const folder = "test-results/" + (process.env.SURVEY ?? "survey");
await mkdir(folder, { recursive: true });
const browser = await chromium.launch({
  executablePath: chromePath(),
  headless: true,
  args: ["--use-angle=metal"],
});
try {
  const width = Number(process.env.WIDTH) || 1440;
  const page = await browser.newPage({
    offline: true,
    viewport: { width, height: Math.round((width * 9) / 16) },
  });
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message.slice(0, 512)));
  page.on("console", (msg) => {
    if (msg.type() === "error" || msg.type() === "warning") {
      console.log(msg.text().slice(0, 1200));
      if (msg.type() === "error") {
        errors.push(msg.text().slice(0, 512));
      }
    }
  });
  await page.setContent("<canvas></canvas>");
  await page.evaluate((season) => {
    document.body.dataset.season = season;
  }, process.env.SEASON ?? "autumn");
  await page.addScriptTag({ content: await bundleGame("tests/cameras.ts") });
  for (const name of cameras) {
    const { image, calls, triangles, memory, profile } = await page.evaluate(
      async (name) => (await window.cameras).shoot(name),
      name,
    );
    if (process.env.PROFILE === "1") {
      console.log(profile);
    }
    await Bun.write(`${folder}/${name}.jpg`, Buffer.from(image, "base64"));
    console.log(
      `${name}  draws ${calls} · ${(triangles / 1e6).toFixed(2)}M triangles · ${memory.textures} textures, ${memory.geometries} meshes`,
    );
  }
  // Paint the small landscape panels in the calendar from the actual
  // castle, using the same viewpoint and time for each season.
  if (process.env.POSTCARDS === "1") {
    await mkdir("assets/calendar", { recursive: true });
    for (const season of seasons) {
      const webp = await page.evaluate(async (season) => {
        const cameras = await window.cameras;
        cameras.setSeason(season);
        cameras.shoot("postcard");
        return document
          .querySelector("canvas")!
          .toDataURL("image/webp", 0.9)
          .split(",")[1];
      }, season);
      await Bun.write(
        `assets/calendar/${season}.webp`,
        Buffer.from(webp, "base64"),
      );
    }
  }
  if (process.env.CLEARANCE === "1") {
    const profile = await page.evaluate(async () =>
      (await window.cameras).skyline(),
    );
    console.log(JSON.stringify(profile));
    if (profile.conflicts > 0 || profile.gates.some((gap) => gap < -1.7)) {
      errors.push("Недостаточная высота для свободного пролёта");
    }
  }
  if (errors.length) {
    throw new Error(errors.join("\n"));
  }
} finally {
  await browser.close();
}
