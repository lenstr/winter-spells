import { strict as assert } from "node:assert";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { launchBrowser } from "./browser";

const { values, positionals } = parseArgs({
  args: process.argv.slice(2),
  allowPositionals: true,
  options: { allocations: { type: "boolean" } },
});
const builds = positionals.length ? positionals : ["dist/WinterSpells.html"];
const samples = Number(process.env.SAMPLES ?? 3);
const rate = Number(process.env.CPU ?? 1);
assert.ok(Number.isInteger(samples) && samples > 0);
assert.ok(Number.isFinite(rate) && rate >= 1);

type View = Window & { readyAt?: number };

// Keep the timestamp from each view. Polling for a transient CSS class
// after navigation can miss the first player's frame while the second loads.
function markReady() {
  const observer = new MutationObserver(() => {
    if (document.querySelector("#loading.ready")) {
      (window as View).readyAt = performance.timeOrigin + performance.now();
      observer.disconnect();
    }
  });
  observer.observe(document, {
    attributes: true,
    subtree: true,
    attributeFilter: ["class"],
  });
}

async function startup(path: string, split: boolean) {
  const browser = await launchBrowser("chromium");
  try {
    const page = await browser.newPage({
      offline: true,
      viewport: { width: 1280, height: 720 },
    });
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const session = await page.context().newCDPSession(page);
    await session.send("Emulation.setCPUThrottlingRate", { rate });
    await page.addInitScript(markReady);
    if (values.allocations) {
      await session.send("HeapProfiler.startSampling", {
        samplingInterval: 16384,
        includeObjectsCollectedByMajorGC: true,
        includeObjectsCollectedByMinorGC: true,
      });
    }
    const url = pathToFileURL(resolve(path));
    if (split) {
      url.hash = "duo";
    }
    await page.goto(url.href, {
      waitUntil: "domcontentloaded",
      timeout: 120000,
    });
    const ready = await page.waitForFunction(
      (duo) => {
        if (duo && window.frames.length !== 2) {
          return;
        }
        const views: View[] = duo
          ? [window.frames[0], window.frames[1]]
          : [window];
        if (views.every((view) => view?.readyAt)) {
          return (
            Math.max(...views.map((view) => view.readyAt!)) -
            performance.timeOrigin
          );
        }
      },
      split,
      { polling: 50, timeout: 120000 },
    );
    const readyMs = await ready.jsonValue();
    assert.ok(readyMs && readyMs > 0);
    assert.deepEqual(errors, []);
    let allocatedBytes: number | undefined;
    if (values.allocations) {
      const { profile } = await session.send("HeapProfiler.stopSampling");
      const nodes = [profile.head];
      allocatedBytes = 0;
      while (nodes.length) {
        const node = nodes.pop()!;
        allocatedBytes += node.selfSize;
        nodes.push(...node.children);
      }
    }
    await session.send("HeapProfiler.collectGarbage");
    const heap = await session.send("Runtime.getHeapUsage");
    return { path, split, readyMs, allocatedBytes, heap };
  } finally {
    await browser.close();
  }
}

const results = [];
for (let run = 0; run < samples; run++) {
  const order = run % 2 ? [...builds].reverse() : builds;
  for (const path of order) {
    for (const split of [false, true]) {
      const result = await startup(path, split);
      results.push({ run, ...result });
      const mode = split ? "двое" : "один";
      const unit =
        result.allocatedBytes === undefined
          ? Math.round(result.readyMs) + " мс"
          : Math.round(result.allocatedBytes / 1048576) + " МиБ выделено";
      console.log(path, mode, run + 1, unit);
    }
  }
}
const folder = "test-results/" + (process.env.BENCH ?? "profile");
const name = values.allocations ? "allocations" : "startup";
await Bun.write(`${folder}/${name}.json`, JSON.stringify({ rate, results }));
