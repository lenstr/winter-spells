import { strict as assert } from "node:assert";
import { openGame } from "./browser";
import { subjects } from "../src/academic/plan";
const { page, browser, errors } = await openGame(1366, 800);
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
    path: "test-results/academy/" + id + ".jpg",
    quality: 94,
  });
}
async function action(name: string) {
  await page
    .locator('#paper [data-action="' + name + '"]')
    .first()
    .evaluate((node) => (node as HTMLElement).click());
}
async function walk(key: string, frames: number) {
  await keyboard.down(key);
  await advance(frames);
  await keyboard.up(key);
  await advance(5);
}
async function follow(index: number) {
  if (index === 0) {
    await keyboard.down("KeyG");
    await advance(76);
    await photograph("arch");
    await advance(14);
    await photograph("stairs");
    await advance(17);
    await photograph("cross");
    await advance(13);
    await photograph("corridor");
    await advance(53);
    await keyboard.up("KeyG");
  } else {
    await walk("KeyG", 105);
  }
  await photograph("class" + index);
  assert.equal(
    await page.locator("#place").textContent(),
    subjects[index].title,
  );
  assert.ok(await page.locator("#routeCompass").isHidden());
  assert.match(await page.locator("#context").innerText(), /Начать урок/);
}

const answers = [
  [1, 2, 0],
  [0, 3, 0, 1, 1, 2],
  [1, 3, 0, 4, 2],
  [0, 1, 2, 1, 0, 2],
];
const progress = () =>
  page.evaluate(() => JSON.parse(localStorage.getItem("winter-spells.v1")!));
try {
  const time = new Date(2026, 8, 1, 16);
  await clock.install({ time });
  await clock.pauseAt(new Date(time.getTime() + 5000));
  await page.evaluate(() => {
    const key = "winter-spells.v1";
    const saved = JSON.parse(localStorage.getItem(key)!);
    localStorage.setItem(key, JSON.stringify({ ...saved, house: "wing" }));
  });
  await page.reload();
  await page.locator("#loading.ready").waitFor({ state: "attached" });
  await advance(13);
  await keyboard.press("Escape");
  await action("schedule");
  await advance(6);
  await photograph("schedule");
  for (const [index, choices] of answers.entries()) {
    await action("class-" + index);
    await advance(6);
    await follow(index);
    await keyboard.press("KeyF");
    await advance(6);
    await photograph("lesson" + index);
    for (const choice of choices) {
      if (index === 1 || index === 3) {
        const moves =
          index === 1
            ? ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"]
            : ["ArrowUp", "ArrowRight", "ArrowDown"];
        await keyboard.press(moves[choice]);
      } else {
        const button = page.locator('[data-answer="' + choice + '"]');
        await button.evaluate((node) => (node as HTMLElement).click());
      }
      await advance(2);
    }
    await photograph("pass" + index);
    assert.deepEqual(
      (await progress()).lessons,
      answers.slice(0, index + 1).map((_, i) => i),
    );
    await action("schedule");
  }
  await photograph("finished");
  await keyboard.press("Escape");
  await keyboard.press("Escape");
  await action("book");
  await walk("KeyG", 130);
  await photograph("return");
  assert.match(await page.locator("#context").innerText(), /Златокрыл/);
  await keyboard.press("KeyF");
  await advance(20);
  await walk("KeyW", 60);
  await photograph("bed");
  await keyboard.press("KeyF");
  await advance(6);
  await keyboard.press("KeyF");
  await advance(55);
  assert.equal((await progress()).day, 1);
  assert.deepEqual((await progress()).lessons, []);
  await keyboard.press("KeyT");
  await advance(6);
  await photograph("tomorrow");
  assert.equal(
    await page.locator(".day-plan .row").first().getAttribute("data-course"),
    "1",
  );
  // Walk all the way back out through the two staircases. Unlike the
  // guided run above, no route is set while steering in the corridors.
  await action("class-2");
  await walk("KeyG", 193);
  assert.equal(await page.locator("#place").textContent(), "Башня звёзд");
  await walk("KeyS", 54);
  await photograph("manual-gallery");
  assert.equal(await page.locator("#place").textContent(), "Третий этаж");
  await walk("KeyA", 48);
  await photograph("manual-floor");
  assert.equal(await page.locator("#place").textContent(), "Второй этаж");
  await walk("KeyA", 77);
  await photograph("manual-hall");
  assert.equal(await page.locator("#place").textContent(), "Большой зал");
  // Start at the map marker, select a class and follow the arrow on foot.
  // Choosing a lesson alone must not move the student from the hall.
  await keyboard.press("KeyM");
  await action("hall");
  await walk("KeyG", 58);
  await keyboard.press("KeyT");
  await action("class-3");
  await advance(20);
  assert.equal(await page.locator("#place").textContent(), "Большой зал");
  assert.ok(await page.locator("#routeCompass").isVisible());
  await walk("KeyW", 109);
  await photograph("on-foot-second");
  assert.equal(await page.locator("#place").textContent(), "Второй этаж");
  await walk("KeyW", 49);
  assert.equal(await page.locator("#place").textContent(), "Третий этаж");
  await walk("KeyD", 54);
  await photograph("on-foot-tower");
  assert.equal(await page.locator("#place").textContent(), "Башня ветров");
  assert.match(await page.locator("#context").innerText(), /Начать урок/);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
