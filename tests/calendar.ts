import { strict as assert } from "node:assert";
import { mkdir } from "node:fs/promises";
import { accelerateWalks, openGame } from "./browser";
import { loadSave } from "../src/rules";
import { daysPerYear, months, schoolDate } from "../src/calendar";

const { browser, page, errors, travel } = await openGame(1280, 720, true);
const key = (name: string) => page.keyboard.press(name);
const toggle = page.locator("#calendar");
const calendar = page.locator("#paper[data-view=calendar]");
const storageKey = "winter-spells.v1";

async function checkDate(day: number) {
  const date = schoolDate(day);
  assert.equal(await toggle.getAttribute("data-season"), date.season);
  assert.equal(await page.locator("#date").textContent(), date.label);
  assert.equal(await page.locator("#modal").isHidden(), true);
  const raw = await page.evaluate((id) => localStorage.getItem(id), storageKey);
  const save = loadSave(raw);
  assert.equal(save.day, day);
  assert.equal(save.caught.length, 1);
}

// Changing the date is only possible through a night's sleep. Exercise
// seasonal scenes here by resuming real saves at different dates.
async function resume(day: number) {
  const raw = await page.evaluate((id) => localStorage.getItem(id), storageKey);
  const save = loadSave(raw);
  save.day = day;
  await page.evaluate(
    ({ id, data }) => localStorage.setItem(id, JSON.stringify(data)),
    { id: storageKey, data: save },
  );
  await page.reload();
  await page.waitForSelector("#loading", { state: "detached", timeout: 18000 });
  await checkDate(day);
  await page.evaluate(accelerateWalks);
}

async function checkCalendar(day: number, close: "Escape" | "KeyK") {
  const date = schoolDate(day);
  const before = await page.evaluate(
    (id) => localStorage.getItem(id),
    storageKey,
  );
  const activeDate = calendar.locator('[aria-current="date"]');
  assert.equal(await calendar.locator(".vignette").count(), 4);
  assert.equal(await calendar.locator("[data-month]").count(), 12);
  assert.equal(
    await calendar.locator("[data-month][aria-current]").textContent(),
    months[date.month][0],
  );
  assert.equal(await calendar.locator(".calendar-days li").count(), 7);
  assert.equal(await activeDate.getAttribute("aria-label"), date.label);
  assert.equal(await calendar.locator("button").count(), 1);
  assert.equal(
    await calendar.locator("button").getAttribute("data-action"),
    "close",
  );
  await calendar.locator(".vignette").last().tap();
  await calendar.locator('[data-month="5"]').tap();
  await calendar.locator(".calendar-days li").nth(3).tap();
  await key("ArrowRight");
  await key("ArrowDown");
  assert.equal(await activeDate.isVisible(), true);
  assert.equal(await activeDate.getAttribute("aria-label"), date.label);
  await key(close);
  await checkDate(day);
  assert.equal(
    await page.evaluate((id) => localStorage.getItem(id), storageKey),
    before,
  );
}

async function leavePier() {
  await page.keyboard.down("KeyW");
  await page.keyboard.down("ShiftLeft");
  await page.evaluate(async () => {
    for (let i = 0; i < 11; i++) {
      await new Promise((resolve) => requestAnimationFrame(resolve));
    }
  });
  await page.keyboard.up("KeyW");
  await page.keyboard.up("ShiftLeft");
}

async function picture(name: string) {
  await page.waitForTimeout(540);
  await page.screenshot({
    path: `test-results/calendar/${name}.jpg`,
    quality: 91,
    type: "jpeg",
  });
}

try {
  await mkdir("test-results/calendar", { recursive: true });
  await key("KeyC");
  await checkDate(0);
  await picture("autumn");
  await key("Escape");
  await page.locator("#paper [data-action=calendar]").click();
  await picture("almanac");
  await checkCalendar(0, "KeyK");

  await resume(29);
  await picture("winter");
  await toggle.tap();
  await checkCalendar(29, "Escape");
  await travel("lake");
  await picture("frozen");
  await leavePier();
  const jump = page.locator("#jump");
  assert.equal(await jump.getAttribute("aria-disabled"), "false");

  await resume(49);
  await picture("spring");
  await travel("lake");
  await leavePier();
  await page.locator("#jump[aria-disabled=true]").waitFor();
  await picture("thaw");

  await resume(daysPerYear - 1);
  await picture("summer");
  await key("KeyK");
  await checkCalendar(daysPerYear - 1, "KeyK");
  await resume(0);
  await travel("lake");
  await picture("pier");
  assert.equal(await jump.getAttribute("aria-disabled"), "false");
  await page.locator("#context").filter({ hasText: "Тим" }).waitFor();
  await key("KeyF");
  await page.locator("[data-action=ice]").click();
  await page.locator("#objective").filter({ hasText: "Поймано" }).waitFor();
  await key("KeyK");
  await key("Escape");
  assert.match(await page.locator("#objective").innerText(), /Поймано/);
  assert.deepEqual(errors, []);
  console.log(
    "Проверены календарь без выбора даты, четыре сезона, сохранение, лёд, вода и задание Тима",
  );
} finally {
  await browser.close();
}
