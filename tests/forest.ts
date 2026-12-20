import { strict as assert } from "node:assert";
import { rivals } from "../src/estate/rivals";
import { sites } from "../src/land";
import { openGame } from "./browser";

const { page, browser, errors } = await openGame(1280, 720, true);
const { keyboard, clock } = page;
const panel = page.locator("#forestDuel");
const frameMs = 80;

async function advance(count: number) {
  for (let i = 0; i < count; i++) {
    await clock.fastForward(frameMs);
  }
}

async function shot(name: string) {
  await page.screenshot({
    path: "test-results/forest/" + name + ".jpg",
    quality: 93,
  });
}

async function phase(name: string) {
  for (let i = 0; i < 65; i++) {
    if ((await panel.getAttribute("data-phase")) === name) {
      return;
    }
    await advance(1);
  }
  assert.fail(name + " · " + (await panel.innerText()));
}

async function press(answer: string) {
  const button = panel.locator('[data-answer="' + answer + '"]');
  const box = await button.boundingBox();
  assert.ok(box);
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
}

async function enterForest() {
  const time = new Date(2026, 8, 1, 16);
  await clock.install({ time });
  await clock.pauseAt(new Date(time.getTime() + 5000));
  await page.reload();
  await page.locator("#loading.ready").waitFor({ state: "attached" });
  await advance(12);
  await keyboard.press("KeyM");
  await page
    .locator('[data-action="forest"]')
    .evaluate((button: HTMLElement) => button.click());
  await advance(5);
  await keyboard.down("KeyG");
  const compass = page.locator("#routeCompass");
  for (let i = 0; i < 55 && (await compass.isVisible()); i++) {
    await advance(10);
  }
  await keyboard.up("KeyG");
  await advance(8);
  assert.ok(await compass.isHidden());
}

// After following the compass to the gate, W is west and A is south.
// Travel in fixed time steps so the same keys work on slow machines.
const here = { x: sites.forest.x, z: sites.forest.z };
async function walk(x: number, z: number) {
  const step = (4.12 * frameMs) / 1000;
  const dx = Math.sign(x - here.x);
  const dz = Math.sign(z - here.z);
  const horizontal = dx < 0 ? "KeyW" : "KeyS";
  const vertical = dz < 0 ? "KeyD" : "KeyA";
  const diagonal = Math.min(Math.abs(x - here.x), Math.abs(z - here.z));
  const both = Math.round((diagonal * Math.SQRT2) / step);
  const side = (both * step) / Math.SQRT2;
  const alongX = Math.round((Math.abs(x - here.x) - side) / step);
  const alongZ = Math.round((Math.abs(z - here.z) - side) / step);
  if (both || alongX) {
    await keyboard.down(horizontal);
  }
  if (both || alongZ) {
    await keyboard.down(vertical);
  }
  await advance(both);
  if (alongX === 0) {
    await keyboard.up(horizontal);
  }
  if (alongZ === 0) {
    await keyboard.up(vertical);
  }
  await advance(Math.max(alongX, alongZ));
  await keyboard.up(horizontal);
  await keyboard.up(vertical);
  await advance(4);
  here.x += dx * (alongX * step + side);
  here.z += dz * (alongZ * step + side);
}

async function challenge(index: number) {
  const rival = rivals[index];
  const context = page.locator("#context");
  assert.ok(
    (await context.innerText()).includes(rival.name),
    await context.innerText(),
  );
  await keyboard.press("KeyF");
  await advance(11);
  await phase("choice");
  assert.ok((await panel.textContent())?.includes(rival.warning));
  await shot(rival.name + "-choice");
  await press("stay");
  await phase("charge");
}

async function win(index: number) {
  const rival = rivals[index];
  for (let i = 0; i < 3; i++) {
    await phase("attack");
    await advance(7);
    if (!i) {
      await shot(rival.name + "-attack");
      await press("cast");
    } else {
      await keyboard.press("KeyC");
    }
    await phase("counter");
    await advance(5);
    if (i === 0) {
      await shot(rival.name + "-counter");
    }
  }
  await phase("won");
  await advance(14);
  assert.ok((await panel.textContent())?.includes(rival.yield));
  await shot(rival.name + "-won");
  await press("done");
  await advance(8);
  assert.ok(await panel.isHidden());
  console.log("Победа · " + rival.name);
}

try {
  await enterForest();
  await walk(-26, 247);
  await walk(-32, 253);
  await walk(-37, 253);
  await walk(-46, 262);
  await walk(-46, 267);
  await walk(-35, 278);
  await walk(-35, 283);
  await challenge(1);
  for (let i = 0; i < 3; i++) {
    await phase("attack");
    await phase("hurt");
  }
  await phase("lost");
  await shot("retry");
  await press("retry");
  await win(1);

  await walk(-35, 278);
  await walk(-46, 267);
  await walk(-46, 262);
  await walk(-37, 253);
  await walk(-37, 239);
  await walk(-48, 228);
  await walk(-55, 228);
  await page.setViewportSize({ width: 390, height: 844 });
  await advance(10);
  await challenge(0);
  await win(0);

  await walk(-68, 228);
  await walk(-72, 232);
  await walk(-76, 234);
  await walk(-86, 244);
  await walk(-92, 250);
  await walk(-92, 262);
  await page.setViewportSize({ width: 844, height: 390 });
  await advance(10);
  await challenge(2);
  await win(2);
  const wins = await page.evaluate(
    () => JSON.parse(localStorage.getItem("winter-spells.v1")!).duels,
  );
  assert.deepEqual(wins, [1, 0, 2]);
  assert.deepEqual(errors, []);
} catch (error) {
  await shot("last-frame");
  throw error;
} finally {
  await browser.close();
}
