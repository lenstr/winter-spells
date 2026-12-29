import { strict as assert } from "node:assert";
import { exercisePage } from "./game_page";
import { attachMeter } from "./meter";
import { traceGL, saveGL } from "./gl_trace";

const trace = process.argv.includes("--trace-gl");
await exercisePage(
  "gate",
  async (game) => {
    const page = game.page;
    await game.at("creator");
    await game.click("slot/1");
    await page.waitForFunction(
      () => window.mixOutput?.context.state === "running",
    );
    await page.waitForTimeout(800);
    await page.evaluate(() => {
      const meter = window.mixOutput!;
      meter.fftSize = 32768;
      const samples = new Float32Array(meter.fftSize);
      let last = performance.now();
      function frame() {
        const now = performance.now();
        const elapsed = now - last;
        performance.measure("frame", { start: last, end: now });
        if (elapsed > 35) {
          meter.getFloatTimeDomainData(samples);
          let silence = 0;
          let longest = 0;
          const count = Math.floor((meter.context.sampleRate * elapsed) / 1000);
          for (const value of samples.subarray(-count)) {
            silence = Math.abs(value) < 0.00001 ? silence + 1 : 0;
            longest = Math.max(longest, silence);
          }
          performance.measure("silence", {
            start: 0,
            duration: (1000 * longest) / meter.context.sampleRate,
          });
        }
        last = now;
        requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    });
    async function report(label: string) {
      const result = await page.evaluate(() => {
        const frames = performance
          .getEntriesByName("frame")
          .map((f) => Math.round(f.duration));
        const silence = performance
          .getEntriesByName("silence")
          .map((f) => Math.round(f.duration));
        performance.clearMeasures();
        return {
          now: Math.round(performance.now()),
          frames: frames.length,
          slow: frames.filter((ms) => ms > 50),
          silence: Math.max(0, ...silence),
        };
      });
      console.log(
        label,
        game.view().point,
        game.view().yaw,
        JSON.stringify(result),
      );
      return result;
    }
    await game.click("submit");
    await game.until(
      ([v]) => v.page === "assembly" && !!v.buttons.skip,
      "ceremony",
      120000,
    );
    const hall = await report("hall");
    await game.click("skip");
    await game.at("play");
    await report("yard");
    await page.mouse.move(1100, 410);
    await page.mouse.down();
    await page.mouse.move(539, 410, { steps: 6 });
    await page.mouse.up();
    await page.keyboard.down("KeyW");
    for (let i = 0; i < 8; i++) {
      await page.waitForTimeout(800);
      const walk = await report("walk");
      assert(walk.silence < 30, "audio gap on the way through the gate");
    }
    await page.keyboard.up("KeyW");
    if (trace) await saveGL(page, game.folder + "/gate.json");
    assert(hall.silence < 30, "audio gap during loading");
    assert(game.view().point[1] > 20, "walk through the arch");
  },
  {
    viewport: { width: 1366, height: 768 },
    touch: false,
    prepare: async (page) => {
      await page.addInitScript(attachMeter);
      if (trace) await traceGL(page);
    },
  },
);
