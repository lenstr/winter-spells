import { strict as assert } from "node:assert";
import { accelerateWalks, openGame } from "./browser";
import { stars, type Save } from "../src/rules";

const touch = process.env.TOUCH === "1";
const { page, browser, errors, followRoute } = touch
  ? await openGame(390, 844, true)
  : await openGame(1280, 720);
const { keyboard } = page;
async function saved() {
  return (await page.evaluate(() =>
    JSON.parse(localStorage.getItem("winter-spells.v1") ?? "null"),
  )) as Save;
}
async function hunt() {
  await page.evaluate(accelerateWalks);
  await page.locator("#journal").click();
  await page.locator("[data-action=stargazing]").click();
}
try {
  const before = await saved();
  const collected = before?.caught.length ?? 0;
  await hunt();
  const next = page.locator("#context");
  for (let i = collected; i < stars.length; i++) {
    await followRoute();
    await next.filter({ hasText: "Зажечь звезду" }).waitFor();
    await page.waitForTimeout(213);
    const shot = await page.screenshot({ type: "jpeg", quality: 89 });
    if (touch) {
      await next.tap();
    } else {
      await keyboard.press(i % 2 ? "KeyF" : "KeyC");
    }
    const save = await saved();
    assert.equal(save.caught.length, i + 1);
    const id = save.caught.at(-1)!;
    await Bun.write(
      "test-results/" + (touch ? "picks-phone/" : "picks/") + id + ".jpg",
      shot,
    );
    if (i === stars.length - 1) {
      assert.ok(save.medals.includes("stars"));
      break;
    }
    if (i === 4) {
      await page.reload();
      await page.waitForSelector("#loading", { state: "detached" });
      await hunt();
    } else {
      await next.filter({ hasText: "К следующей звезде" }).waitFor();
      if (touch) {
        await next.tap();
      } else {
        await keyboard.press("KeyF");
      }
    }
  }
  await keyboard.press("KeyJ");
  await page
    .locator("#paper")
    .getByText("Выполнено · Звёзды во дворе · 9 / 9")
    .waitFor();
  assert.deepEqual(errors, []);
  console.log(
    touch ? "Сенсорный экран" : "Клавиатура",
    "девять звёзд с перезагрузкой на пятой",
  );
} finally {
  await browser.close();
}
