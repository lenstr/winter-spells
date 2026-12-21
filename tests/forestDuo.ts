import { strict as assert } from "node:assert";
import { rivals } from "../src/estate/rivals";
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
const duel = right.locator("#forestDuel");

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

async function positions() {
  return page.evaluate(() => {
    type Player = { avatar: Float32Array };
    const players = (window as Window & { winterSpellsPlayers?: Player[] })
      .winterSpellsPlayers;
    if (!players) {
      throw new Error("Не запущена совместная игра");
    }
    return players.map(({ avatar }) => ({ x: avatar[0], z: avatar[2] }));
  });
}

// The map leaves Lina looking west, so ArrowUp decreases X. Read her
// position from the pose sent to Mira instead of moving a test camera.
async function walkTo(axis: "x" | "z", goal: number, ...keys: string[]) {
  const [, from] = await positions();
  const sign = Math.sign(goal - from[axis]);
  for (const key of keys) {
    await keyboard.down(key);
  }
  for (let i = 0; i < 80; i++) {
    await advance(1);
    const [, here] = await positions();
    if ((goal - here[axis]) * sign < 0.53) {
      break;
    }
  }
  for (const key of keys) {
    await keyboard.up(key);
  }
  await advance(5);
  const [, at] = await positions();
  assert.ok(Math.abs(at[axis] - goal) < 0.8, "Преграда на лесной тропе");
}

async function findRaven() {
  await keyboard.press("KeyO");
  await advance(5);
  const pin = right.locator('[data-action="forest"]');
  assert.ok(await pin.isVisible());
  await pin.evaluate((button: HTMLElement) => button.click());
  await advance(5);
  await keyboard.down("KeyL");
  const compass = right.locator("#routeCompass");
  for (let i = 0; i < 26 && (await compass.isVisible()); i++) {
    await advance(20);
  }
  await keyboard.up("KeyL");
  await advance(8);
  assert.ok(await compass.isHidden());
  const [, gate] = await positions();
  assert.ok(Math.hypot(gate.x + 11, gate.z - 247) < 1);

  // Follow the bend past Yar, then take the right fork to the north loop.
  await walkTo("x", -26, "ArrowUp");
  await walkTo("z", 253, "ArrowLeft", "ArrowUp");
  await walkTo("x", -37, "ArrowUp");
  await walkTo("z", 239, "ArrowRight");
  await walkTo("z", 228, "ArrowUp", "ArrowRight");
  await walkTo("x", -55, "ArrowUp");
  assert.match(
    await right.locator("#context").innerText(),
    /Поговорить · Ворон/,
  );
}

async function waitForPhase(expected: string) {
  const view = page.frame({ name: "winter-second" });
  assert.ok(view);
  for (let frame = 0; frame < 60; frame += 2) {
    const phase = await view.evaluate(() => {
      const panel = document.getElementById("forestDuel");
      return panel && !panel.hidden ? panel.dataset.phase : null;
    });
    if (phase === expected) {
      return;
    }
    await advance(2);
  }
  assert.fail(
    "Ожидалась фаза " + expected + ". На экране " + (await duel.innerText()),
  );
}

async function talk() {
  await keyboard.press("Enter");
  await advance(9);
  await waitForPhase("choice");
  assert.ok(await left.locator("#forestDuel").isHidden());
  assert.ok(await left.locator("#hud").isVisible());
  const stay = duel.locator('[data-answer="stay"]');
  const leave = duel.locator('[data-answer="leave"]');
  assert.match(await stay.innerText(), /Я не уйду/);
  assert.match(await leave.innerText(), /Хорошо, я ухожу/);
}

async function capture(id: string) {
  await page.screenshot({
    path: "test-results/forest/duo-" + id + ".jpg",
    quality: 94,
  });
}

async function savedWins() {
  return page.evaluate(() => {
    return ["winter-spells.v1", "winter-spells.second.v1"].map((key) => {
      const progress = JSON.parse(localStorage.getItem(key) ?? "{}");
      return progress.duels;
    });
  });
}

try {
  await startTogether();
  await findRaven();
  const [start] = await positions();
  await talk();
  assert.ok((await duel.innerText()).includes(rivals[0].warning));
  await capture("choice");
  await keyboard.press("ArrowRight");
  await keyboard.press("Enter");
  await advance(8);
  assert.ok(await duel.isHidden());
  assert.ok(
    (await right.locator("#message").innerText()).includes(rivals[0].farewell),
  );
  assert.deepEqual(await savedWins(), [[], []]);

  await talk();
  await keyboard.press("Enter");
  await waitForPhase("attack");
  await keyboard.down("KeyW");
  await advance(10);
  await keyboard.up("KeyW");
  assert.ok(
    (await positions())[0].z < start.z - 1,
    "Мира может идти во время дуэли Лины",
  );
  await capture("attack");
  for (let round = 0; round < 3; round++) {
    if (round > 0) {
      await waitForPhase("attack");
      await advance(8);
    }
    await keyboard.press("Backspace");
    await waitForPhase("counter");
    await advance(4);
    if (!round) {
      await capture("counter");
    }
  }
  await waitForPhase("won");
  await advance(8);
  assert.ok((await duel.innerText()).includes(rivals[0].yield));
  await capture("won");
  assert.deepEqual(await savedWins(), [[], [0]]);
  await keyboard.press("Enter");
  await advance(8);
  assert.ok(await duel.isHidden());
  assert.ok(await right.locator("#hud").isVisible());

  await talk();
  assert.ok((await duel.innerText()).includes(rivals[0].rematch));
  await keyboard.press("Enter");
  await waitForPhase("attack");
  await keyboard.press("KeyH");
  await advance(10);
  assert.ok(await duel.isHidden());
  assert.deepEqual(await savedWins(), [[], [0]]);
  await keyboard.down("ArrowDown");
  await advance(14);
  await keyboard.up("ArrowDown");
  assert.ok((await positions())[1].x > -53, "Лина может покинуть поляну");
  assert.deepEqual(errors, []);
  console.log(
    "Ворон · мирный ответ, три отражения, победа и выход из повторной дуэли",
  );
} finally {
  await browser.close();
}
