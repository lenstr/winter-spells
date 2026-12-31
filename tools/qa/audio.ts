import { strict as assert } from "node:assert";
import { exercisePage, type GamePage } from "./game_page";

import { attachMeter } from "./meter";

// Only effects are audible here. Inspect actual output history during a
// simulated long WebGL frame, not the playback position after it.
async function stalledBell(game: GamePage) {
  const page = game.page;
  await page.evaluate(() => {
    window.mixOutput!.fftSize = 32768;
  });
  await page.keyboard.press("Digit1");
  await page.waitForFunction(
    () => {
      const data = new Float32Array(window.mixOutput!.fftSize);
      window.mixOutput!.getFloatTimeDomainData(data);
      return data.subarray(-512).some((value) => Math.abs(value) > 0.01);
    },
    undefined,
    { timeout: 3000 },
  );
  const result = await page.evaluate(() => {
    const meter = window.mixOutput!;
    const start = meter.context.currentTime;
    const deadline = performance.now() + 300;
    while (performance.now() < deadline) {
      // Deliberately keep the main thread busy.
    }
    const elapsed = meter.context.currentTime - start;
    const data = new Float32Array(meter.fftSize);
    meter.getFloatTimeDomainData(data);
    const block = Math.round(meter.context.sampleRate * 0.01);
    let minimum = Infinity;
    for (let i = data.length - 25 * block; i < data.length; i += block) {
      let peak = 0;
      for (const value of data.subarray(i, i + block)) {
        peak = Math.max(peak, Math.abs(value));
      }
      minimum = Math.min(minimum, peak);
    }
    return { elapsed, minimum };
  });
  console.log("STALLED_BELL", result);
  assert(result.elapsed >= 0.25 && result.minimum > 0.0001);
}

async function soundcheck(game: GamePage) {
  const page = game.page;
  const key = (value: string) => page.keyboard.press(value);
  async function reveal(item: string) {
    for (let i = 0; i < 18 && !game.view().buttons[item]; i++) {
      await page.mouse.move(681, 443);
      await page.mouse.wheel(0, 127);
      await game.next();
      await game.next();
    }
    assert.ok(game.view().buttons[item], item);
  }
  async function mixer() {
    await key("Escape");
    await game.at("pause");
    await reveal("mix");
    await game.click("mix");
    await game.at("mix");
    await game.next();
  }
  async function measure(label: string, duration = 560) {
    const sample = await page.evaluate(async (seconds) => {
      const analyser = window.mixOutput!;
      const values = new Float32Array(analyser.fftSize);
      const spectrum = new Float32Array(analyser.frequencyBinCount);
      const notes: number[] = [];
      const finish = performance.now() + seconds;
      let rms = 0;
      let peak = 0;
      do {
        await new Promise(requestAnimationFrame);
        analyser.getFloatTimeDomainData(values);
        let power = 0;
        for (const v of values) {
          power += v * v;
          peak = Math.max(peak, Math.abs(v));
        }
        rms = Math.max(rms, Math.sqrt(power / values.length));
        analyser.getFloatFrequencyData(spectrum);
        const index = spectrum.indexOf(Math.max(...spectrum));
        notes.push((index * analyser.context.sampleRate) / analyser.fftSize);
      } while (performance.now() < finish);
      notes.sort((a, b) => a - b);
      return { rms, peak, hz: notes[Math.floor(notes.length / 2)] };
    }, duration);
    console.log("OUTPUT", label, JSON.stringify(sample));
    return sample;
  }
  async function quiet(label: string) {
    await page.waitForTimeout(460);
    const sample = await measure(label, 380);
    assert.ok(sample.peak < 0.001, label + " must be silent");
  }
  async function musicAt(name: string) {
    await game.at(name);
    // Let the previous screen's audio tail leave the analyser.
    await page.waitForTimeout(360);
    const sample = await measure("score on " + name, 440);
    assert.ok(sample.rms > 0.001, "missing music on " + name);
  }
  async function lessonMusic() {
    // Leave only the music bus. Neither footsteps nor answer chimes can
    // mask a break when switching between the timetable and a lesson.
    for (const channel of ["environment", "effects"] as const) {
      await key("ArrowDown");
      await key("Home");
      await game.until(([v]) => v.levels[channel] === 0, "mute " + channel);
    }
    assert.equal(game.view().levels.score, 100);
    await key("Escape");
    await game.at("play");
    await key("KeyJ");
    await musicAt("journal");
    await key("KeyM");
    await musicAt("map");
    await key("KeyT");
    await musicAt("schedule");
    await reveal("school/0");
    await game.click("school/0");
    await game.until(([v]) => v.route === "school/0", "herbology route");
    await page.keyboard.down("KeyG");
    try {
      await game.until(
        ([v]) => !v.route && !!v.buttons.use,
        "herbology teacher",
        50000,
      );
    } finally {
      await page.keyboard.up("KeyG");
    }
    await game.click("use");
    await musicAt("lesson");
    for (const answer of [1, 2, 0]) {
      await game.click("answer/" + answer);
      await game.next();
    }
    await game.until(([v]) => v.lessons.includes(0), "completed herbology");
    await musicAt("lesson");
    await game.click("schedule");
    await musicAt("schedule");
    await key("Escape");
    await game.at("play");
    await mixer();
    await game.click("restore");
  }
  async function ring(i: number) {
    await key("Digit" + (i + 1));
    const signal = await measure("bell " + (i + 1));
    const expected = [392, 493.88, 587.33][i];
    assert.ok(
      Math.abs(signal.hz - expected) < expected * 0.05,
      "dominant bell frequency",
    );
    assert.ok(
      signal.rms > 0.005 && signal.peak < 1,
      "audible note without overload",
    );
    return signal.rms;
  }
  await game.ready();
  await page.waitForFunction(
    () => window.mixOutput?.context.state === "running",
  );
  await page.waitForTimeout(720);
  const theme = await measure("theme", 360);
  assert.ok(theme.rms > 0.001);
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await quiet("focus lost");
  const frozen = game.view().clock;
  await page.waitForTimeout(340);
  await game.next();
  assert.equal(game.view().clock, frozen);
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await game.until(([v]) => v.clock > frozen + 0.12, "return to school");
  const resumed = await measure("focus returned", 380);
  assert.ok(resumed.rms > 0.001);
  await game.click("map");
  await game.at("map");
  await game.click("to/bells");
  await game.until(([v]) => v.route === "bells", "tower route");
  await page.keyboard.down("KeyG");
  await game.until(
    ([v]) => !v.route && v.place === "Колокольня",
    "bells",
    41000,
  );
  await page.keyboard.up("KeyG");
  await key("KeyV");
  await game.until(([v]) => v.muted, "mute");
  await key("Digit1");
  await quiet("muted bell");
  await game.click("sound");
  await game.until(([v]) => !v.muted, "unmute");
  const levels = [];
  for (let i = 0; i < 3; i++) {
    await page.waitForTimeout(1070);
    levels.push(await ring(i));
  }
  assert.ok(
    Math.max(...levels) / Math.min(...levels) < 1.5,
    "matching apparent levels",
  );
  await key("Escape");
  await game.at("pause");
  await quiet("pause");
  await reveal("mix");
  await game.click("mix");
  await game.at("mix");
  await game.next();
  for (let i = 0; i < 3; i++) {
    await key("Home");
    if (i < 2) await key("ArrowDown");
  }
  const muted = { score: 0, environment: 0, effects: 0 };
  await game.until(
    ([v]) => Object.values(v.levels).every((v) => v === 0),
    "three Home keys",
  );
  assert.deepEqual(game.view().levels, muted);
  await game.save("closed");
  await key("Escape");
  await game.at("play");
  await key("Digit2");
  await quiet("all sliders down");
  await mixer();
  await key("ArrowDown");
  await key("ArrowDown");
  await key("End");
  await game.until(([v]) => v.levels.effects === 100, "only effects");
  await game.save("effects");
  await key("Escape");
  await game.at("play");
  await page.waitForTimeout(1350);
  await ring(1);
  await page.waitForTimeout(740);
  await page.waitForTimeout(600);
  await stalledBell(game);
  await page.reload();
  await game.next();
  await page.locator("#loading").waitFor({ state: "hidden" });
  await game.at("play");
  await mixer();
  assert.deepEqual(game.view().levels, { ...muted, effects: 100 });
  await game.click("restore");
  await game.until(
    ([v]) => Object.values(v.levels).every((v) => v === 100),
    "restore channels",
  );
  await lessonMusic();
  await game.click("sound");
  await game.until(([v]) => v.muted && v.page === "mix", "mute in place");
  await game.save("muted");
  await quiet("muted mixer");
}

await exercisePage("audio", soundcheck, {
  touch: true,
  mobile: process.argv.includes("--phone"),
  viewport: { width: 1366, height: 825 },
  args: ["--test-folder", crypto.randomUUID().replaceAll("-", "")],
  prepare: (page) => page.addInitScript(attachMeter),
});
