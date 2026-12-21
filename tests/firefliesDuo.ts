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
const context = right.locator("#context");
const objective = right.locator("#objective");

async function advance(frames: number) {
  for (let i = 0; i < frames; i++) {
    await clock.fastForward(80);
  }
}

async function startTogether() {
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
  assert.equal(await left.locator("#name").textContent(), "Мира");
  assert.equal(await right.locator("#name").textContent(), "Лина");
}

async function choose(action: string) {
  const button = right.locator('#paper [data-action="' + action + '"]');
  assert.ok(await button.isVisible(), "Кнопка карты " + action);
  await button.evaluate((node) => (node as HTMLElement).click());
  await advance(5);
}

async function capture(id: string) {
  for (const view of [left, right]) {
    await view.locator("body").evaluate((node) => {
      for (const animation of node.ownerDocument.getAnimations()) {
        if (animation.effect?.getTiming().iterations !== Infinity) {
          animation.finish();
        }
      }
    });
  }
  const state = await right
    .locator("#place,#objective,#context")
    .allTextContents();
  console.log(id, state.join(" / "));
  await page.screenshot({
    path: "test-results/fireflies/duo-" + id + ".jpg",
    quality: 94,
  });
}

async function firstPosition() {
  return page.evaluate(() => {
    type Player = { avatar: Float32Array };
    const players = (window as Window & { winterSpellsPlayers?: Player[] })
      .winterSpellsPlayers;
    if (!players) {
      throw new Error("Не запущена совместная игра");
    }
    return { x: players[0].avatar[0], z: players[0].avatar[2] };
  });
}

try {
  await startTogether();
  const before = await firstPosition();
  await keyboard.press("KeyO");
  await advance(5);
  await choose("atlas-castle");
  await capture("map");
  await choose("fireflies");
  await keyboard.down("KeyL");
  await advance(200);
  await keyboard.up("KeyL");
  await advance(8);
  await capture("start");
  assert.equal(await right.locator("#place").textContent(), "Сад светлячков");
  assert.match(await objective.innerText(), /0 из 5/);
  for (let i = 1; i <= 5; i++) {
    assert.match(await context.innerText(), /Enter\s+Поймать светлячка/);
    await keyboard.press("Enter");
    await advance(10);
    if (i < 5) {
      assert.ok((await objective.innerText()).includes(i + " из 5"));
    }
  }
  // Give the last blossom and the arch time to unfold.
  await advance(15);
  await capture("rainbow");
  assert.equal(
    await right.locator("#questTitle").innerText(),
    "Радуга зажглась!",
  );
  assert.match(await objective.innerText(), /Все 5 цветов раскрылись/);
  assert.match(await context.innerText(), /Enter\s+Ещё раз/);
  assert.ok(await left.locator("#modal").isHidden());
  assert.equal(await left.locator("#place").textContent(), "Двор замка");
  const after = await firstPosition();
  assert.ok(Math.hypot(after.x - before.x, after.z - before.z) < 0.02);

  // Replaying on the right must work even while the left player walks.
  await keyboard.down("KeyW");
  await keyboard.press("Enter");
  await advance(10);
  await keyboard.up("KeyW");
  assert.match(await objective.innerText(), /0 из 5/);
  assert.ok((await firstPosition()).z < before.z - 1);
  await keyboard.press("Enter");
  await advance(11);
  await capture("again");
  assert.match(await objective.innerText(), /1 из 5/);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
