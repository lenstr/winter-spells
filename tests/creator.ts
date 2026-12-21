import { strict as assert } from "node:assert";
import { accelerateWalks, openGame } from "./browser";

const { page, browser, errors, travel } = await openGame(
  1420,
  860,
  true,
  "chromium",
  true,
  true,
);
const editor = page.locator("#creator");
const name = editor.locator("#heroName");
const finish = editor.locator("#saveHero");
async function picture(file: string) {
  await page.waitForTimeout(330);
  await page.screenshot({
    path: "test-results/workshop/" + file + ".jpg",
    quality: 94,
  });
}
async function choose(part: string, n: number) {
  await editor.locator(`[data-part=${part}][data-option="${n}"]`).click();
}
async function menu(action: string) {
  await page.keyboard.press("Escape");
  await page.locator(`#paper [data-action=${action}]`).click();
}
try {
  assert.ok(await editor.isVisible());
  assert.equal(await page.locator("#sorting").isVisible(), false);
  await picture("creator");
  await choose("slot", 1);
  await choose("style", 2);
  await choose("colour", 3);
  await choose("robe", 4);
  await name.fill("Я".repeat(55));
  assert.equal((await name.inputValue()).length, 50);
  await name.fill("<><>");
  assert.ok(await finish.isDisabled());
  await name.fill("Светлый Маг");
  await page.setViewportSize({ width: 390, height: 844 });
  await picture("phone");
  await page.locator("#dressSeason").click();
  await picture("mantle");
  await finish.click();
  await page.locator("#skipSorting").click();
  assert.equal(await page.locator("#name").textContent(), "Светлый Маг");
  await page.reload();
  await page.locator("#loading").waitFor({ state: "detached" });
  assert.ok(!(await editor.isVisible()));
  assert.equal(await page.locator("#name").textContent(), "Светлый Маг");
  await menu("creator");
  assert.equal(await name.inputValue(), "Светлый Маг");
  await choose("slot", 0);
  await name.fill("Лира");
  await finish.click();
  assert.equal(await page.locator("#name").textContent(), "Лира");
  await page.keyboard.press("Tab");
  assert.equal(await page.locator("#name").textContent(), "Лев");
  await page.keyboard.press("Tab");
  assert.equal(await page.locator("#name").textContent(), "Лира");
  await page.evaluate(() => {
    const key = "winter-spells.v1";
    const state = JSON.parse(localStorage.getItem(key)!);
    localStorage.setItem(
      key,
      JSON.stringify({
        ...state,
        friendship: "dive",
        rescue: "pearl",
        broom: true,
        house: "grove",
        souvenirs: [0, 1, 2, 3],
      }),
    );
  });
  await page.reload();
  await page.locator("#loading").waitFor({ state: "detached" });
  await menu("inventory");
  for (const item of [
    "Браслет Эммы",
    "Жемчужина Нерея",
    "Амулет воды",
    "Медовое сердечко",
  ]) {
    assert.ok((await page.locator(".satchel").innerText()).includes(item));
  }
  await picture("bag-phone");
  await page.setViewportSize({ width: 1200, height: 800 });
  await picture("bag");
  await page.keyboard.press("Escape");
  await page.evaluate(accelerateWalks);
  await travel("lake");
  await page.locator("#context").filter({ hasText: "Эмма" }).waitFor();
  await page.keyboard.press("KeyF");
  await page.locator("#friend-story [data-action=friend-show]").click();
  assert.match(
    await page.locator("#friend-story").innerText(),
    /Теперь нас трое/,
  );
  await page.locator("#friend-story [data-action=inventory]").click();
  assert.match(await page.locator(".satchel").innerText(), /Эмма доверила/);
  assert.ok(
    await page.evaluate(
      () => JSON.parse(localStorage.getItem("winter-spells.v1")!).reunited,
    ),
  );
  assert.deepEqual(errors, []);
  console.log(
    "Проверены создание, предел имени, смена образа, сохранение, награды.",
  );
} finally {
  await browser.close();
}
