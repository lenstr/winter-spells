import { strict as assert } from "node:assert";
import { companion } from "../src/companion";
import { outings } from "../src/people/outings";
import { Stroll } from "../src/people/stroll";
import { chromium } from "playwright-core";
import {
  distance,
  floorHeight,
  pathways,
  siteIds,
  sites,
  type Point,
} from "../src/land";
import { lookouts } from "../src/stargazing";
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

// Use the very same obstacles as the player. Walk every school errand all
// the way back, including the winter route on the frozen lake.
for (const [name, outing] of Object.entries(outings)) {
  for (const stops of [outing.stops, outing.winter]) {
    if (!stops) {
      continue;
    }
    const ice = stops === outing.winter;
    const walk = new Stroll(
      stops,
      outing.speed * (ice ? 1.65 : 1),
      ice ? (_, to) => [to] : paths.route,
    );
    const visits = [...stops.slice(1), ...stops.slice(0, -1).reverse()];
    const dt = 1 / 30;
    for (let i = 0; i < 360 / dt && visits.length; i++) {
      const { x, z } = walk;
      walk.advance(dt, false);
      assert.ok(paths.free(walk.x, walk.z), name + " встретил препятствие");
      assert.ok(
        Math.abs(floorHeight(x, z) - floorHeight(walk.x, walk.z)) < 0.09,
        name + " у обрыва",
      );
      if (distance(walk, visits[0]) < 0.001) {
        assert.equal(walk.line, visits[0].line);
        visits.shift();
      }
    }
    assert.equal(visits.length, 0, name + " не прошёл весь маршрут");
  }
}
let checked = 0;
let furthest = 0;
let leftBehind = 0;
const cub = companion(paths);
function checkFox(route: Point[], origin: Point, label: string) {
  const dt = 1 / 25;
  const fox = { x: origin.x, z: origin.z };
  let yaw = 0;
  let previous: Point = origin;
  cub.reset(fox, origin, yaw);
  function checkStep(position: Point) {
    const from = { ...fox };
    cub.follow(fox, position, yaw, dt);
    assert.ok(distance(from, fox) <= 11.901 * dt, label + " · рывок");
    assert.ok(
      paths.free(fox.x, fox.z),
      label + " · препятствие на пути лисёнка",
    );
    furthest = Math.max(furthest, distance(fox, position));
  }
  for (const end of route) {
    const steps = Math.max(1, Math.ceil(distance(previous, end) / (8.5 * dt)));
    yaw = Math.atan2(previous.x - end.x, previous.z - end.z);
    for (let i = 1; i <= steps; i++) {
      const x = previous.x + (end.x - previous.x) * (i / steps);
      const z = previous.z + (end.z - previous.z) * (i / steps);
      checkStep({ x, z });
    }
    previous = end;
  }
  for (let i = 0; i < 60; i++) {
    checkStep(previous);
  }
  leftBehind = Math.max(leftBehind, distance(fox, previous));
  assert.ok(
    distance(fox, previous) < 2.78,
    label + " · лисёнок отстал · " + distance(fox, previous),
  );
}
assert.ok(siteIds.length >= 12);
const destinations = new Map<string, Point>(
  siteIds.map((id) => [id, sites[id]]),
);
lookouts.forEach((point, i) => destinations.set("star" + i, point));
destinations.set("farMeadow", { x: 66, z: 178 });
destinations.set("millInside", { x: 53, z: -24.68 });
for (const [from, origin] of destinations) {
  for (const [to, stop] of destinations) {
    if (from === to) {
      continue;
    }
    const label = `${from} → ${to}`;
    const route = paths.route(origin, stop);
    const goal = route.at(-1);
    assert.ok(
      goal && distance(goal, stop) < 0.001,
      `${label}: цель недоступна`,
    );
    let start: Point = origin;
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
    checkFox(route, origin, label);
    checked++;
  }
}
assert.ok(furthest < 5.3, "Лисёнок слишком далеко отстаёт на ходу");
console.log(
  `Расстояние до лисёнка на ходу ${furthest.toFixed(2)}, после остановки ${leftBehind.toFixed(2)} м`,
);
console.log(
  `Проверено маршрутов: ${checked}, препятствий: ${obstacles.length}`,
);
