import { strict as assert } from "node:assert";
import type { FrameLocator } from "playwright-core";
import { firstDecember } from "../src/friendship/story";
import { loadSave } from "../src/rules";
import { openGame } from "./browser";

const { page, browser, errors } = await openGame(1440, 810);
const { clock, keyboard } = page;
const left = page.frameLocator('iframe[name="winter-first"]');
const right = page.frameLocator('iframe[name="winter-second"]');
const views = [left, right];

async function advance(count: number) {
  for (let frame = 0; frame < count; frame++) {
    await clock.fastForward(80);
  }
}

async function capture(name: string) {
  await page.screenshot({
    path: `test-results/kingdom/duo-${name}.jpg`,
    quality: 92,
  });
}

async function poses() {
  return page.evaluate(() => {
    type Slot = { avatar: Float32Array; zone: number };
    const host: Window & { winterSpellsPlayers?: Slot[] } = window;
    return (host.winterSpellsPlayers ?? []).map(({ avatar, zone }) => ({
      zone,
      x: avatar[0],
      y: avatar[1],
      z: avatar[2],
    }));
  });
}

async function meetAtPier() {
  const time = new Date(2026, 11, 1, 8);
  await clock.install({ time });
  await clock.pauseAt(new Date(time.getTime() + 5000));
  await page.evaluate(
    (profile) => {
      localStorage.setItem("winter-spells.v1", JSON.stringify(profile));
      localStorage.setItem(
        "winter-spells.second.v1",
        JSON.stringify({ ...profile, house: "star" }),
      );
      location.hash = "duo";
    },
    {
      ...loadSave(null),
      day: firstDecember,
      house: "wing",
      friendship: "dive",
    },
  );
  await page.reload();
  for (const view of views) {
    await view
      .locator("#loading.ready")
      .waitFor({ state: "attached", timeout: 26000 });
  }
  await advance(16);
  await keyboard.press("KeyM");
  await keyboard.press("KeyO");
  await advance(4);
  for (const view of views) {
    await view
      .locator("[data-action=lake]")
      .evaluate((button: HTMLElement) => button.click());
  }
  await advance(4);
  await keyboard.down("KeyG");
  await keyboard.down("KeyL");
  for (let step = 0; step < 32; step++) {
    await advance(6);
    if (
      (await left.locator("#routeCompass").isHidden()) &&
      (await right.locator("#routeCompass").isHidden())
    ) {
      break;
    }
  }
  await keyboard.up("KeyG");
  await keyboard.up("KeyL");
  await advance(7);
}

async function approach(view: FrameLocator, label: string) {
  const key = view === left ? "KeyW" : "ArrowUp";
  const prompt = view.locator("#context").filter({ hasText: label });
  await keyboard.down(key);
  try {
    for (let step = 0; step < 45; step++) {
      await advance(1);
      if (await prompt.isVisible()) {
        return;
      }
    }
    assert.fail("Не появилась подсказка «" + label + "»");
  } finally {
    await keyboard.up(key);
  }
}

async function dive(view: FrameLocator) {
  await approach(view, "Нырнуть");
  await keyboard.press(view === left ? "KeyF" : "Enter");
  await advance(21);
  assert.match(await view.locator("#context").innerText(), /Всплыть/);
}

async function separate() {
  for (const view of views) {
    assert.ok(await view.locator("#partnerName").isHidden());
  }
  const [first, second] = await poses();
  assert.notEqual(first.zone, second.zone);
}

try {
  await meetAtPier();
  await dive(right);
  await separate();
  const [ashore, submerged] = await poses();
  assert.ok(ashore.y > -0.1 && submerged.y < -4);
  assert.ok(await left.locator("#actions").isVisible());
  await capture("separate");

  // Move off the shared entry point, where coincident partners are hidden.
  await keyboard.down("ArrowRight");
  await advance(4);
  await keyboard.up("ArrowRight");
  await dive(left);
  const [first, second] = await poses();
  assert.equal(first.zone, submerged.zone);
  assert.equal(second.zone, first.zone);
  assert.ok(first.y < -4 && second.y < -4);
  assert.ok(second.x - first.x > 1);
  await capture("together");
  for (const [view, other] of [
    [left, right],
    [right, left],
  ]) {
    const label = view.locator("#partnerName");
    assert.ok(await label.isVisible());
    assert.equal(
      await label.innerText(),
      await other.locator("#name").innerText(),
    );
  }

  await approach(right, "Лира");
  await keyboard.press("Enter");
  await advance(8);
  const dialogue = right.locator("#friend-story.reef-talk");
  assert.match(await dialogue.innerText(), /Я Лира/);
  assert.ok(await dialogue.locator("[data-action=ask]").isVisible());
  assert.ok(await left.locator("#modal").isHidden());
  await capture("talk");
  await keyboard.press("Enter");
  await advance(7);
  assert.match(await dialogue.innerText(), /Амулет/);
  assert.ok(await dialogue.locator("[data-action=reef-exit]").isVisible());
  await keyboard.press("ArrowRight");
  await keyboard.press("Enter");
  await advance(24);
  await separate();
  assert.match(await right.locator("#context").innerText(), /Нырнуть/);
  assert.match(await left.locator("#context").innerText(), /Всплыть/);
  await capture("surface");
  assert.deepEqual(errors, []);
  console.log(
    "Игра вдвоём · встреча под водой, беседа с Лирой и раздельное всплытие",
  );
} catch (error) {
  await capture("failure");
  console.log(await poses());
  for (const view of views) {
    console.log(await view.locator("#hud").innerText());
  }
  throw error;
} finally {
  await browser.close();
}
