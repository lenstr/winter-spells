import { launch } from "./browser";
import { mkdir } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";

const source = pathToFileURL(
  resolve(
    process.env.WINTER_SOURCE ?? "../winter-spells",
    "dist/WinterSpells.html",
  ),
);
const folder = "build/reference";
await mkdir(folder, { recursive: true });
const browser = await launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1366, height: 768 },
    offline: true,
  });
  const args = process.argv.slice(2);
  const atlas = args.includes("--atlas");
  const cup = args.includes("--cup");
  const sorting = args.includes("--sorting");
  const finale = args.includes("--finale");
  const depths = args.includes("--kingdom");
  const flowers = args.includes("--flowers");
  const port = args.includes("--harbour");
  const destinations =
    atlas || finale || sorting
      ? []
      : depths
        ? ["lake"]
        : cup
          ? ["pitch"]
          : flowers
            ? [
                "town-tea",
                "town-wonders",
                "town-market",
                "town-garden",
                "town-mill",
                "town-lanterns",
                "town-balloons",
              ]
            : port
              ? [
                  "port-shells",
                  "port-coral",
                  "port-moon",
                  "port-promenade",
                  "port-beacon",
                  "port-pier",
                ]
              : args;
  if (destinations.length || sorting) {
    await page.addInitScript(() => {
      const request = window.requestAnimationFrame.bind(window);
      let frame = -1;
      let simulated = performance.now();
      window.requestAnimationFrame = (callback) =>
        request((timestamp) => {
          if (timestamp !== frame) {
            frame = timestamp;
            simulated += 70;
          }
          callback(simulated);
        });
    });
  }
  await page.goto(source.href);
  await page.locator("#saveHero").waitFor();
  await page.waitForTimeout(500);
  await page.screenshot({ path: folder + "/creator.png" });
  await page.locator("#saveHero").click();
  await page.locator("#skipSorting").waitFor();
  await page.waitForTimeout(600);
  await page.screenshot({ path: folder + "/assembly.png" });
  if (sorting) {
    const stage = async (phase: string, pupil: number) => {
      await page
        .locator(`#sorting[data-stage="${phase}"][data-turn="${pupil}"]`)
        .waitFor();
    };
    await page.keyboard.press("KeyF");
    await stage("decision", 1);
    await page.waitForTimeout(100);
    await page.screenshot({ path: folder + "/pupil.png" });
    await stage("waiting", 3);
    await page.waitForTimeout(360);
    await page.screenshot({ path: folder + "/queue.png" });
    await page.locator("#toChair").click();
    await stage("choice", 3);
    const sizes: Array<[number, number]> = [
      [1366, 768],
      [393, 852],
      [320, 568],
      [844, 390],
      [568, 320],
      [1024, 768],
    ];
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(210);
      await page.screenshot({ path: folder + "/sorting_" + width + ".png" });
    }
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await stage("decision", 3);
    await page.waitForTimeout(100);
    await page.screenshot({ path: folder + "/accepted.png" });
    await stage("settle", 3);
    await page.screenshot({ path: folder + "/table.png" });
    await stage("decision", 4);
    await page.screenshot({ path: folder + "/next.png" });
  }
  await page.locator("#skipSorting").click();
  await page.locator("#hud").waitFor();
  await page.waitForTimeout(450);
  await page.screenshot({ path: folder + "/yard.png" });
  async function select(action: string) {
    await page
      .locator('#paper [data-action="' + action + '"]')
      .last()
      .evaluate((button: HTMLElement) => button.click());
  }
  if (atlas) {
    await page.keyboard.press("KeyM");
    for (const section of [
      "valley",
      "castle",
      "wings",
      "rail",
      "sky",
      "walk",
      "calendar",
    ]) {
      if (section === "calendar") {
        await page.keyboard.press("Escape");
        await page.locator("#calendar").click();
      } else if (section !== "valley") {
        await select("atlas-" + section);
      }
      await page.waitForTimeout(380);
      await page.screenshot({ path: folder + "/atlas_" + section + ".png" });
    }
    await page.keyboard.press("Escape");
    for (const [width, height] of [
      [390, 844],
      [844, 390],
      [320, 568],
    ]) {
      await page.setViewportSize({ width, height });
      await page.keyboard.press("KeyM");
      await page.waitForTimeout(310);
      await page.screenshot({ path: folder + "/atlas_" + width + ".png" });
      await page.keyboard.press("Escape");
      await page.locator("#calendar").click();
      await page.waitForTimeout(310);
      await page.screenshot({ path: folder + "/calendar_" + width + ".png" });
      await page.keyboard.press("Escape");
    }
  }
  if (finale) {
    await page.evaluate(() => {
      const key = "winter-spells.v1";
      const save = JSON.parse(localStorage.getItem(key) ?? "{}");
      Object.assign(save, {
        medals: [
          "mentor",
          "keeper",
          "skater",
          "race",
          "stars",
          "letter",
          "brew",
        ],
        caught: Array.from({ length: 9 }, (_, i) => i),
        seals: ["hall", "stars", "bells"],
        beacons: [0, 1, 2],
        record: 17.36,
        raceBest: 43.145,
        lakeBest: 11.38,
        errands: true,
        letter: true,
        aurora: true,
      });
      localStorage.setItem(key, JSON.stringify(save));
    });
    await page.reload();
    await page.locator("#hud").waitFor();
    await page.keyboard.press("KeyJ");
    await page.locator('#paper [data-action="finale"]').waitFor();
    await page.waitForTimeout(380);
    await page.screenshot({ path: folder + "/seven_medals.png" });
    await select("finale");
    await page.keyboard.down("KeyG");
    await page.locator("#epilogue").waitFor();
    await page.keyboard.up("KeyG");
    const start = performance.now();
    const times = [0.63, 2.38, 3.54, 5.23, 7.27, 10.43, 11.94, 13.71];
    for (const [index, time] of times.entries()) {
      await page.waitForTimeout(
        Math.max(0, time * 1000 - (performance.now() - start)),
      );
      await page.screenshot({ path: folder + "/seven_" + index + ".png" });
      console.log("Reference", index, time);
    }
    await page.locator('#paper [data-action="iva"]').waitFor();
    await page.waitForTimeout(470);
    await page.screenshot({ path: folder + "/seven_prize.png" });
  }
  if (depths) {
    // All saves belong to this temporary offline Playwright profile.
    await page.evaluate(() => {
      const key = "winter-spells.v1";
      const save = JSON.parse(localStorage.getItem(key) ?? "{}");
      Object.assign(save, { friendship: "dive", house: "wing", day: 21 });
      localStorage.setItem(key, JSON.stringify(save));
    });
    await page.reload();
    await page.locator("#hud").waitFor();
  }
  if (cup) {
    await page.keyboard.press("KeyK");
    await select("month-1");
    await select("day-0");
    await select("time-travel");
    await page.locator("#paper").waitFor({ state: "hidden" });
  }
  if (flowers || port) {
    await page.keyboard.press("KeyM");
    await select("atlas-sky");
    await select(port ? "fly-1" : "fly-0");
    await page.waitForFunction(
      () => document.querySelector("#spell")?.textContent === "Набрать высоту",
    );
    await page.waitForFunction(
      (destination) =>
        document.querySelector("#place")?.textContent === destination &&
        document.querySelector("#spell")?.textContent !== "Набрать высоту",
      port ? "Лунная Гавань" : "Цветогорье",
      { timeout: 75000 },
    );
    await page.waitForTimeout(300);
  }
  for (const id of destinations) {
    if (!/^[a-z0-9_-]+$/i.test(id)) {
      throw new Error("Unrecognised destination");
    }
    await page.locator("#map").click();
    await page
      .locator('[data-action="' + id + '"]')
      .first()
      .evaluate((element: HTMLElement) => element.click());
    await page.keyboard.down("KeyG");
    await page.waitForTimeout(140);
    await page.waitForFunction(
      () => {
        const needle = document.getElementById("routeCompass");
        const mission = document.getElementById("objective");
        return needle?.hidden && !mission?.textContent?.includes("В пути");
      },
      undefined,
      { timeout: 42000 },
    );
    await page.keyboard.up("KeyG");
    await page.waitForTimeout(520);
    await page.screenshot({ path: folder + "/" + id + ".png" });
    console.log("Reference", id, await page.locator("#place").innerText());
  }
  if (depths) {
    const action = page.locator("#context:not([hidden])");
    async function approach(who: string) {
      await page.keyboard.down("KeyW");
      try {
        await action.filter({ hasText: who }).waitFor({ timeout: 13500 });
      } finally {
        await page.keyboard.up("KeyW");
      }
    }
    await approach("Нырнуть");
    await page.screenshot({ path: folder + "/winter_wade.png" });
    await page.keyboard.press("KeyF");
    await action.filter({ hasText: "Всплыть" }).waitFor();
    await page.waitForTimeout(600);
    await page.screenshot({ path: folder + "/kingdom.png" });
    await approach("Лира");
    await page.keyboard.press("KeyF");
    await page.locator(".reef-talk").waitFor();
    await page.waitForTimeout(420);
    await page.screenshot({ path: folder + "/lyra.png" });
    await select("close");
    await approach("Страж");
    await page.waitForTimeout(440);
    await page.screenshot({ path: folder + "/guards.png" });
    await page.keyboard.down("KeyW");
    await page
      .locator("#place")
      .filter({ hasText: "Жемчужная галерея" })
      .waitFor();
    await page.waitForTimeout(250);
    await page.keyboard.up("KeyW");
    await page.screenshot({ path: folder + "/gallery.png" });
  }
  if (flowers || port) {
    await page.keyboard.press("KeyF");
    const instants = port ? [6.64, 10.48, 12.72, 17.6] : [5, 10, 15];
    let last = 0;
    for (const [i, seconds] of instants.entries()) {
      await page.evaluate(
        (duration) =>
          new Promise<void>((complete) => {
            requestAnimationFrame((start) => {
              function step(now: number) {
                if (now - start < duration) {
                  requestAnimationFrame(step);
                } else {
                  complete();
                }
              }
              requestAnimationFrame(step);
            });
          }),
        (seconds - last) * 1000,
      );
      last = seconds;
      const name = (port ? "cruise" : "balloon") + (i + 1);
      console.log(
        "Reference",
        name,
        await page.locator("#questTitle").innerText(),
      );
      await page.screenshot({ path: folder + "/" + name + ".png" });
    }
  }
  if (cup) {
    await page.keyboard.press("KeyF");
    await page.locator('#paper [data-action="cup-chaser"]').waitFor();
    await page.waitForTimeout(430);
    await page.screenshot({ path: folder + "/cup_roles.png" });
    await select("cup-chaser");
    await page.locator("#scoreboard").waitFor();
    await page.waitForTimeout(330);
    await page.screenshot({ path: folder + "/cup_chaser.png" });
  }
  if (!destinations.length && !atlas) {
    const timing = await page.evaluate(async () => {
      const times = [];
      let last = performance.now();
      for (let i = 0; i < 180; i++) {
        await new Promise(requestAnimationFrame);
        const time = performance.now();
        times.push(time - last);
        last = time;
      }
      return times;
    });
    await Bun.write(folder + "/frames.json", JSON.stringify(timing));
    console.log(
      "Original: " +
        (180000 / timing.reduce((sum, n) => sum + n, 0)).toFixed(2) +
        " FPS",
    );
  }
} finally {
  await browser.close();
}
