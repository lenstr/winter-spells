import { strict as assert } from "node:assert";
import { openGame } from "./browser";

declare global {
  interface Window {
    audioTestMeter: AnalyserNode;
  }
}

const { page, browser, travel, errors } = await openGame(960, 540);
const requests: string[] = [];
page.on("request", (request) => {
  if (/^https?:/.test(request.url())) {
    requests.push(request.resourceType());
  }
});

// Sample after the game's volume controls, including every path to the speakers.
function monitorOutput() {
  const connect = AudioNode.prototype.connect;
  AudioNode.prototype.connect = new Proxy(connect, {
    apply(method, source, args) {
      if (args[0] instanceof AudioDestinationNode) {
        const meter = (window.audioTestMeter ??=
          source.context.createAnalyser());
        meter.fftSize = 4096;
        meter.smoothingTimeConstant = 0;
        Reflect.apply(method, source, [meter]);
      }
      return Reflect.apply(method, source, args);
    },
  });
}

async function strike(number: number) {
  await page.keyboard.press("Digit" + number);
  return page.evaluate(async () => {
    const meter = window.audioTestMeter;
    const spectrum = new Float32Array(meter.frequencyBinCount);
    const samples = new Float32Array(meter.fftSize);
    const peaks: number[] = [];
    let rms = 0;
    const end = performance.now() + 560;
    do {
      await new Promise((resolve) => requestAnimationFrame(resolve));
      if (meter.context.state !== "running") {
        continue;
      }
      meter.getFloatTimeDomainData(samples);
      const power = samples.reduce((sum, value) => sum + value * value, 0);
      rms = Math.max(rms, Math.sqrt(power / samples.length));
      meter.getFloatFrequencyData(spectrum);
      const bin = spectrum.indexOf(Math.max(...spectrum));
      peaks.push(Math.round((bin * meter.context.sampleRate) / meter.fftSize));
    } while (performance.now() < end);
    peaks.sort((a, b) => a - b);
    return { rms, hz: peaks[Math.floor(peaks.length / 2)] ?? 0 };
  });
}

try {
  await page.addInitScript(monitorOutput);
  await page.reload();
  await page.waitForSelector("#loading", { state: "detached" });
  await page.keyboard.press("KeyZ");
  await travel("bells");
  await page.waitForFunction(
    () => window.audioTestMeter?.context.state === "running",
  );
  await page.keyboard.press("KeyV");
  await page.waitForTimeout(1650);
  const muted = await strike(1);
  assert.ok(muted.rms < 0.001, "Звук слышен при выключенной громкости");
  await page.locator("#audio").click();
  const frequencies = [392, 493.88, 587.33];
  const levels: number[] = [];
  for (const number of [1, 2, 3]) {
    await page.waitForTimeout(1100);
    const { rms, hz } = await strike(number);
    console.log(`Колокол ${number} · ${hz} Гц · ${rms.toFixed(4)} RMS`);
    assert.ok(rms > 0.005 && hz > 0, "Колокол не прозвучал");
    const expected = frequencies[number - 1];
    assert.ok(
      Math.abs(hz - expected) < expected * 0.05,
      "Обертон перекрывает ноту колокола " + number,
    );
    levels.push(rms);
  }
  assert.ok(
    Math.max(...levels) / Math.min(...levels) < 1.5,
    "Громкость колоколов слишком различается",
  );
  await page.keyboard.press("Escape");
  await page.waitForTimeout(500);
  const silence = await page.evaluate(() => {
    const samples = new Float32Array(window.audioTestMeter.fftSize);
    window.audioTestMeter.getFloatTimeDomainData(samples);
    return Math.max(...samples.map(Math.abs));
  });
  assert.ok(silence < 0.001, "Звук слышен во время паузы");
  await page.locator("[data-action=mix]").click();
  const sliders = page.locator("#paper input[type=range]");
  assert.equal(await sliders.count(), 3);
  for (const name of ["score", "environment", "effects"]) {
    await page.locator("#level-" + name).press("Home");
  }
  await page.keyboard.press("Escape");
  await page.waitForTimeout(600);
  const closed = await strike(2);
  assert.ok(closed.rms < 0.0001, "Остался звук в канале реверберации");
  await page.keyboard.press("Escape");
  await page.locator("[data-action=mix]").click();
  await page.locator("#level-effects").press("End");
  await page.keyboard.press("Escape");
  await page.waitForTimeout(1250);
  const solo = await strike(2);
  assert.ok(solo.rms > 0.005, "При выключенной музыке должны звучать колокола");
  await page.reload();
  await page.waitForSelector("#loading", { state: "detached" });
  await page.keyboard.press("Escape");
  await page.locator("[data-action=mix]").click();
  assert.equal(await page.locator("#level-score").inputValue(), "0");
  assert.equal(await page.locator("#level-environment").inputValue(), "0");
  assert.equal(await page.locator("#level-effects").inputValue(), "100");
  await page.screenshot({ path: "test-results/audio-mixer.png" });
  await page.locator("[data-action=restoreLevels]").click();
  for (const slider of await sliders.all()) {
    assert.equal(await slider.inputValue(), "100");
  }
  await page.locator("#paper [data-action=sound]").click();
  await page.keyboard.press("Escape");
  await page.waitForTimeout(450);
  assert.ok((await strike(1)).rms < 0.001);
  console.log(
    "Три уровня громкости, эхо, перезагрузка и сброс настроек проверены",
  );
  assert.deepEqual(requests, []);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
