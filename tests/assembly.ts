import { strict as assert } from "node:assert";
import { accelerateWalks, openGame } from "./browser";
import { houses } from "../src/houses";

const { page, browser, travel, errors } = await openGame(1366, 768, true);
const { keyboard } = page;
const panel = page.locator("#sorting");
const buttons = panel.locator("button[data-house]");
const welcome = page.locator("#context").filter({ hasText: "Сесть на стул" });
async function picture(file: string) {
  await page.screenshot({
    path: "test-results/school/" + file + ".jpg",
    quality: 94,
  });
}
async function inspect(width: number, height: number) {
  await page.setViewportSize({ width, height });
  await page.waitForTimeout(210);
  await picture("choice" + width);
  const clipped = await panel.evaluate(
    (node) =>
      node.scrollHeight > node.clientHeight + 1 ||
      node.scrollWidth > node.clientWidth + 1 ||
      [...node.querySelectorAll("button")].some(
        (row) => row.scrollWidth > row.clientWidth + 1,
      ),
  );
  assert.equal(
    clipped,
    false,
    `Факультеты не уместились при ${width} × ${height}`,
  );
}
try {
  assert.equal(await page.locator("#date").textContent(), "1 сентября");
  await welcome.waitFor();
  await picture("start");
  await page.waitForTimeout(2110);
  await picture("pupil");
  await keyboard.press("KeyF");
  await buttons.first().waitFor();
  assert.equal(await buttons.count(), 4);
  for (const [width, height] of [
    [1366, 768],
    [393, 852],
    [320, 568],
    [844, 390],
    [568, 320],
    [1024, 768],
  ]) {
    await inspect(width, height);
  }
  await keyboard.press("Escape");
  await welcome.waitFor();
  await page.setViewportSize({ width: 1366, height: 768 });
  await welcome.tap();
  await buttons.first().waitFor();
  await keyboard.press("ArrowDown");
  await keyboard.press("ArrowDown");
  assert.equal(
    await panel.locator(":focus").getAttribute("data-house"),
    houses[2].id,
  );
  await keyboard.press("Enter");
  await panel.getByRole("button", { name: "Во двор" }).waitFor();
  assert.equal(await panel.locator("h2").textContent(), houses[2].name);
  await page.waitForTimeout(380);
  await picture("accepted");
  await panel.locator(".cta").tap();
  await page.locator("#insignia").waitFor();
  await page.waitForTimeout(370);
  await picture("back");
  await keyboard.press("Tab");
  await page.reload();
  await page.waitForSelector("#loading", { state: "detached" });
  assert.equal(
    await page.locator("#insignia").getAttribute("data-house"),
    houses[2].id,
  );
  assert.equal(await welcome.isVisible(), false);
  assert.equal(await page.locator("#name").textContent(), "Лев");
  await keyboard.press("Escape");
  await page.locator("#paper").getByText("Факультет «Звездочёт»").waitFor();
  await keyboard.press("Escape");
  console.log(
    "Проверены церемония, 4 факультета, отказ, клавиатура, касание и сохранение выбора",
  );
  await page.evaluate(accelerateWalks);
  await travel("mill");
  await keyboard.down("KeyW");
  await page.locator("#place").getByText("Внутри мельницы").waitFor();
  await keyboard.up("KeyW");
  await page.waitForTimeout(350);
  await picture("mill");
  await keyboard.down("KeyS");
  await page.locator("#place").getByText("Мельница", { exact: true }).waitFor();
  await keyboard.up("KeyS");
  await travel("yard");
  await keyboard.press("KeyC");
  await page.locator("#score").filter({ hasText: "1" }).waitFor();
  await keyboard.press("KeyV");
  await keyboard.press("KeyK");
  await page.locator("[data-month='5']").tap();
  await keyboard.press("KeyB");
  await page.locator("#place").getByText("Над долиной").waitFor();
  const menu = page.locator("#paper");
  const saved = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem("winter-spells.v1")!));
  const before = await saved();
  assert.equal(before.house, houses[2].id);
  await keyboard.press("Escape");
  await menu.getByRole("button", { name: "Начать заново" }).tap();
  await menu.getByRole("button", { name: "Отмена" }).waitFor();
  assert.equal(await menu.locator(":focus").textContent(), "Отмена");
  await page.waitForTimeout(335);
  await picture("confirm");
  await keyboard.press("Enter");
  await menu.getByRole("button", { name: "Начать заново" }).waitFor();
  assert.deepEqual(await saved(), before);
  await menu.getByRole("button", { name: "Начать заново" }).tap();
  await menu.getByRole("button", { name: "Да, начать заново" }).tap();
  await welcome.waitFor();
  assert.equal(await page.locator("#insignia").isVisible(), false);
  assert.equal(await page.locator("#name").textContent(), "Мира");
  assert.equal(await page.locator("#score").textContent(), "0");
  assert.equal(await page.locator("#date").textContent(), "1 сентября");
  assert.equal((await saved()).muted, true);
  await picture("newGame");
  await page.reload();
  await page.waitForSelector("#loading", { state: "detached" });
  await welcome.tap();
  await panel.getByRole("button", { name: /Лунолесье/ }).tap();
  assert.equal((await saved()).house, houses[1].id);
  console.log(
    "Проверены отмена без потери данных, новая игра во время полёта, звук и смена факультета",
  );
  assert.deepEqual(errors, []);
  console.log(
    "Проверены прогулка до мельницы, проход внутрь, выход и дорога во двор",
  );
} finally {
  await browser.close();
}
