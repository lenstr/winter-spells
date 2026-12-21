import { strict as assert } from "node:assert";
import { openGame, testEngine } from "./browser";

const { page, browser, errors } = await openGame(
  1500,
  850,
  false,
  testEngine,
  true,
);
const { keyboard, clock } = page;
const left = page.frameLocator('iframe[name="winter-first"]');
const right = page.frameLocator('iframe[name="winter-second"]');
const action = right.locator("#context");

async function advance(frames: number) {
  for (let i = 0; i < frames; i++) {
    await clock.fastForward(80);
  }
}

async function walk(key: string, frames: number) {
  await keyboard.down(key);
  await advance(frames);
  await keyboard.up(key);
  await advance(5);
}

async function enter(label: RegExp) {
  assert.ok(await action.isVisible(), "Ожидалось действие " + label);
  assert.match(await action.innerText(), label);
  await keyboard.press("Enter");
  await advance(5);
}

async function capture(id: string) {
  for (const view of [left, right]) {
    await view.locator("body").evaluate((node) => {
      for (const effect of node.ownerDocument.getAnimations()) {
        if (effect.effect?.getTiming().iterations !== Infinity) {
          effect.finish();
        }
      }
    });
  }
  await page.screenshot({
    path: "test-results/train/duo-" + id + ".jpg",
    quality: 94,
  });
  console.log(
    id,
    await left.locator("#place").textContent(),
    await right.locator("#place").textContent(),
    await action.textContent(),
  );
}

// These are the poses the game publishes to its other viewport. A hidden
// kitten is explicitly sent with scale zero, even when its pose is stale.
async function positions() {
  return page.evaluate(() => {
    type Player = { avatar: Float32Array; pet: Float32Array };
    const players = (window as Window & { winterSpellsPlayers?: Player[] })
      .winterSpellsPlayers;
    if (!players) {
      throw new Error("Не запущена совместная игра");
    }
    return players.map(({ avatar, pet }) => ({
      x: avatar[0],
      z: avatar[2],
      petScale: pet[7],
      petDistance: Math.hypot(pet[0] - avatar[0], pet[2] - avatar[2]),
    }));
  });
}

try {
  const time = new Date(2026, 8, 1, 16);
  await clock.install({ time });
  await page.locator("#joinGame").press("Enter");
  for (const view of [left, right]) {
    await view
      .locator("#loading")
      .waitFor({ state: "detached", timeout: 26000 });
    if (await view.locator("#saveHero").isVisible()) {
      await view.locator("#saveHero").click();
    }
    await view.locator("#skipSorting").waitFor({ timeout: 26000 });
  }
  await clock.pauseAt(new Date(time.getTime() + 28000));
  await keyboard.press("Escape");
  await keyboard.press("KeyH");
  await advance(45);
  await keyboard.press("Digit1");
  await keyboard.press("Enter");
  await advance(5);
  await keyboard.press("Escape");
  await keyboard.press("KeyH");
  await advance(14);
  assert.ok(await right.locator("#hud").isVisible());
  assert.equal(await right.locator("#name").textContent(), "Лина");
  const [start] = await positions();
  await keyboard.press("KeyO");
  await advance(5);
  // Move down the valley map from the courtyard to the station.
  const marker = right.locator(".pin-station:focus");
  for (let i = 0; i < 6 && !(await marker.isVisible()); i++) {
    await keyboard.press("ArrowDown");
  }
  assert.ok(await marker.isVisible(), "Не удалось выбрать станцию стрелками");
  await keyboard.press("Enter");
  await advance(5);
  await walk("KeyL", 275);
  await capture("station");
  await enter(/Открыть дверь станции/);
  await walk("KeyL", 125);
  if ((await action.innerText()).includes("Дождаться")) {
    await enter(/Дождаться поезда/);
    for (
      let i = 0;
      i < 42 && !(await action.innerText()).includes("Войти");
      i++
    ) {
      await advance(5);
    }
  }
  await enter(/Войти в поезд/);
  await enter(/Сесть в купе №2/);
  await advance(16);
  await capture("choice");
  assert.ok(await right.locator("[data-action=rail-0]:focus").isVisible());
  assert.ok(await left.locator("#modal").isHidden());
  const [waiting] = await positions();
  assert.ok(Math.hypot(waiting.x - start.x, waiting.z - start.z) < 0.02);
  await keyboard.press("Enter");
  await walk("KeyW", 24);
  await capture("ride");
  const [walking, riding] = await positions();
  assert.ok(
    walking.z < start.z - 4,
    "Первый игрок может идти во время поездки второго",
  );
  assert.ok(riding.petScale > 0 && riding.petDistance < 4, "Котёнок в купе");
  assert.match(await action.innerText(), /Пропустить поездку/);
  await advance(65);
  await enter(/Выйти.*Цветогорье/);
  await advance(12);
  await capture("arrival");
  assert.equal(await right.locator("#place").textContent(), "Цветогорье");
  assert.equal(await left.locator("#place").textContent(), "Двор замка");
  const [, arrived] = await positions();
  assert.ok(
    arrived.petScale > 0 && arrived.petDistance < 4,
    "Котёнок на перроне",
  );
  await walk("ArrowUp", 19);
  await capture("square");
  const [still, exploring] = await positions();
  assert.ok(exploring.z < arrived.z - 3, "Второй игрок идёт по площади");
  assert.ok(Math.hypot(still.x - walking.x, still.z - walking.z) < 0.02);
  // Each half can plan a different route, then choose when to walk it.
  for (const [view, mapKey, stop] of [
    [left, "KeyM", "1"],
    [right, "KeyO", "home"],
  ] as const) {
    await keyboard.press(mapKey);
    await advance(5);
    for (const id of ["atlas-sky", "atlas-walk", "walk-" + stop]) {
      const button = view.locator('#paper [data-action="' + id + '"]');
      assert.ok(await button.isVisible(), "Не видна кнопка " + id);
      if (id === "walk-" + stop) {
        await capture("walk-" + stop);
      }
      await button.evaluate((element: HTMLElement) => element.click());
      await advance(5);
    }
    assert.ok(await view.locator("#routeCompass").isVisible());
  }
  await advance(20);
  const [beforeLeft, beforeRight] = await positions();
  assert.ok(Math.abs(beforeLeft.x - still.x) < 0.02);
  assert.ok(Math.abs(beforeRight.x - exploring.x) < 0.02);

  await keyboard.down("KeyG");
  await keyboard.down("KeyL");
  await advance(149);
  await keyboard.up("KeyG");
  await keyboard.up("KeyL");
  await advance(6);
  const [outward, returning] = await positions();
  await capture("two-roads");
  assert.ok(outward.x > 70 && returning.x < 1148, "Оба игрока вышли на тропу");
  assert.ok(outward.petDistance < 8 && returning.petDistance < 8);
  assert.equal(await left.locator("#questTitle").innerText(), "Лунная Гавань");
  assert.equal(await right.locator("#questTitle").innerText(), "Двор замка");
  await walk("ArrowRight", 12);
  const [paused, resumed] = await positions();
  assert.ok(Math.hypot(paused.x - outward.x, paused.z - outward.z) < 0.05);
  assert.ok(Math.hypot(resumed.x - returning.x, resumed.z - returning.z) > 1);
  assert.ok(await right.locator("#routeCompass").isVisible());
  // Both riders can stop and take off independently in the countryside,
  // with the other journey well outside the first player's visible tiles.
  await keyboard.press("KeyB");
  await keyboard.press("KeyN");
  await advance(54);
  for (const view of [left, right]) {
    assert.match(
      await view.locator("#context").innerText(),
      /Сесть поблизости/,
    );
  }
  await keyboard.press("KeyN");
  await advance(8);
  assert.match(await left.locator("#context").innerText(), /Сесть поблизости/);
  await keyboard.press("KeyB");
  await advance(103);
  await capture("two-clearings");
  const landed = await positions();
  for (const [i, before] of [paused, resumed].entries()) {
    const after = landed[i];
    assert.ok(
      Math.hypot(after.x - before.x, after.z - before.z) < 28,
      "Посадка рядом с тропой",
    );
    assert.ok(
      after.petScale > 0 && after.petDistance < 5,
      "Питомец вернулся после посадки",
    );
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
