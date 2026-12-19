import { strict as assert } from "node:assert";
import { openGame } from "./browser";
import type { Season } from "../src/calendar";

const output = process.env.WATERPARK_SHOTS ?? "test-results/waterpark";
const { page, browser, errors } = await openGame(1280, 720);
const { clock, keyboard } = page;
async function advance(count: number) {
  for (let i = 0; i < count; i++) {
    await clock.fastForward(80);
  }
}
async function photograph(id: string) {
  await page.evaluate(() => {
    for (const animation of document.getAnimations()) {
      if (animation.effect?.getTiming().iterations !== Infinity) {
        animation.finish();
      }
    }
  });
  const values = await page
    .locator("#place,#objective,#context")
    .allTextContents();
  console.log(id, values.join(" / "));
  await page.screenshot({
    path: output + "/" + id + ".jpg",
    quality: 94,
  });
}
async function pressButton(selector: string) {
  await page
    .locator("#paper button" + selector)
    .first()
    .evaluate((node) => (node as HTMLElement).click());
}

async function action(name: string) {
  await pressButton(`[data-action="${name}"]`);
}

async function changeSeason(
  month: number,
  day: number,
  date: string,
  season: Season,
) {
  await keyboard.press("KeyK");
  await pressButton(`[data-month="${month}"]`);
  await pressButton(`[data-day="${day}"]`);
  await action("time-travel");
  await advance(12);
  assert.equal(await page.locator("#modal").isHidden(), true);
  assert.equal(
    await page.locator("#calendar").getAttribute("data-season"),
    season,
  );
  assert.equal(await page.locator("#date").textContent(), date);
  assert.equal(
    await page.locator("#jump").getAttribute("aria-disabled"),
    "true",
  );
  assert.match(await page.locator("#objective").innerText(), /Плыви/);
  await photograph("calendar-" + season);
}
async function walk(key: string, frames: number) {
  await keyboard.down(key);
  await advance(frames);
  await keyboard.up(key);
  await advance(5);
}
const winter = Bun.argv.includes("--winter");
const season = winter ? "winter" : "autumn";
const hint = page.locator("#context");
try {
  const time = new Date(2026, 8, 1, 16);
  await clock.install({ time });
  await clock.pauseAt(new Date(time.getTime() + 5000));
  await page.evaluate(
    (day) => {
      const storage = "winter-spells.v1";
      const saved = JSON.parse(localStorage.getItem(storage)!);
      localStorage.setItem(
        storage,
        JSON.stringify({ ...saved, day, house: "wing" }),
      );
    },
    winter ? 21 : 0,
  );
  await page.reload();
  await page.locator("#loading.ready").waitFor({ state: "attached" });
  await advance(15);
  if (winter) {
    await keyboard.press("KeyB");
    await advance(35);
  }
  await keyboard.press("KeyM");
  await advance(5);
  await photograph("map-" + season);
  await action("aqua");
  await keyboard.down("KeyG");
  await advance(winter ? 106 : 282);
  await photograph("out-" + season);
  await advance(winter ? 172 : 140);
  await keyboard.up("KeyG");
  await advance(8);
  await photograph("gate-" + season);
  assert.match(await hint.innerText(), /Выбрать горку/);
  for (const index of [1, 2, 0]) {
    const prefix = season + "-" + index;
    await keyboard.press(index === 1 ? "KeyF" : "KeyM");
    await advance(5);
    await photograph("choose-" + prefix);
    await action("slide-" + index);
    await walk("KeyG", 107);
    await photograph("entry-" + prefix);
    assert.match(await hint.innerText(), /Скатиться/);
    await keyboard.press("KeyF");
    for (let i = 1; i <= 12; i++) {
      await advance(8);
      if (i % 2 === 1) {
        await photograph(prefix + "-" + i);
      }
    }
    await advance(70);
    await photograph("pool-" + prefix);
    assert.match(await page.locator("#objective").innerText(), /Плыви/);
  }
  if (!winter) {
    // Stay in the same pool through all four seasons. The water park is
    // heated even when the lake outside the castle freezes.
    await page.mouse.move(431, 420);
    await page.mouse.down();
    await page.mouse.move(641, 304, { steps: 8 });
    await page.mouse.up();
    await advance(16);
    await changeSeason(3, 3, "4 декабря", "winter");
    await changeSeason(6, 3, "4 марта", "spring");
    await changeSeason(9, 3, "4 июня", "summer");
    await changeSeason(0, 0, "1 сентября", "autumn");
  }
  await keyboard.press("KeyM");
  await action("atlas-valley");
  await action("meadow");
  await walk("KeyG", 125);
  await photograph("meadow-" + season);
  assert.match(await hint.innerText(), /Поговорить/);
  await keyboard.press("KeyF");
  await advance(4);
  await photograph("hello-" + season);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
