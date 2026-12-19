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
    await view.locator("#skipSorting").waitFor({ timeout: 26000 });
    await view
      .locator("#loading")
      .waitFor({ state: "detached", timeout: 26000 });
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
    return players.map(({ avatar }) => ({
      x: avatar[0],
      y: avatar[1],
      z: avatar[2],
    }));
  });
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
  const state = await Promise.all(
    [left, right].map((view) =>
      view.locator("#place,#questTitle,#objective,#context").allTextContents(),
    ),
  );
  console.log(id, ...state.map((values) => values.join(" / ")));
  await page.screenshot({
    path: "test-results/waterpark/duo-" + id + ".jpg",
    quality: 92,
  });
}

async function follow(keys: string[], frames: number) {
  for (const key of keys) {
    await keyboard.down(key);
  }
  try {
    await advance(frames);
  } finally {
    for (const key of keys) {
      await keyboard.up(key);
    }
  }
  await advance(5);
}

async function findPark(view: typeof right) {
  const second = view === right;
  await keyboard.press(second ? "KeyO" : "KeyM");
  await advance(5);
  const marker = view.locator(".pin-aqua:focus");
  for (let i = 0; i < 5 && !(await marker.isVisible()); i++) {
    await keyboard.press(second ? "ArrowRight" : "KeyD");
  }
  assert.ok(await marker.isVisible(), "Ожидался значок аквапарка на карте");
  await keyboard.press(second ? "Enter" : "KeyF");
  await advance(5);
  assert.ok(await view.locator("#modal").isHidden());
}

async function chooseSlide(view: typeof right, index: number) {
  const second = view === right;
  const menu = view.locator('#paper[data-view="park"]');
  assert.ok(await menu.isVisible(), "Ожидался выбор горки");
  for (let i = 0; i < index; i++) {
    await keyboard.press(second ? "ArrowDown" : "KeyS");
  }
  assert.ok(
    await menu.locator('[data-action="slide-' + index + '"]:focus').isVisible(),
  );
  await keyboard.press(second ? "Enter" : "KeyF");
  await advance(5);
  assert.ok(await view.locator("#modal").isHidden());
}

async function objective(view: typeof right) {
  return view.locator("#objective").innerText();
}

try {
  await startTogether();
  await findPark(right);
  await findPark(left);
  await follow(["KeyL", "KeyG"], 422);
  await capture("gate");
  assert.match(
    await right.locator("#context").innerText(),
    /Enter\s+Выбрать горку/,
  );
  assert.match(await left.locator("#context").innerText(), /F\s+Выбрать горку/);
  await keyboard.press("Enter");
  await advance(5);
  await chooseSlide(right, 1);
  await follow(["KeyL"], 107);
  await capture("spiral");
  assert.match(
    await right.locator("#context").innerText(),
    /Enter\s+Скатиться.*Звёздная спираль/,
  );

  // The first player can walk and open their own menu during the other ride.
  const [before, foot] = await positions();
  await keyboard.press("Enter");
  await follow(["KeyD"], 14);
  const [walking, climbing] = await positions();
  assert.ok(
    Math.hypot(walking.x - before.x, walking.z - before.z) > 2,
    "Первый игрок может двигаться",
  );
  assert.ok(climbing.y > foot.y + 2, "Второй игрок поднимается по лестнице");
  assert.match(await objective(right), /Подъём на горку/);
  await capture("walking");
  await keyboard.press("KeyM");
  await advance(5);
  await chooseSlide(left, 2);
  await keyboard.down("KeyG");
  await advance(47);
  await capture("descent");
  assert.match(await objective(right), /Держись крепче/);
  await advance(96);
  await keyboard.up("KeyG");
  await advance(5);
  await capture("first-pool");
  assert.match(await objective(right), /Плыви/);
  assert.match(
    await left.locator("#context").innerText(),
    /Скатиться.*Огненная комета/,
  );

  // Simultaneous descents must preserve each hero's own slide and pool.
  await keyboard.press("KeyO");
  await advance(5);
  await chooseSlide(right, 0);
  await follow(["KeyL"], 107);
  assert.match(
    await right.locator("#context").innerText(),
    /Скатиться.*Лазурная волна/,
  );
  await keyboard.press("KeyF");
  await keyboard.press("Enter");
  await advance(24);
  await capture("stairs");
  for (const view of [left, right]) {
    assert.match(await objective(view), /Подъём на горку/);
  }
  await advance(34);
  await capture("together");
  for (const view of [left, right]) {
    assert.match(await objective(view), /Держись крепче/);
  }
  assert.equal(
    await left.locator("#questTitle").innerText(),
    "Огненная комета",
  );
  assert.equal(
    await right.locator("#questTitle").innerText(),
    "Лазурная волна",
  );
  await advance(90);
  await capture("pools");
  for (const view of [left, right]) {
    assert.match(await objective(view), /Плыви/);
    assert.ok(await view.locator("#modal").isHidden());
  }
  const [comet, wave] = await positions();
  assert.ok(comet.x - wave.x > 24, "Игроки выплыли в разных бассейнах");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
