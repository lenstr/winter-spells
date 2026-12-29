// Run the supplied game's own world benchmark without writing to that checkout.
// All measurements, pictures and the instrumented entry point belong here.
import { strict as assert } from "node:assert";
import { mkdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import type { CDPSession, Page } from "playwright-core";
import { launch } from "./browser";
import { sourceFixture } from "./source";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    output: { type: "string", default: "build/original" },
    frames: { type: "string", default: "360" },
    startup: { type: "boolean" },
    season: { type: "string", default: "autumn" },
  },
});
const folder = resolve(values.output);
const count = Number(values.frames);
assert.ok(Number.isInteger(count) && count > 0);
assert.ok(["winter", "spring", "summer", "autumn"].includes(values.season));
const original = resolve(process.env.WINTER_SOURCE ?? "../winter-spells");
const size = { width: 1366, height: 768 };
const warm = 65;
const groups: string[][] = [
  ["yard", "hall", "bells", "lake", "forest", "harbour", "reef", "flight"],
  [
    "yard+yard",
    "gate+forest",
    "hall+yard",
    "lake+bells",
    "forest+harbour",
    "reef+hall",
    "flight+flight",
  ],
];

interface Sample {
  calls: number;
  triangles: number;
  update: number;
  draw: number;
  x: number;
  y: number;
  z: number;
}

interface Benchmark {
  adapter: string;
  size: number[];
  start(name: string): void;
  step(): Sample;
  flying(): boolean;
  submerged(): boolean;
  memory(): { geometries: number; textures: number };
}

type Surface = Window & {
  readyAt?: number;
  profileScene: Promise<Benchmark>;
};

async function memory(session: CDPSession) {
  const { processInfo } = await session.send("SystemInfo.getProcessInfo");
  const renderers = processInfo.filter((row) => row.type === "renderer");
  return Math.max(
    0,
    ...renderers.map((row) => {
      const reading = Bun.spawnSync(["ps", "-o", "rss=", "-p", String(row.id)]);
      return Number(reading.stdout.toString().trim());
    }),
  );
}

// Use the original first-interactive marker, never the download time of
// the injected benchmark script or the arrival of the first sky texture.
async function startup(people: number) {
  const browser = await launch();
  try {
    const page = await browser.newPage({ offline: true, viewport: size });
    const errors = listen(page);
    const session = await browser.newBrowserCDPSession();
    const url = pathToFileURL(join(original, "dist/WinterSpells.html"));
    if (people === 2) url.hash = "duo";
    await page.addInitScript(() => {
      const observer = new MutationObserver(() => {
        if (document.querySelector("#loading.ready")) {
          (window as Surface).readyAt =
            performance.timeOrigin + performance.now();
          observer.disconnect();
        }
      });
      observer.observe(document, {
        subtree: true,
        attributes: true,
        attributeFilter: ["class"],
      });
    });
    await page.goto(url.href, {
      waitUntil: "domcontentloaded",
      timeout: 120_000,
    });
    const handle = await page.waitForFunction(
      (players) => {
        if (players === 2 && window.frames.length !== 2) return;
        const views =
          players === 1
            ? [window as Surface]
            : [window.frames[0] as Surface, window.frames[1] as Surface];
        if (!views.every((view) => view.readyAt)) return;
        return (
          Math.max(...views.map((view) => view.readyAt!)) -
          performance.timeOrigin
        );
      },
      people,
      { timeout: 120_000 },
    );
    const record = {
      people,
      ready: await handle.jsonValue(),
      rendererKiB: await memory(session),
      size,
      browser: browser.version(),
    };
    assert.deepEqual(errors, []);
    console.log("REFERENCE_START", JSON.stringify(record));
    await Bun.write(
      join(folder, "start-" + people + ".json"),
      JSON.stringify(record, null, 2),
    );
    await page.screenshot({ path: join(folder, "start-" + people + ".png") });
  } finally {
    await browser.close();
  }
}

function listen(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (line) => {
    if (
      line.type() === "error" ||
      /GL_INVALID|WebGL: INVALID|CONTEXT_LOST_WEBGL/.test(line.text())
    ) {
      errors.push(line.text().slice(0, 200));
    }
  });
  return errors;
}

function addReef(source: string) {
  const afterReset = "    world.pose(place);";
  const afterPose = "    view.setLighting(place, traveler.pos, 1);";
  const flight = "    flying: () => traveler.flight.active,";
  for (const marker of [afterReset, afterPose, flight]) {
    assert.equal(source.split(marker).length, 2, "source marker " + marker);
  }
  // The published profile has no reef route. Enter it via the same
  // amulet and dive as the UI. Leave all scene and renderer code intact.
  return (
    'import { moonPool } from "../src/friendship/dive";\n' +
    source
      .replace(
        afterReset,
        afterReset +
          `
    save.friendship = route === "reef" ? "dive" : undefined;
    traveler.setAmulet(route === "reef");`,
      )
      .replace(
        afterPose,
        `    if(route === "reef") {
      traveler.reset("yard",vec(moonPool.x,0,moonPool.z),0);
      traveler.setAmulet(true);
      for(let i=0;i<12;i++) advance(1/30);
      if(!traveler.toggleDive()) throw new Error("Cannot dive");
      for(let i=0;i<52;i++) advance(1/30);
    }
` + afterPose,
      )
      .replace(
        flight,
        flight + "\n    submerged: () => traveler.water.submerged,",
      )
  );
}

async function sample(page: Page, routes: string[]) {
  return page.evaluate(
    async ({ names, warm, count }) => {
      const scenes = await Promise.all(
        names.map(
          (_, i) => ((window.frames[i] ?? window) as Surface).profileScene,
        ),
      );
      const frame = () =>
        new Promise<number>((done) => requestAnimationFrame(done));
      const crossing = names.includes("flight");
      const start = performance.now();
      scenes.forEach((scene, i) => scene.start(names[i]));
      const prepared = performance.now() - start;
      for (let i = 0; !crossing && i < warm; i++) {
        await frame();
        for (const scene of scenes) scene.step();
      }
      await frame();
      const samples: { ms: number; views: Sample[] }[] = [];
      let before = performance.now();
      do {
        const views = scenes.map((scene) => scene.step());
        await frame();
        const now = performance.now();
        samples.push({ ms: now - before, views });
        before = now;
        if (crossing && samples.length > 2000)
          throw new Error("Flight did not end");
      } while (
        crossing
          ? scenes.some((scene) => scene.flying())
          : samples.length < count
      );
      return {
        prepared,
        samples,
        views: scenes.map((scene) => ({
          size: scene.size,
          adapter: scene.adapter,
          memory: scene.memory(),
          submerged: scene.submerged(),
        })),
      };
    },
    { names: routes, warm, count },
  );
}

async function run(people: number, names: string[], script: string) {
  const { mountScenes } = await import(join(original, "tests/motion.ts"));
  const browser = await launch();
  try {
    const destination = join(folder, "ref-" + people);
    await mkdir(destination, { recursive: true });
    const page = await browser.newPage({ viewport: size, offline: true });
    const errors = listen(page);
    const session = await browser.newBrowserCDPSession();
    const surface =
      '<body data-season="' +
      values.season +
      '" style="margin:0"><canvas></canvas><div id="hud"></div></body>';
    await mountScenes(page.mainFrame(), script, surface, people === 2);
    for (const name of names) {
      const routes = name.split("+");
      const data = await sample(page, routes);
      const rendererKiB = await memory(session);
      assert.deepEqual(errors, []);
      for (const [index, view] of data.views.entries()) {
        assert.equal(view.size[1], size.height);
        assert.equal(
          view.size[0],
          people === 1 ? size.width : (size.width - 2) / 2,
        );
        if (routes[index] === "reef")
          assert.ok(view.submerged, "remain underwater");
        if (process.platform === "darwin") assert.match(view.adapter, /metal/i);
      }
      const elapsed = data.samples
        .map((frame) => frame.ms)
        .sort((a, b) => a - b);
      const average = elapsed.reduce((sum, n) => sum + n, 0) / elapsed.length;
      const result = {
        name,
        people,
        frames: elapsed.length,
        fps: 1000 / average,
        mean_ms: average,
        p95_ms: elapsed[Math.floor(elapsed.length * 0.95)],
        p99_ms: elapsed[Math.floor(elapsed.length * 0.99)],
        worst_ms: elapsed.at(-1),
        over_20: elapsed.filter((ms) => ms > 20).length,
        over_50: elapsed.filter((ms) => ms > 50).length,
        rendererKiB,
      };
      console.log("REFERENCE_MEASURE", JSON.stringify(result));
      await Bun.write(
        join(destination, name + ".json"),
        JSON.stringify(
          {
            version: browser.version(),
            season: values.season,
            summary: result,
            ...data,
          },
          null,
          2,
        ),
      );
      await page.screenshot({ path: join(destination, name + ".png") });
    }
  } finally {
    await browser.close();
  }
}

await mkdir(folder, { recursive: true });
for (const name of positionals)
  assert.ok(groups.flat().includes(name), "Unknown route " + name);
if (values.startup) {
  for (const people of [1, 2]) await startup(people);
}
if (positionals.length || !values.startup) {
  const script = await sourceFixture("tests/profileScene.ts", addReef);
  for (const [index, group] of groups.entries()) {
    const jobs = group.filter(
      (name) => !positionals.length || positionals.includes(name),
    );
    if (jobs.length) await run(index + 1, jobs, script);
  }
}
