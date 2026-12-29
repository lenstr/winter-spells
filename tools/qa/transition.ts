import { exercisePage } from "./game_page";

const phone = process.argv.includes("--phone");

await exercisePage(
  "transition",
  async (game) => {
    await game.at("creator");
    const page = game.page;
    await page.evaluate(() => {
      performance.mark("submit");
      let last = performance.now();
      function sample() {
        const now = performance.now();
        performance.measure("frame", { start: last, end: now });
        last = now;
        requestAnimationFrame(sample);
      }
      requestAnimationFrame(sample);
    });
    await game.click("submit");
    await game.until(
      ([view]) => view.page === "assembly" && !!view.buttons.sound,
      "assembly",
      120000,
    );
    // The input bridge can announce the hall before WebGL finishes its first draw.
    await game.click("sound");
    await game.until(([view]) => view.muted, "responsive hall", 120000);
    const timings = await page.evaluate(async () => {
      await new Promise(requestAnimationFrame);
      const frames = performance.getEntriesByName("frame");
      return {
        elapsed: Math.round(
          performance.measure("transition", "submit").duration,
        ),
        frames: frames.length,
        longest: Math.round(Math.max(...frames.map((frame) => frame.duration))),
      };
    });
    console.log("TRANSITION_MS", timings);
    await game.click("skip");
    await game.at("play");
    await game.next();
  },
  {
    mobile: phone,
    density: phone ? 2.8125 : 2,
    viewport: phone
      ? { width: 844, height: 390 }
      : { width: 1512, height: 982 },
    args: ["--test-folder", crypto.randomUUID().replaceAll("-", "")],
  },
);
