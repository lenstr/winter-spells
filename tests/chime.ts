import { strict as assert } from "node:assert";
import type { Locator } from "playwright-core";
import { riddles } from "../src/chime/story";
import { loadSave } from "../src/rules";
import { openGame } from "./browser";

const width = Number(process.env.WIDTH ?? 1280);
const height = Number(process.env.HEIGHT ?? 720);
const mobile = width < 768 || height < 500;
const { page, browser, errors } = await openGame(width, height, mobile);
const { clock, keyboard } = page;
const panel = page.locator("#paper");
const compass = page.locator("#routeCompass");
const layer = page.locator("#chime");
const attack = page.locator('#chime[data-phase="attack"]');
const riddle = page.locator('#chime[data-phase="riddle"]');
const action = (name: string) =>
  panel.locator(`[data-action="${name}"]`).last();
const option = (name: string) => layer.locator(`[data-chime="${name}"]`);
const tone = (index: number) => layer.locator(`[data-tone="${index}"]`);

async function advance(count: number) {
  for (let frame = 0; frame < count; frame++) {
    await clock.fastForward(80);
  }
}

// Keep the clock still while reading a symbol or taking a screenshot.
// Rendering the encounter on a slow machine must not consume the turn.
async function until(
  description: string,
  ready: () => Promise<boolean>,
  limit = 80,
) {
  for (let i = 0; i < limit; i++) {
    if (await ready()) {
      return;
    }
    await advance(1);
  }
  assert.fail(description);
}

async function capture(id: string) {
  await page.screenshot({
    path: `test-results/chime/${width}-${id}.jpg`,
    quality: 92,
    animations: "disabled",
  });
}

// The simulation is paused between frames. Playwright's usual actionability
// checks can wait for another frame, so press the visible control directly.
async function reveal(button: Locator) {
  await button.evaluate((element) => {
    element.scrollIntoView({ block: "nearest", behavior: "instant" });
  });
}

async function select(button: Locator) {
  await until(
    "Кнопка недоступна · " + button,
    async () => (await button.isVisible()) && (await button.isEnabled()),
  );
  await reveal(button);
  const box = await button.boundingBox();
  assert.ok(box, "Нет видимой кнопки · " + button);
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  if (mobile) {
    await page.touchscreen.tap(x, y);
  } else {
    await page.mouse.click(x, y);
  }
  await advance(3);
}

async function progress() {
  const raw = await page.evaluate(() =>
    localStorage.getItem("winter-spells.v1"),
  );
  return loadSave(raw);
}

async function stage() {
  return (await progress()).chime;
}

async function reload() {
  await page.reload();
  await page
    .locator("#loading.ready")
    .waitFor({ state: "attached", timeout: 26000 });
  await advance(18);
}

async function follow() {
  await keyboard.down("KeyG");
  try {
    await advance(4);
    await until(
      "Не удалось пройти по стрелке",
      async () =>
        (await compass.isHidden()) &&
        !(await page.locator("#objective").innerText()).includes("В пути"),
      450,
    );
  } finally {
    await keyboard.up("KeyG");
  }
  await advance(6);
}

async function interact() {
  await keyboard.press("KeyF");
  await advance(7);
}

async function findFelix() {
  await keyboard.press("KeyJ");
  await advance(5);
  const guide = action("chime-guide");
  assert.ok(await guide.isVisible());
  await reveal(guide);
  await capture("journal");
  await select(guide);
  if (await panel.isHidden()) {
    await follow();
    if (await panel.isHidden()) {
      await interact();
    }
  }
  assert.ok(await action("chime-ask").isVisible());
  assert.match(await panel.innerText(), /Феликс/);
  await advance(4);
}

async function acceptQuest() {
  await capture("yard");
  await findFelix();
  await capture("felix");
  await select(action("close"));
  assert.equal(await stage(), undefined);
  if (width >= 390) {
    await select(page.locator(".sign.felix.marked"));
  } else {
    await interact();
  }
  await select(action("chime-ask"));
  await capture("offer");
  await select(action("chime-accept"));
  assert.equal(await stage(), "bells");
  await follow();
}

async function ringBells() {
  await interact();
  assert.ok(await riddle.isVisible());
  await capture("bells");
  await select(tone(0));
  assert.ok(await layer.getByText(riddles[0].hint).isVisible());
  await capture("mistake");
  assert.equal(await stage(), "bells");
  assert.ok(await option("stones").isHidden());
  for (const [index, answer] of [2, 0, 1].entries()) {
    await until("Нет загадки №" + (index + 1), () =>
      riddle.getByText(riddles[index].text).isVisible(),
    );
    if (index === 0 && width === 1280 && height === 720) {
      // Hit the heart on the bell itself, outside the answer buttons.
      await page.mouse.click(970, 230);
      await advance(4);
    } else {
      await select(tone(answer));
    }
  }
  await until("Не открылся путь к камням", () => option("stones").isVisible());
  await capture("solved");
  await select(option("stones"));
  assert.equal(await stage(), "stones");
  await follow();
}

async function faceBaron() {
  await interact();
  assert.ok(await option("fight").isVisible());
  await capture("stones");
  await select(option("fight"));
  await until("Не началась атака", () => attack.isVisible());
  await keyboard.press("Escape");
  await advance(7);
  assert.ok(await layer.isHidden());
  assert.equal(await stage(), "stones");
  await interact();
  await select(option("fight"));

  if (!mobile) {
    for (let miss = 0; miss < 3; miss++) {
      await until("Барон не атакует", () => attack.isVisible());
      const wrong = (Number(await attack.getAttribute("data-symbol")) + 1) % 3;
      await keyboard.press("Digit" + (wrong + 1));
      assert.equal(await layer.getAttribute("data-phase"), "hurt");
    }
    await until("Нет повторной попытки", () => option("fight").isVisible());
    assert.equal(await stage(), "stones");
    await select(option("fight"));
  }

  for (let turn = 1; turn <= 5; turn++) {
    await until("Нет атаки №" + turn, () => attack.isVisible());
    await advance(14);
    const symbol = await attack.getAttribute("data-symbol");
    assert.match(symbol ?? "", /^[012]$/);
    const index = Number(symbol);
    assert.ok(await tone(index).isVisible());
    if (turn === 1 || turn === 5) {
      await capture("attack-" + turn);
    }
    if (turn === 5) {
      // Check the view just before the fastest spell hits the shield.
      await advance(21);
      assert.ok(await attack.isVisible());
      await capture("shield");
    }
    if (mobile) {
      await select(tone(index));
    } else {
      await keyboard.press("Digit" + (index + 1));
    }
    await until("Атака не отражена №" + turn, () => attack.isHidden());
  }
  await until("Не открылась дорога во двор", () =>
    option("return").isVisible(),
  );
  await capture("victory");
  await select(option("return"));
  assert.equal(await stage(), "return");
  await follow();
}

async function reconcile() {
  if (await panel.isHidden()) {
    await interact();
  }
  assert.ok(await action("chime-friends").isVisible());
  await capture("peace");
  const ending = mobile ? "truth" : "friends";
  await select(action("chime-" + ending));
  assert.equal(await stage(), ending);
  assert.match(await panel.innerText(), mobile ? /Скажу ей правду/ : /друзья/);
  await select(action("chime-duet"));
  await advance(48);
  await capture("duet");
  await reload();
  assert.equal(await stage(), ending);
  await keyboard.press("KeyJ");
  await advance(6);
  const completed = action("chime-guide");
  await reveal(completed);
  assert.match(await completed.innerText(), /Тринадцатый звон/i);
  assert.match(await completed.innerText(), /Выполнено/i);
  await capture(ending);
  await select(completed);
  assert.ok(await action("chime-duet").isVisible());
  assert.ok(await action("chime-friends").isHidden());
}

async function sharedBelfry() {
  const saved = await progress();
  await page.evaluate(
    (profile) => {
      localStorage.setItem("winter-spells.v1", JSON.stringify(profile));
    },
    { ...saved, friendship: "sonya", chime: "bells" },
  );
  await reload();
  await keyboard.press("KeyJ");
  await select(action("chime-guide"));
  await follow();
  await interact();
  assert.ok(await panel.locator('[data-friend="sonya"]').isVisible());
  await select(action("close"));
  await keyboard.press("KeyJ");
  await select(action("chime-guide"));
  assert.ok(await riddle.isVisible());
  assert.equal((await progress()).friendship, "sonya");
  await select(option("trial"));
  assert.ok(await layer.isHidden());
  assert.ok(await page.locator("#beat").isVisible());
  assert.equal(await stage(), "bells");
}

try {
  assert.ok((await progress()).attended, "Не завершено распределение");
  const time = new Date(2026, 8, 2, 9);
  await clock.install({ time });
  await clock.pauseAt(new Date(time.getTime() + 5000));
  await reload();
  await acceptQuest();
  await ringBells();
  await faceBaron();
  await reconcile();
  const ending = await stage();
  if (!mobile) {
    await sharedBelfry();
  }
  assert.deepEqual(errors, []);
  console.log(
    "Тринадцатый звон · три загадки, пять отражений и дуэт ·",
    ending,
    width,
    height,
  );
} catch (error) {
  await capture("failure");
  console.log(
    await stage(),
    await page.locator("#hud").innerText(),
    await panel.textContent().then((text) => text?.slice(0, 240)),
    await layer.allTextContents(),
    errors,
  );
  throw error;
} finally {
  await browser.close();
}
