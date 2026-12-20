import { strict as assert } from "node:assert";
import type { FrameLocator } from "playwright-core";
import { loadSave } from "../src/rules";
import type { Match } from "../src/tournament/match";
import { openGame } from "./browser";

const { page, browser, errors } = await openGame(1440, 810);
const { keyboard, clock } = page;
const left = page.frameLocator('iframe[name="winter-first"]');
const right = page.frameLocator('iframe[name="winter-second"]');
const views = [left, right];

async function advance(frames: number) {
  for (let frame = 0; frame < frames; frame++) {
    await clock.fastForward(80);
  }
}

async function choose(view: FrameLocator, action: string) {
  const button = view.locator(`#paper [data-action="${action}"]`);
  assert.ok(await button.isVisible(), action);
  await button.evaluate((element: HTMLElement) => element.click());
}

async function capture(name: string) {
  await page.screenshot({
    path: `test-results/tournament/duo-${name}.jpg`,
    quality: 92,
  });
}

// Read the actual shared simulation, without advancing it or placing riders.
async function fixture() {
  return page.evaluate(() => {
    type Host = Window & {
      winterSpellsCup?: { matches: Map<number, { match: Match }> };
    };
    const match = (window as Host).winterSpellsCup?.matches.get(7)?.match;
    if (!match) {
      return null;
    }
    return {
      elapsed: match.elapsed,
      players: match.players,
      owner: match.owner,
      carrier: match.carrier,
      score: match.score,
      x: match.players.map((id) =>
        id === undefined ? null : match.riders[id].position.x,
      ),
    };
  });
}

async function reachPitch() {
  const time = new Date(2026, 9, 1, 8);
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
    { ...loadSave(null), day: 7, house: "wing" },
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
  await advance(5);
  for (const view of views) {
    await choose(view, "pitch");
  }
  await advance(5);
  await keyboard.down("KeyG");
  await keyboard.down("KeyL");
  for (let step = 0; step < 45; step++) {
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
  for (const view of views) {
    assert.match(await view.locator("#context").innerText(), /квиддич/i);
    assert.ok(await view.locator("#scoreboard").isHidden());
  }
  assert.equal(await fixture(), null);
}

async function playTogether() {
  await keyboard.press("KeyF");
  await advance(4);
  assert.equal(await fixture(), null);
  await choose(left, "cup-chaser");
  await advance(4);
  assert.deepEqual((await fixture())?.players, [1, undefined]);
  await keyboard.press("Enter");
  await advance(4);
  assert.match(await right.locator("#paper").innerText(), /Матч уже идёт/i);
  await choose(right, "cup-seeker");
  await advance(9);
  const start = await fixture();
  assert.ok(start);
  assert.deepEqual(start.players, [1, 7]);
  assert.equal(start.carrier, start.players[0]);
  for (const view of views) {
    const board = view.locator("#scoreboard");
    assert.ok(await board.isVisible());
    assert.deepEqual(await board.locator(".cup-teams span").allInnerTexts(), [
      "Златокрыл",
      "Звездочёт",
    ]);
  }
  assert.match(await left.locator(".cup-order").innerText(), /Охотник/);
  assert.match(await right.locator(".cup-order").innerText(), /Ловец/);

  await keyboard.press("KeyF");
  assert.equal((await fixture())?.carrier, -1, "Охотник не отдал пас");
  await keyboard.down("ArrowUp");
  await advance(10);
  await keyboard.up("ArrowUp");
  const moved = await fixture();
  assert.ok(moved);
  assert.equal(moved.x[0], start.x[0]);
  assert.ok(moved.x[1]! > start.x[1]! + 3);

  for (let step = 0; step < 50; step++) {
    await advance(6);
    const current = await fixture();
    assert.ok(current);
    if (current.score.some(Boolean)) {
      break;
    }
    if (current.carrier === current.players[0]) {
      await keyboard.press("KeyF");
    }
  }
  await advance(2);
  const goal = await fixture();
  assert.ok(goal && goal.score.includes(10), "Нет гола после паса");
  for (const view of views) {
    const label = await view.locator("#scoreboard strong").innerText();
    assert.deepEqual(label.split("∶").map(Number), goal.score);
  }
  await capture("goal");
  return goal;
}

try {
  await reachPitch();
  const goal = await playTogether();
  await keyboard.press("Escape");
  await advance(10);
  assert.ok(await left.locator("#paper").isVisible());
  const duringPause = await fixture();
  assert.ok(duringPause && duringPause.elapsed > goal.elapsed + 0.5);
  await keyboard.press("Escape");
  await advance(2);
  await keyboard.press("KeyX");
  await advance(30);
  const solo = await fixture();
  assert.ok(solo);
  assert.deepEqual(solo.players, [undefined, 7]);
  assert.equal(solo.owner, 1);
  assert.ok(solo.elapsed > goal.elapsed + 1, "Игра остановилась после выхода");
  assert.ok(await left.locator("#scoreboard").isHidden());
  assert.ok(await right.locator("#scoreboard").isVisible());
  await capture("handover");
  await keyboard.press("Digit0");
  await advance(35);
  assert.equal(await fixture(), null);
  for (const view of views) {
    assert.ok(await view.locator("#scoreboard").isHidden());
    assert.ok(await view.locator("#lower").isHidden());
    assert.match(await view.locator("#context").innerText(), /квиддич/i);
  }
  assert.deepEqual(errors, []);
  console.log("Общий счёт", goal.score, "Матч перешёл ко второму игроку");
} catch (error) {
  await capture("failure");
  throw error;
} finally {
  await browser.close();
}
