import { strict as assert } from "node:assert";
import type { Locator } from "playwright-core";
import { openGame } from "./browser";

const { page, browser, errors } = await openGame(1440, 860, true);
const menu = page.locator("#menu #inventory");
const caption = "Показывать инвентарь на экране";
const checkbox = page
  .locator("#paper #pinInventory")
  .and(page.getByRole("checkbox", { name: caption }));
const label = page.getByText(caption);
const tray = page.locator("#inventoryTray");
const grip = page.locator("#inventoryGrip");
const contents = page.locator("#trayContents");

async function reload() {
  await page.reload();
  await page.locator("#loading").waitFor({ state: "detached" });
  await menu.waitFor();
}

async function position() {
  await tray.waitFor();
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
  });
  const box = await tray.boundingBox();
  assert.ok(box);
  const { width, height } = page.viewportSize()!;
  assert.ok(box.x >= 0 && box.x + box.width <= width + 1);
  assert.ok(box.y >= 0 && box.y + box.height <= height + 1);
  return box;
}

async function centerOf(control: Locator) {
  const box = await control.boundingBox();
  assert.ok(box);
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

async function checkTopRow(width: number, height: number) {
  await page.setViewportSize({ width, height });
  const top = await position();
  const quest = await page.locator("#quest").boundingBox();
  const portrait = await page.locator("#player").boundingBox();
  const calendar = await page.locator("#calendar").boundingBox();
  assert.ok(quest && portrait && calendar);
  assert.ok(
    top.y >= quest.y + quest.height || top.x >= quest.x + quest.width,
    `Панель закрывает задание при ширине ${width}`,
  );
  assert.ok(
    calendar.x >= portrait.x + portrait.width,
    `Календарь закрывает имя при ширине ${width}`,
  );
  return top;
}

async function dragByTouch() {
  const { x, y } = await centerOf(grip);
  const input = await page.context().newCDPSession(page);
  try {
    await input.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x, y }],
    });
    for (let step = 1; step <= 8; step++) {
      await input.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x, y: y + ((230 - y) * step) / 8 }],
      });
    }
    await input.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
  } finally {
    await input.detach();
  }
}

try {
  assert.ok(await tray.isHidden());
  await menu.click();
  assert.equal(await checkbox.isChecked(), false);
  await label.click();
  assert.ok(await checkbox.isChecked());
  await page.keyboard.press("Escape");
  const initial = await position();
  assert.ok(initial.y < 860 / 3, "При первом включении предметы вверху");
  assert.match(await contents.innerText(), /Волшебная палочка/i);
  await page.screenshot({ path: "test-results/inventory-hud/top.png" });
  await checkTopRow(320, 568);
  await checkTopRow(486, 768);
  await page.setViewportSize({ width: 1440, height: 860 });
  await position();

  const start = await centerOf(grip);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(380, 685, { steps: 10 });
  await page.mouse.up();
  const moved = await position();
  assert.ok(moved.y > 860 * 0.65, "Мышь перемещает предметы вниз");
  assert.ok(await checkbox.isHidden(), "Перетаскивание не открывает окно");
  await reload();
  const saved = await position();
  assert.ok(Math.abs(saved.x - moved.x) < 2);
  assert.ok(Math.abs(saved.y - moved.y) < 2);
  await page.screenshot({ path: "test-results/inventory-hud/bottom.png" });

  // A long name and a full bag must still fit on a phone-sized screen.
  await page.evaluate(() => {
    const key = "winter-spells.v1";
    const state = JSON.parse(localStorage.getItem(key)!);
    state.profile.name = "Т".repeat(50);
    state.friendship = "dive";
    state.rescue = "pearl";
    state.souvenirs = [0, 1, 2, 3];
    localStorage.setItem(key, JSON.stringify(state));
  });
  await reload();
  await checkTopRow(611, 480);
  const place = await page.locator("#place").boundingBox();
  assert.ok(
    place && place.width > 55 && place.height < 50,
    "У длинного имени остаётся место для названия локации",
  );
  await checkTopRow(486, 768);
  const before = await checkTopRow(390, 844);
  assert.ok(await contents.getByTitle("Браслет Эммы").isVisible());
  await dragByTouch();
  const after = await position();
  assert.ok(after.y < before.y - 100, "Панель следует за пальцем");
  await page.screenshot({ path: "test-results/inventory-hud/phone.png" });

  await page.setViewportSize({ width: 320, height: 568 });
  const narrow = await position();
  assert.equal(await contents.locator("i").count(), 5);
  assert.equal(await contents.locator("strong").innerText(), "+3");
  const row = await contents.boundingBox();
  assert.ok(row);
  assert.ok(row.x >= narrow.x && row.x + row.width <= narrow.x + narrow.width);
  await page.screenshot({ path: "test-results/inventory-hud/narrow.png" });

  await page.setViewportSize({ width: 568, height: 320 });
  await position();
  const icons = await centerOf(contents);
  await page.touchscreen.tap(icons.x, icons.y);
  await page.locator(".satchel").getByText("Браслет Эммы").waitFor();
  assert.ok(await checkbox.isChecked());
  await label.tap();
  assert.equal(await checkbox.isChecked(), false);
  await page.keyboard.press("Escape");
  await tray.waitFor({ state: "hidden" });

  await reload();
  assert.ok(await tray.isHidden());
  await menu.tap();
  assert.equal(await checkbox.isChecked(), false);
  assert.deepEqual(errors, []);
  console.log("Проверены закрепление инвентаря, мышь, касание и сохранение.");
} finally {
  await browser.close();
}
