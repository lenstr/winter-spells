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
    for (let step = 0; step < 105; step++) {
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

async function stages() {
  const saves = await page.evaluate(() =>
    ["winter-spells.v1", "winter-spells.second.v1"].map((key) =>
      localStorage.getItem(key),
    ),
  );
  return saves.map((record) => loadSave(record).rescue);
}

async function secondPlayerRescue() {
  const [waiting] = await poses();
  await keyboard.press("Enter");
  await advance(21);
  await approach(right, "Нерей");
  await keyboard.press("Enter");
  await advance(10);
  for (const action of ["reef-bracelet", "reef-accept"]) {
    const option = right.locator(`#friend-story [data-action="${action}"]`);
    assert.ok(await option.isVisible(), action);
    await keyboard.press("Enter");
    await advance(7);
  }
  assert.deepEqual(await stages(), [undefined, "crabs"]);
  const battle = right.locator("#reef-battle");
  await keyboard.down("KeyL");
  try {
    for (let i = 0; i < 36 && (await battle.isHidden()); i++) {
      await advance(4);
    }
  } finally {
    await keyboard.up("KeyL");
  }
  await advance(8);
  assert.ok(
    await battle.isVisible(),
    "L должна довести второго игрока до крабов",
  );
  assert.equal(await battle.getAttribute("data-wave"), "crabs");
  const [idle, diver] = await poses();
  assert.equal(idle.x, waiting.x);
  assert.equal(idle.z, waiting.z);
  assert.ok(diver.z < -43 && diver.y < -4);
  const enemies = battle.locator(".reef-enemies i:not(.spent)");
  assert.equal(await enemies.count(), 6);
  await keyboard.down("KeyW");
  await keyboard.press("Enter");
  await advance(8);
  await keyboard.up("KeyW");
  assert.ok(await battle.isVisible());
  assert.equal(await enemies.count(), 6);
  assert.ok(await left.locator("#reef-battle").isHidden());
  const [moving, fighting] = await poses();
  assert.ok(moving.z < waiting.z - 1);
  assert.ok(fighting.z < -43 && fighting.y < -4);
  await capture("crabs");
  const retreat = await battle
    .getByRole("button", { name: "Отступить" })
    .boundingBox();
  assert.ok(retreat);
  await page.mouse.click(
    retreat.x + retreat.width / 2,
    retreat.y + retreat.height / 2,
  );
  await advance(10);
  assert.ok(await battle.isHidden());
  const [first, second] = await poses();
  assert.ok(first.z > 15 && first.y < -4);
  assert.ok(second.z > fighting.z + 2 && second.z < -39 && second.y < -4);
  assert.match(await right.locator("#context").innerText(), /Всплыть/);
  assert.deepEqual(await stages(), [undefined, "crabs"]);
  await capture("retreat");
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
  await secondPlayerRescue();
  assert.deepEqual(errors, []);
  console.log(
    "Игра вдвоём · встреча под водой, беседа с Лирой, раздельное всплытие и бой второго игрока",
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
