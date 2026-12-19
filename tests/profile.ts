import { strict as assert } from "node:assert";
import { mkdir } from "node:fs/promises";
import { parseArgs } from "node:util";
import { chromium, type Page } from "playwright-core";
import { bundleGame } from "../scripts/bundle";
import { seasons, type Season } from "../src/calendar";
import { chromePath } from "./browser";
import { compareMotion, mountScenes } from "./motion";
import type { Route, Sample } from "./profileScene";

const { values, positionals: selected } = parseArgs({
  options: {
    software: { type: "boolean" },
    uncapped: { type: "boolean" },
    gpu: { type: "boolean" },
    capture: { type: "boolean" },
    freeze: { type: "boolean" },
    motion: { type: "string" },
  },
  allowPositionals: true,
});
const width = Number(process.env.WIDTH ?? 1920);
assert.ok(Number.isInteger(width) && width >= 4);
const height = Number(process.env.HEIGHT ?? Math.round((width * 9) / 16));
assert.ok(Number.isInteger(height) && height > 0);
const count = Number(process.env.FRAMES ?? 180);
assert.ok(Number.isInteger(count) && count > 0);
const season = (process.env.SEASON ?? "autumn") as Season;
assert.ok(seasons.includes(season));
const slowdown = Number(process.env.CPU ?? 1);
assert.ok(slowdown >= 1 && Number.isFinite(slowdown));
const { software, uncapped = false, gpu = false } = values;
const reference = process.env.COMPARE;
const capture = values.capture || !!reference;
if (values.motion) {
  assert.ok(
    !capture && !gpu && slowdown === 1,
    "Сравнение в движении запускается отдельно от замеров и снимков",
  );
}
const folder = "test-results/" + (process.env.BENCH ?? "profile");
const browserOptions = {
  executablePath: chromePath(),
  headless: true,
  args: [
    "--enable-unsafe-swiftshader",
    ...(software
      ? ["--use-angle=swiftshader"]
      : process.platform === "darwin"
        ? ["--use-angle=metal"]
        : []),
    "--disable-background-timer-throttling",
    ...(uncapped ? ["--disable-frame-rate-limit", "--disable-gpu-vsync"] : []),
  ],
};

type Frame = { ms: number; views: Sample[] };

function summarize(frames: Frame[]) {
  function stats(list: number[]) {
    const sorted = [...list].sort((a, b) => a - b);
    const quantile = (p: number) => sorted[Math.ceil(sorted.length * p) - 1];
    return { median: quantile(0.5), p95: quantile(0.95), max: sorted.at(-1) };
  }
  const ms = frames.map((frame) => frame.ms);
  const total = (key: keyof Sample) =>
    frames.map(({ views }) =>
      views.reduce((sum, view) => sum + (view[key] ?? NaN), 0),
    );
  const timed = total("gpu").filter(Number.isFinite);
  return {
    fps: (ms.length * 1000) / ms.reduce((a, b) => a + b),
    ms: stats(ms),
    over50: ms.filter((gap) => gap > 50).length,
    update: stats(total("update")),
    draw: stats(total("draw")),
    calls: stats(total("calls")),
    triangles: stats(total("triangles")),
    gpu: timed.length ? stats(timed) : undefined,
    queries: timed.length,
  };
}

const solo: Route[] = [
  "yard",
  "gate",
  "hall",
  "bells",
  "lake",
  "forest",
  "flight",
  "harbour",
];
const pairs: Route[][] = [
  ["gate", "forest"],
  ["forest", "harbour"],
];
// Run a cold transition by itself to keep assets from other routes out
// of the caches. The usual ten-scene benchmark stays comparable.
const transitions: Route[][] = [
  ["approach"],
  ["stairs"],
  ["train"],
  ["stairs", "forest"],
  ["yard", "stairs"],
  ["flight", "train"],
];
const script = process.env.BENCH_SCRIPT
  ? await Bun.file(process.env.BENCH_SCRIPT).text()
  : await bundleGame("tests/profileScene.ts");

async function saveFrame(page: Page, name: string, data: string) {
  const image = Buffer.from(data, "base64");
  await Bun.write(`${folder}/${name}.png`, image);
  if (!reference) {
    return;
  }
  const original = await Bun.file(
    `test-results/${reference}/${name}.png`,
  ).bytes();
  if (image.equals(original)) {
    return;
  }
  const difference = await page.evaluate(
    async ([a, b]) => {
      async function pixels(value: string) {
        const picture = new Image();
        picture.src = "data:image/png;base64," + value;
        await picture.decode();
        const { width, height } = picture;
        const context = new OffscreenCanvas(width, height).getContext("2d")!;
        context.drawImage(picture, 0, 0);
        return context.getImageData(0, 0, width, height);
      }
      const old = await pixels(a);
      const current = await pixels(b);
      if (old.width !== current.width || old.height !== current.height) {
        throw new Error("Не совпадают размеры снимков");
      }
      let peak = 0;
      for (let i = 0; i < old.data.length; i++) {
        peak = Math.max(peak, Math.abs(old.data[i] - current.data[i]));
      }
      return peak;
    },
    [Buffer.from(original).toString("base64"), data],
  );
  // Half-float blending and MSAA can round a channel one step either way.
  assert.ok(difference <= 1, `${name} · разница до ${difference}/255`);
}

async function run(scenarios: Route[][]) {
  const chosen = scenarios.filter(
    (routes) => !selected.length || selected.includes(routes.join("+")),
  );
  if (!chosen.length) {
    return;
  }
  const split = chosen[0].length === 2;
  const page = await browser.newPage({
    offline: true,
    viewport: { width, height },
  });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (e) => {
    if (e.type() === "error" || /GL_INVALID|WebGL: INVALID/.test(e.text())) {
      errors.push(e.text());
    }
  });
  const surface = `<body data-season="${season}" data-gpu="${gpu ? 1 : ""}" style="margin:0"><canvas></canvas><div id="hud"></div></body>`;
  if (values.motion) {
    const before = await Bun.file(values.motion).text();
    await compareMotion(page, [before, script], surface, chosen, count, folder);
    assert.deepEqual(errors, []);
    await page.close();
    return;
  }
  await mountScenes(page.mainFrame(), script, surface, split);
  const device = await page.evaluate(async () => {
    const scene = await (window.frames[0] ?? window).profileScene;
    return { adapter: scene.adapter, size: scene.size };
  });
  const session = await page.context().newCDPSession(page);
  if (software) {
    assert.match(device.adapter, /swiftshader/i);
  }
  await session.send("Emulation.setCPUThrottlingRate", { rate: slowdown });
  console.log(
    browser.version(),
    device.adapter,
    device.size,
    season,
    "CPU ×" + slowdown,
  );
  for (const routes of chosen) {
    const name = routes.join("+");
    const result = await page.evaluate(
      async ({ routes, count, capture }) => {
        const scenes = await Promise.all(
          routes.map((_, i) => (window.frames[i] ?? window).profileScene),
        );
        const frame = () => new Promise(requestAnimationFrame);
        const samples: Frame[] = [];
        const pictures: Record<string, string> = {};
        scenes.forEach((scene, i) => scene.start(routes[i]));
        const crossing = routes.includes("flight");
        for (let i = 0; !crossing && i < 40; i++) {
          await frame();
          for (const scene of scenes) {
            scene.step();
          }
        }
        await frame();
        let previous = performance.now();
        do {
          const views = scenes.map((scene) => scene.step());
          if (capture && samples.length % (crossing ? 20 : 30) === 0) {
            scenes.forEach((scene, i) => {
              pictures[`${samples.length}-${i}`] = scene.capture();
            });
          }
          await frame();
          const now = performance.now();
          samples.push({ views, ms: now - previous });
          previous = now;
          if (crossing && samples.length > 2000) {
            throw new Error("Перелёт не завершился");
          }
        } while (crossing ? scenes[0].flying() : samples.length < count);
        for (let i = 0; i < 5; i++) {
          await frame();
        }
        scenes.forEach((scene) => scene.collect());
        return {
          samples,
          pictures,
          memory: scenes.map((scene) => scene.memory()),
        };
      },
      { routes, count, capture },
    );
    assert.deepEqual(errors, []);
    const { samples, pictures, memory } = result;
    if (capture) {
      for (const [id, data] of Object.entries(pictures)) {
        await saveFrame(page, `${name}-${id}`, data);
      }
      console.log(name, Object.keys(pictures).length, "captures");
      continue;
    }
    await session.send("HeapProfiler.collectGarbage");
    const heap = await session.send("Runtime.getHeapUsage");
    const summary = summarize(samples);
    const { fps, ms, update, draw, calls, triangles } = summary;
    console.log(
      name,
      fps.toFixed(1),
      "fps · median/p95/max",
      [ms.median, ms.p95, ms.max!].map((n) => n.toFixed(2)).join("/"),
      "ms · update",
      update.median.toFixed(2),
      "draw",
      draw.median.toFixed(2),
      "GPU",
      summary.gpu?.median.toFixed(2) ?? "—",
      "·",
      calls.median,
      "calls",
      triangles.median,
      "triangles",
    );
    await Bun.write(
      `${folder}/${name}.json`,
      JSON.stringify({
        device,
        version: browser.version(),
        uncapped,
        slowdown,
        gpu,
        season,
        summary,
        heap,
        memory,
        samples,
      }),
    );
  }
  await page.close();
}

assert.notEqual(reference, process.env.BENCH ?? "profile");
const browser = await chromium.launch(browserOptions);
try {
  assert.ok(
    selected.every((name) =>
      [
        ...solo,
        ...transitions.map((pair) => pair.join("+")),
        ...pairs.map((pair) => pair.join("+")),
      ].includes(name),
    ),
  );
  await mkdir(folder, { recursive: true });
  if (values.freeze) {
    await Bun.write(`${folder}/scene.js`, script);
  }
  await run(solo.map((name) => [name]));
  await run(pairs);
  for (const routes of transitions) {
    if (selected.includes(routes.join("+"))) {
      await run([routes]);
    }
  }
} finally {
  await browser.close();
}
