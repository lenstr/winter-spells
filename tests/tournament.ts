import { strict as assert } from "node:assert";
import { loadSave } from "../src/rules";
import { openGame } from "./browser";

const { page, browser, errors } = await openGame(1280, 720);
const { keyboard, clock } = page;
const board = page.locator("#scoreboard");
const context = page.locator("#context");
const paper = page.locator("#paper");

async function advance(frames: number) {
  for (let frame = 0; frame < frames; frame++) {
    await clock.fastForward(80);
  }
}

async function choose(action: string) {
  const button = paper.locator(`[data-action="${action}"]`).last();
  assert.ok(await button.isVisible(), action);
  await button.evaluate((element: HTMLElement) => element.click());
}

async function capture(name: string) {
  await page.screenshot({
    path: `test-results/tournament/${name}.jpg`,
    animations: "disabled",
    quality: 92,
  });
}

async function progress() {
  const saved = await page.evaluate(() =>
    localStorage.getItem("winter-spells.v1"),
  );
  return loadSave(saved);
}

async function assertInactive() {
  assert.ok(await board.isHidden());
  const active = await page.evaluate(() => {
    type Host = Window & {
      winterSpellsCup?: { matches: Map<number, unknown> };
    };
    return (window as Host).winterSpellsCup?.matches.size;
  });
  assert.equal(active, 0, "На поле остался активный матч");
}

async function findTournament() {
  await keyboard.press("KeyK");
  await advance(5);
  await choose("month-1");
  await choose("day-0");
  assert.match(
    await paper.locator("#match-date").innerText(),
    /1 октября утром/,
  );
  await choose("time-travel");
  await advance(5);
  assert.equal((await progress()).day, 7);
  await keyboard.press("KeyT");
  await advance(5);
  assert.match(await paper.locator(".fixture").innerText(), /Квиддич/);
  await choose("pitch");
  await advance(4);
  await assertInactive();
  const compass = page.locator("#routeCompass");
  assert.ok(await compass.isVisible());
  await keyboard.down("KeyG");
  for (let step = 0; step < 45 && (await compass.isVisible()); step++) {
    await advance(10);
  }
  await keyboard.up("KeyG");
  await advance(12);
  assert.ok(await compass.isHidden());
  assert.match(await context.innerText(), /квиддич/i);
  await assertInactive();
}

async function enter() {
  await keyboard.press("KeyF");
  await advance(6);
  assert.equal(await paper.getAttribute("data-view"), "cup");
  assert.ok(await paper.locator('[data-action="cup-seeker"]').isVisible());
  assert.ok(await paper.locator('[data-action="cup-chaser"]').isVisible());
  await assertInactive();
}

async function catchSnitch() {
  await enter();
  await capture("roles");
  await choose("cup-seeker");
  // The first low crossing is directly ahead of the western gate.
  await keyboard.down("ShiftLeft");
  await keyboard.down("KeyW");
  await advance(13);
  assert.ok(await board.isVisible());
  assert.match(await board.locator(".cup-order").innerText(), /Ловец/);
  await capture("seeker");
  await advance(35);
  await keyboard.up("KeyW");
  await keyboard.up("ShiftLeft");
  assert.equal(await paper.getAttribute("data-view"), "cup-result");
  assert.match(await paper.innerText(), /Победа!/);
  assert.match(await paper.innerText(), /Снитч у тебя/);
  assert.match(await paper.locator(".cup-teams strong").innerText(), /150/);
  await assertInactive();
  assert.deepEqual((await progress()).cupWins, [7]);
  await capture("victory");
  await choose("close");
  await advance(40);
  assert.ok(await page.locator("#lower").isHidden());
}

async function leaveAsChaser() {
  await enter();
  await choose("cup-chaser");
  await advance(12);
  assert.ok(await board.isVisible());
  assert.match(await board.locator(".cup-order").innerText(), /Охотник/);
  await keyboard.press("KeyX");
  await advance(40);
  await assertInactive();
  assert.ok(await page.locator("#lower").isHidden());
  assert.match(await context.innerText(), /квиддич/i);
  assert.deepEqual((await progress()).cupWins, [7]);
}

try {
  const time = new Date(2026, 8, 1, 8);
  await clock.install({ time });
  await clock.pauseAt(new Date(time.getTime() + 5000));
  await findTournament();
  await catchSnitch();
  await leaveAsChaser();
  assert.deepEqual(errors, []);
  console.log(
    "Турнир 1 октября, победа ловца, выход охотника и сохранение кубка",
  );
} catch (error) {
  await capture("failure");
  throw error;
} finally {
  await browser.close();
}
