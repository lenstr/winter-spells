import { strict as assert } from "node:assert";
import { openGame } from "./browser";
import { loadSave } from "../src/rules";
import { houses } from "../src/houses";
const { page, browser, errors } = await openGame(1280, 720, true);
const { clock, keyboard } = page;
async function advance(count: number) {
  for (let i = 0; i < count; i++) {
    await clock.fastForward(80);
  }
}
async function walk(code: string, frames: number) {
  await keyboard.down(code);
  await advance(frames);
  await keyboard.up(code);
  await advance(5);
}
async function image(label: string) {
  const values = await page
    .locator("#place,#objective,#context")
    .allTextContents();
  console.log(label, values.join(" / "));
  await page.screenshot({
    path: "test-results/rooms/" + label + ".jpg",
    quality: 94,
  });
}
async function action(name: string) {
  await keyboard.press("Escape");
  await page
    .locator(`#paper [data-action="${name}"]`)
    .evaluate((button) => (button as HTMLElement).click());
}
const save = async () =>
  page.evaluate(() => JSON.parse(localStorage.getItem("winter-spells.v1")!));
try {
  const time = new Date(2026, 8, 1, 16);
  await clock.install({ time });
  await clock.pauseAt(new Date(time.getTime() + 5000));
  for (const [index, house] of houses.entries()) {
    const suffix = house.id;
    const hero = index % 2;
    const game = { ...loadSave(null), house: house.id, hero };
    await page.evaluate(
      (record) =>
        localStorage.setItem("winter-spells.v1", JSON.stringify(record)),
      game,
    );
    await page.reload();
    await page.locator("#loading.ready").waitFor({ state: "attached" });
    await clock.fastForward(820);
    await action("book");
    await advance(8);
    await image(suffix + "-route");
    assert.ok(await page.locator("#routeCompass").isVisible());
    await keyboard.down("KeyG");
    await advance(116);
    await keyboard.up("KeyG");
    await image(suffix + "-book");
    assert.ok(
      (await page.locator("#context").textContent())?.includes(house.name),
    );
    if (index === 0) {
      await page.mouse.click(497, 412);
    } else {
      await keyboard.press("KeyF");
    }
    await advance(20);
    await image(suffix + "-open");
    await walk("KeyW", 20);
    await image(suffix + "-lounge");
    assert.match(await page.locator("#place").innerText(), /Гостиная/);
    if (hero === 1) {
      await walk("KeyA", 10);
      await walk("KeyW", 15);
      await image(suffix + "-stair");
      await walk("KeyW", 11);
      await walk("KeyD", 10);
      await image(suffix + "-landing");
    } else {
      await walk("KeyW", 26);
    }
    await walk("KeyW", 8);
    await image(suffix + "-beds");
    const location = hero === 1 ? "Спальня мальчиков" : "Спальня девочек";
    assert.equal(await page.locator("#place").textContent(), location);
    await keyboard.press("Tab");
    await advance(3);
    assert.equal((await save()).hero, hero);
    if (index === 1 || index === 2) {
      await walk(index === 1 ? "KeyA" : "KeyD", 9);
    }
    await walk("KeyW", 5);
    await keyboard.press("KeyF");
    await advance(8);
    await image(suffix + "-chosen");
    assert.equal((await save()).beds[hero], [1, 0, 2, 1][index]);
    assert.match((await page.locator("#context").textContent()) ?? "", /Спать/);
    await keyboard.press("KeyF");
    await advance(14);
    await image(suffix + "-night");
    await advance(15);
    await image(suffix + "-morning");
    await advance(22);
    assert.equal((await save()).day, 1);
    assert.equal(await page.locator("#date").textContent(), "2 сентября");
    await walk(index === 2 ? "KeyA" : "KeyD", 9);
    await keyboard.press("KeyF");
    await advance(8);
    assert.equal((await save()).beds[hero], [1, 0, 2, 1][index]);
    assert.equal((await save()).day, 1);
    await action("book");
    await keyboard.down("KeyG");
    await advance(62);
    await keyboard.up("KeyG");
    await image(suffix + "-return");
    assert.equal(await page.locator("#place").textContent(), "Большой зал");
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
