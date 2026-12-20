import { strict as assert } from "node:assert";
import { loadSave } from "../src/rules";
import { openGame } from "./browser";

const { page, browser, errors } = await openGame(1280, 720);
const { keyboard, clock } = page;
const context = page.locator("#context");
const compass = page.locator("#routeCompass");
const place = page.locator("#place");
const title = page.locator("#questTitle");
const broom = page.locator("#broom");
const lower = page.locator("#lower");

async function advance(frames: number) {
  for (let i = 0; i < frames; i++) {
    await clock.fastForward(80);
  }
}

async function hold(key: string, frames: number) {
  await keyboard.down(key);
  await advance(frames);
  await keyboard.up(key);
  await advance(5);
}

async function capture(label: string) {
  for (const frame of page.frames()) {
    await frame.evaluate(() => {
      for (const animation of document.getAnimations()) {
        if (animation.effect?.getTiming().iterations !== Infinity) {
          animation.finish();
        }
      }
    });
  }
  await page.screenshot({
    path: "test-results/brooms/" + label + ".jpg",
    quality: 94,
  });
  for (const frame of page.frames()) {
    const status = await frame
      .locator("#place,#questTitle,#objective,#context")
      .allTextContents();
    if (status.length) {
      console.log(label, frame.name(), status.join(" / "));
    }
  }
}

async function savedGame() {
  const raw = await page.evaluate(() =>
    localStorage.getItem("winter-spells.v1"),
  );
  return loadSave(raw);
}

async function reload() {
  await page.reload();
  await page.locator("#loading.ready").waitFor({ state: "attached" });
  await advance(12);
}

async function choose(action: string) {
  const button = page.locator('#paper [data-action="' + action + '"]');
  assert.ok(await button.isVisible(), action);
  await button.evaluate((element: HTMLElement) => element.click());
  await advance(5);
}

async function follow() {
  assert.ok(await compass.isVisible());
  await keyboard.down("KeyG");
  for (let i = 0; i < 50 && (await compass.isVisible()); i++) {
    await advance(10);
  }
  await keyboard.up("KeyG");
  await advance(6);
  assert.ok(await compass.isHidden());
}

async function collectBroom() {
  await keyboard.press("Escape");
  await choose("book");
  await follow();
  assert.match(await context.innerText(), /Златокрыл/);
  await keyboard.press("KeyF");
  await advance(20);

  // The door opens onto a straight path from the book to the bedroom.
  // Stop in the aisle before the footboards, then turn to face the cabinet.
  await hold("KeyW", 54);
  assert.equal(await place.textContent(), "Спальня девочек");
  await hold("KeyA", 8);
  await hold("KeyQ", 10);
  await capture("cabinet");
  assert.match(await context.innerText(), /Взять метлу/);
  await keyboard.press("KeyF");
  await advance(6);
  const save = await savedGame();
  assert.equal(save.broom, true);
  assert.equal(save.beds, undefined);
  assert.match(await title.innerText(), /Квиддич/);
  await follow();
}

async function height() {
  const label = await page.locator("#objective").innerText();
  const match = label.match(/Высота · (\d+) м/);
  assert.ok(match, label);
  return Number(match[1]);
}

async function courtyard() {
  assert.equal(await place.innerText(), "Двор замка");
  assert.ok(await broom.isVisible());
  await keyboard.press("KeyX");
  await advance(30);
  assert.match(await title.innerText(), /Метла · учебная/);
  assert.ok((await height()) > 0);
  assert.equal(await broom.getAttribute("aria-label"), "Приземлиться");
  await capture("yard");
  await broom.evaluate((button: HTMLElement) => button.click());
  await advance(45);
  assert.ok(await lower.isHidden());
  assert.equal(await place.innerText(), "Двор замка");
  assert.equal((await savedGame()).broom, undefined);
}

async function practice(own: boolean) {
  const kind = own ? "house" : "training";
  await capture(kind + "-entry");
  assert.match(await place.innerText(), /Квиддич/);
  assert.match(await context.innerText(), /метл/i);
  await keyboard.press("KeyF");
  await advance(30);
  assert.match(
    await title.innerText(),
    own ? /Метла · Златокрыл/ : /Метла · учебная/,
  );
  assert.ok(await lower.isVisible());
  const initial = await height();
  assert.ok(initial > 0);
  // The shorter run stops over the first support. Landing must move
  // clear of the pole before returning control to the walking player.
  await hold("KeyW", own ? 18 : 9);
  await hold("Space", 10);
  const raised = await height();
  assert.ok(raised > initial);
  await capture(kind + "-flight");
  await hold("KeyC", 10);
  assert.ok((await height()) < raised);
  if (own) {
    await keyboard.down("ShiftLeft");
    await hold("KeyW", 38);
    await keyboard.up("ShiftLeft");
    assert.equal(await place.innerText(), "За виадуком");
    assert.ok((await height()) > initial);
    await capture("outside");
  }
  await keyboard.press("KeyF");
  await advance(45);
  assert.ok(await lower.isHidden());
  if (own) {
    assert.equal(await place.innerText(), "За виадуком");
    assert.ok(await broom.isVisible());
  } else {
    assert.match(await place.innerText(), /Квиддич/);
    assert.match(await context.innerText(), /метл/i);
  }
  assert.equal(!!(await savedGame()).broom, own);
}

async function visitTown() {
  await broom.evaluate((button: HTMLElement) => button.click());
  await advance(30);
  assert.match(await title.innerText(), /Метла · Златокрыл/);
  await keyboard.press("KeyM");
  await advance(5);
  await choose("atlas-sky");
  await choose("fly-0");
  await advance(75);
  assert.equal(await title.innerText(), "Цветогорье");
  assert.match(await page.locator("#objective").innerText(), /Осталось/);
  assert.equal(await place.innerText(), "Горный перевал");
  assert.ok(
    await broom.evaluate((button) => button.classList.contains("mounted")),
  );
  await capture("pass");
  for (let i = 0; i < 40 && (await lower.isVisible()); i++) {
    await advance(10);
  }
  assert.ok(await lower.isHidden());
  assert.equal(await place.innerText(), "Цветогорье");
  assert.ok(await broom.isVisible());
  await keyboard.press("KeyX");
  await advance(32);
  assert.match(await title.innerText(), /Метла · Златокрыл/);
  assert.equal(await place.innerText(), "Над Цветогорьем");
  await capture("town");
  await keyboard.press("KeyX");
  await advance(52);
  assert.ok(await lower.isHidden());
  assert.equal(await place.innerText(), "Цветогорье");
}

type Rider = {
  mount: Float32Array;
  broom: boolean;
  livery: number;
};

function riders() {
  return page.evaluate(() => {
    const shared = window as Window & { winterSpellsPlayers?: Rider[] };
    if (shared.winterSpellsPlayers?.length !== 2) {
      throw new Error("Не найдены оба игрока");
    }
    return shared.winterSpellsPlayers.map(({ mount, broom, livery }) => ({
      x: mount[0],
      y: mount[1],
      z: mount[2],
      broom,
      livery,
    }));
  });
}

async function practiceTogether() {
  await page.evaluate(
    (profile) => {
      localStorage.setItem("winter-spells.second.v1", JSON.stringify(profile));
      location.hash = "duo";
    },
    { ...loadSave(null), house: "star" },
  );
  await page.reload();
  const left = page.frameLocator('iframe[name="winter-first"]');
  const right = page.frameLocator('iframe[name="winter-second"]');
  for (const view of [left, right]) {
    await view
      .locator("#loading.ready")
      .waitFor({ state: "attached", timeout: 26000 });
  }
  await advance(16);
  await keyboard.press("Digit0");
  await advance(30);
  assert.deepEqual(
    (await riders()).map((player) => player.broom),
    [false, true],
  );
  await keyboard.press("Digit0");
  await advance(45);
  assert.ok((await riders()).every((player) => !player.broom));
  await keyboard.press("KeyM");
  await keyboard.press("KeyO");
  await advance(5);
  for (const view of [left, right]) {
    const field = view.locator('#paper [data-action="pitch"]');
    assert.ok(await field.isVisible());
    await field.evaluate((button: HTMLElement) => button.click());
  }
  await advance(6);
  await keyboard.down("KeyG");
  await keyboard.down("KeyL");
  for (let i = 0; i < 45; i++) {
    await advance(10);
    if (
      (await left.locator("#routeCompass").isHidden()) &&
      (await right.locator("#routeCompass").isHidden())
    ) {
      break;
    }
  }
  await keyboard.up("KeyG");
  await keyboard.up("KeyL");
  await advance(5);
  for (const view of [left, right]) {
    assert.match(
      await view.locator("#context").innerText(),
      /Взлететь на метле/,
    );
  }
  await keyboard.press("KeyF");
  await keyboard.press("Enter");
  await advance(28);
  const [first, second] = await riders();
  assert.ok(first.broom && first.livery >= 0);
  assert.ok(second.broom && second.livery === -1);
  assert.ok(Math.abs(first.z - second.z) > 2);
  await hold("ArrowUp", 18);
  const [waiting, flying] = await riders();
  assert.equal(waiting.x, first.x);
  assert.ok(flying.x > second.x + 10);
  await capture("duo");
  await hold("ShiftRight", 9);
  assert.ok((await riders())[1].y > flying.y);
  await keyboard.press("KeyF");
  await advance(35);
  assert.deepEqual(
    (await riders()).map((player) => player.broom),
    [false, true],
  );
  await keyboard.press("Enter");
  await advance(45);
  assert.ok((await riders()).every((player) => !player.broom));
}

try {
  const time = new Date(2026, 8, 1, 16);
  await clock.install({ time });
  await clock.pauseAt(new Date(time.getTime() + 5000));
  await page.evaluate(
    (profile) =>
      localStorage.setItem("winter-spells.v1", JSON.stringify(profile)),
    { ...loadSave(null), house: "wing" },
  );
  await reload();
  await courtyard();
  await keyboard.press("KeyM");
  await advance(6);
  await capture("map");
  await choose("pitch");
  await follow();
  await practice(false);
  await reload();
  await collectBroom();
  await practice(true);
  await keyboard.press("KeyM");
  await advance(6);
  await choose("yard");
  await follow();
  assert.equal(await place.innerText(), "Двор замка");
  await visitTown();
  await practiceTogether();
  assert.deepEqual(errors, []);
} catch (error) {
  await capture("last-frame");
  throw error;
} finally {
  await browser.close();
}
