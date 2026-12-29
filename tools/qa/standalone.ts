import { strict as assert } from "node:assert";
import { mkdir } from "node:fs/promises";
import { resolve, join } from "node:path";
import { pathToFileURL } from "node:url";
import { launch } from "./browser";

const file = resolve(
  process.env.OFFLINE_ROOT ?? "dist/offline",
  "WinterSpells.html",
);
const folder = process.env.WINTER_RESULTS ?? "build/standalone";
await mkdir(folder, { recursive: true });
const bytes = Buffer.from(await Bun.file(file).bytes());
const end = bytes.indexOf("</html>");
assert(
  end > 0 && bytes.subarray(end).toString().trim() === "</html>",
  "one complete HTML edition",
);
const browser = await launch();
try {
  const page = await browser.newPage({
    offline: true,
    viewport: { width: 1280, height: 720 },
  });
  await page.addInitScript(() => {
    const send = AudioNode.prototype.connect;
    const levels = new Set<AnalyserNode>();
    let peak = 0;
    AudioNode.prototype.connect = function (
      destination: AudioNode | AudioParam,
      output?: number,
      input?: number,
    ) {
      if (destination instanceof AudioDestinationNode) {
        const analyser = this.context.createAnalyser();
        send.call(this, analyser);
        levels.add(analyser);
      }
      return Reflect.apply(send, this, Array.from(arguments));
    } as typeof send;
    const values = new Float32Array(512);
    function sample() {
      for (const analyser of levels) {
        analyser.getFloatTimeDomainData(values);
        for (const v of values) peak = Math.max(peak, Math.abs(v));
      }
      requestAnimationFrame(sample);
    }
    sample();
    Object.assign(window, { level: () => peak });
  });
  const failures: string[] = [];
  const external: string[] = [];
  page.on("pageerror", (error) => {
    console.error(error.message.slice(0, 320));
    failures.push(error.message.slice(0, 220));
  });
  page.on("console", (message) => {
    const text = message.text().slice(0, 320);
    console.log(text);
    if (/SCRIPT ERROR|WebGL: INVALID|GL_INVALID|ERROR:/.test(text))
      failures.push(text);
  });
  page.on("request", (request) => {
    if (
      !/^(blob|data):/.test(request.url()) &&
      request.url() !== pathToFileURL(file).href
    ) {
      external.push(request.url().slice(0, 170));
    }
  });
  const start = performance.now();
  await page.goto(pathToFileURL(file).href, { timeout: 55000 });
  await page.locator("#loading").waitFor({ state: "hidden", timeout: 35000 });
  console.log("STANDALONE_MS", Math.round(performance.now() - start));
  await page.waitForTimeout(500);
  await page.screenshot({ path: join(folder, "creator.png") });
  await page.keyboard.press("Space");
  // The invitation advances once per frame. A cold WebGL driver can
  // spend the old fixed delay compiling the first few batches alone.
  await page.evaluate(async () => {
    for (let frame = 0; frame < 45; frame++) {
      await new Promise(requestAnimationFrame);
    }
  });
  await page.keyboard.press("Escape");
  await page.waitForTimeout(920);
  await page.screenshot({ path: join(folder, "yard.png") });
  await page.keyboard.press("KeyP");
  await page.waitForTimeout(280);
  await page.screenshot({ path: join(folder, "photo.png") });
  const waiting = page.waitForEvent("download", { timeout: 7200 });
  await page.keyboard.press("Space");
  const download = await waiting;
  await download.saveAs(join(folder, "court.png"));
  const bytes = await Bun.file(join(folder, "court.png")).bytes();
  const header = new DataView(bytes.buffer, bytes.byteOffset);
  assert.equal(header.getUint32(16), 1280);
  assert.equal(header.getUint32(20), 720);
  assert.ok(bytes.length > 250000);
  assert.deepEqual(external, []);
  assert.deepEqual(failures, []);
  const volume = await page.evaluate(() =>
    (window as typeof window & { level: () => number }).level(),
  );
  console.log("STANDALONE_PEAK", volume);
  assert.ok(volume > 0.0001, "No audio reached the real Web Audio output");
  await page.reload({ timeout: 55000 });
  await page.locator("#loading").waitFor({ state: "hidden", timeout: 35000 });
  await page.waitForTimeout(660);
  await page.screenshot({ path: join(folder, "reopened.png") });
  // A second photo is possible only if the save survived a file:// reload.
  await page.keyboard.press("KeyP");
  await page.waitForTimeout(280);
  const reopened = page.waitForEvent("download", { timeout: 7200 });
  await page.keyboard.press("Space");
  await reopened;
  assert.deepEqual(external, []);
  assert.deepEqual(failures, []);
  console.log("STANDALONE_REOPENED");
  console.log("STANDALONE_OK", bytes.length);
} finally {
  await browser.close();
}
