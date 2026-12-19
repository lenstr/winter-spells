import { strict as assert } from "node:assert";
import { chromium } from "playwright-core";
import {
  distance,
  floorHeight,
  pathways,
  siteIds,
  sites,
  type Point,
} from "../src/land";
import { chromePath } from "./browser";

// The scenery and character modules initialise canvas textures on import. Load their real
// collision tables offline, without building the game or starting a renderer.
async function loadObstacles() {
  const browser = await chromium.launch({ executablePath: chromePath() });
  try {
    const page = await browser.newPage({ offline: true });
    async function readBlocks(entry: string, name: string) {
      const build = await Bun.build({
        entrypoints: [entry],
        target: "browser",
        format: "esm",
        minify: true,
        define: { STONE_TEXTURE: '""' },
      });
      if (!build.success) {
        throw new AggregateError(build.logs, entry);
      }
      const source = await build.outputs[0].text();
      const blocks: number[][] = await page.evaluate(
        async ({ source, name }) => {
          const file = new Blob([source], { type: "text/javascript" });
          const scenery = await import(URL.createObjectURL(file));
          return scenery[name];
        },
        { source, name },
      );
      assert.ok(blocks.length > 0, name);
      return blocks;
    }
    const outsideBlocks = await readBlocks("src/grounds.ts", "outsideBlocks");
    const estateBlocks = await readBlocks("src/estate.ts", "estateBlocks");
    const speakerBlocks = await readBlocks("src/people.ts", "speakerBlocks");
    return [...outsideBlocks, ...estateBlocks, ...speakerBlocks];
  } finally {
    await browser.close();
  }
}

const obstacles = await loadObstacles();
const paths = pathways(obstacles);
let checked = 0;
assert.ok(siteIds.length >= 12);
for (const from of siteIds) {
  for (const to of siteIds) {
    if (from === to) {
      continue;
    }
    const label = `${from} → ${to}`;
    const route = paths.route(sites[from], sites[to]);
    const goal = route.at(-1);
    assert.ok(
      goal && distance(goal, sites[to]) < 0.001,
      `${label}: цель недоступна`,
    );
    let start: Point = sites[from];
    for (const end of route) {
      // Check the whole segment at 1 cm intervals, including both endpoints.
      const steps = Math.max(1, Math.ceil(distance(start, end) / 0.01));
      let height = floorHeight(start.x, start.z);
      for (let i = 0; i <= steps; i++) {
        const x = start.x + (end.x - start.x) * (i / steps);
        const z = start.z + (end.z - start.z) * (i / steps);
        const nextHeight = floorHeight(x, z);
        if (!paths.free(x, z) || Math.abs(nextHeight - height) > 0.01) {
          assert.fail(`${label}: препятствие или обрыв в (${x}, ${z})`);
        }
        height = nextHeight;
      }
      start = end;
    }
    checked++;
  }
}
console.log(
  `Проверено маршрутов: ${checked}, препятствий: ${obstacles.length}`,
);
