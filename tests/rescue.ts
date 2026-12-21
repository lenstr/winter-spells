import { strict as assert } from "node:assert";
import { loadSave } from "../src/rules";
import { firstDecember } from "../src/friendship/story";
import { openGame } from "./browser";
import { lightStars } from "./kingdomRoute";

// The camera frames the combat differently on a phone. Click the observed
// silhouettes at fixed times without exposing game internals to the test.
const mobile = process.env.MOBILE === "1";
const [width, height] = mobile ? [390, 844] : [1280, 720];
const { page, browser, errors } = await openGame(width, height, mobile);
const { clock, keyboard: keys } = page;
const context = page.locator("#context");
const panel = page.locator("#paper");
const battle = page.locator("#reef-battle");

async function advance(count: number) {
  for (let i = 0; i < count; i++) {
    await clock.fastForward(80);
  }
}
async function capture(id: string) {
  await page.screenshot({
    path: `test-results/kingdom/${width}-battle-${id}.jpg`,
    quality: 91,
    animations: "disabled",
  });
  if (await battle.isVisible()) {
    console.log(id, await battle.getAttribute("data-phase"), await energy());
  } else {
    console.log(id, await context.textContent());
  }
}
async function choice(action: string) {
  const button = panel.locator(`[data-action="${action}"]`).last();
  assert.ok(await button.isVisible(), action);
  await button.evaluate((element: HTMLElement) => element.click());
  await advance(2);
}
async function hold(
  key: string,
  condition: () => Promise<boolean>,
  limit = 220,
) {
  await keys.down(key);
  try {
    for (let i = 0; i < limit; i++) {
      await advance(1);
      if (await condition()) {
        return;
      }
    }
    assert.fail("Маршрут не завершён " + key);
  } finally {
    await keys.up(key);
  }
}
async function stage() {
  return loadSave(
    await page.evaluate(() => localStorage.getItem("winter-spells.v1")),
  ).rescue;
}
async function begin() {
  const time = new Date(2026, 11, 1, 8);
  await clock.install({ time });
  await clock.pauseAt(new Date(time.getTime() + 5000));
  await page.evaluate(
    (profile) =>
      localStorage.setItem("winter-spells.v1", JSON.stringify(profile)),
    {
      ...loadSave(null),
      house: "wing",
      friendship: "dive",
      day: firstDecember,
    },
  );
  await diveFromStart(false);
  await meetKing();
}

async function diveFromStart(resume: boolean) {
  await page.reload();
  await page
    .locator("#loading.ready")
    .waitFor({ state: "attached", timeout: 26000 });
  await advance(18);
  if (resume) {
    await keys.press("KeyJ");
    await choice("reef-track");
  } else {
    await keys.press("KeyM");
    await choice("lake");
  }
  await hold("KeyG", () => page.locator("#routeCompass").isHidden());
  await advance(8);
  await hold("KeyW", () => context.filter({ hasText: "Нырнуть" }).isVisible());
  await keys.press("KeyF");
  await advance(23);
}

async function meetKing() {
  await capture("village");
  await lightStars(keys, advance, 0.08, capture);
  await hold("KeyW", () => context.filter({ hasText: "Нерей" }).isVisible());
  for (const accept of [false, true]) {
    await keys.press("KeyF");
    await advance(10);
    await choice("reef-bracelet");
    await advance(7);
    await capture("offer");
    await choice(accept ? "reef-accept" : "close");
    assert.equal(await stage(), accept ? "crabs" : undefined);
    await advance(4);
  }
  await capture("route");
  const follow = page.locator(".reef-follow");
  const area = (await follow.boundingBox())!;
  await page.mouse.move(area.x + area.width / 2, area.y + area.height / 2);
  await page.mouse.down();
  for (let i = 0; i < 165 && (await battle.isHidden()); i++) {
    await advance(1);
  }
  await page.mouse.up();
  assert.ok(await battle.isVisible(), "Кнопка «Плыть» не привела к пещере");
  await advance(9);
  await capture("crabs");
}
const energy = () => battle.locator(".reef-enemies i:not(.spent)").count();
const health = () => battle.locator(".reef-hearts svg:not(.spent)").count();
async function tap(x: number, y: number) {
  if (mobile) {
    await page.touchscreen.tap(x, y);
  } else {
    await page.mouse.click(x, y);
  }
  await advance(1);
}
async function aim(x: number, y: number) {
  const before = await energy();
  await tap(x, y);
  if (before === 1) {
    assert.ok(await battle.isHidden());
  } else {
    assert.equal(
      await energy(),
      before - 1,
      "Не засчитано попадание в " + x + " / " + y,
    );
  }
  await advance(3);
}
async function openGate() {
  await keys.press("KeyF");
  await keys.press("KeyC");
  await tap(15, height / 2);
  assert.ok(await battle.isVisible());
  assert.equal(await energy(), 6);
  assert.equal(await health(), 4);
  const hits = mobile
    ? [
        [98, 396],
        [103, 394],
        [200, 377],
        [193, 377],
        [305, 402],
        [312, 398],
      ]
    : [
        [438, 318],
        [455, 321],
        [653, 292],
        [642, 295],
        [888, 333],
        [902, 325],
      ];
  for (const [x, y] of hits) {
    await aim(x, y);
  }
  assert.equal(await stage(), "shark");
  await advance(21);
  await capture("gate");
  if (mobile) {
    await diveFromStart(true);
    assert.equal(await stage(), "shark");
    assert.match(await page.locator("#objective").innerText(), /решётку/);
  }
  await hold("KeyG", () => battle.isVisible());
  await advance(8);
  assert.equal(await battle.getAttribute("data-wave"), "shark");
  await capture("lair");
  await tap(width / 2, height / 2);
  assert.equal(await energy(), 6);
  await advance(22);
  await capture("out");
  await advance(15);
  await capture("warning");
  await advance(12);
  await capture("strike");
  await advance(11);
  await capture("escape");
  assert.equal(await health(), 3);
}
async function fightShark() {
  await advance(245);
  assert.equal(await health(), 0);
  assert.equal(await stage(), "shark");
  await capture("retry");
  await choice("reef-retry");
  await advance(6);
  assert.equal(await battle.getAttribute("data-wave"), "shark");
  assert.equal(await health(), 4);
  const phase = () => battle.getAttribute("data-phase");
  for (let turn = 0; turn < 3; turn++) {
    assert.equal(await phase(), "hiding");
    for (let i = 0; i < 50 && (await phase()) !== "danger"; i++) {
      await advance(1);
    }
    assert.equal(await phase(), "danger");
    await advance(8);
    await capture("guard-" + turn);
    const left = turn % 2 === 0;
    const turnX = mobile ? [183, 224] : [620, 685];
    const retreatX = mobile ? [148, 245] : [560, 756];
    await aim(turnX[Number(left)], mobile ? 396 : 325);
    assert.ok(
      await battle
        .locator(".reef-prompt")
        .filter({ hasText: "отражён" })
        .isVisible(),
    );
    await capture("block-" + turn);
    await aim(retreatX[Number(left)], mobile ? 398 : 320);
    if (turn < 2) {
      await advance(29);
      assert.equal(await health(), 4);
    }
  }
  assert.equal(await stage(), "return");
  await advance(5);
  await capture("victory");
  await hold("KeyG", () => page.locator("#routeCompass").isHidden());
  await advance(10);
  await capture("returned");
  assert.match(await context.innerText(), /Нерей/);
  await keys.press("KeyF");
  await advance(13);
  await capture("pearl");
  await choice("reef-reward");
  assert.equal(await stage(), "pearl");
  await keys.press("KeyJ");
  await advance(12);
  await capture("journal");
  assert.match(await panel.innerText(), /Жемчужина Нерея/);
  await keys.press("Escape");
  await advance(5);
  await keys.press("Escape");
  await advance(5);
  await choice("inventory");
  await capture("inventory");
  for (const name of ["Браслет Эммы", "Жемчужина Нерея", "Амулет воды"]) {
    assert.ok((await panel.innerText()).includes(name));
  }
}
try {
  await begin();
  await openGate();
  await fightShark();
  assert.deepEqual(errors, []);
} catch (e) {
  await capture("failure");
  console.log(await page.locator("#hud").innerText(), errors);
  throw e;
} finally {
  await browser.close();
}
