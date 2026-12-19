import { strict as assert } from "node:assert";
import { mkdir } from "node:fs/promises";
import { accelerateWalks, openGame } from "./browser";
import { loadSave } from "../src/rules";
import { daysPerMonth, daysPerYear, months, schoolDate } from "../src/calendar";

const { browser, page, errors, travel } = await openGame(1280, 720, true);
const key = (name: string) => page.keyboard.press(name);
const toggle = page.locator("#calendar");
const calendar = page.locator("#paper[data-view=calendar]");
const confirmDate = calendar.locator('button[data-action="time-travel"]');
const storageKey = "winter-spells.v1";

async function savedGame() {
  const raw = await page.evaluate((id) => localStorage.getItem(id), storageKey);
  return loadSave(raw);
}

async function checkDate(day: number) {
  const date = schoolDate(day);
  assert.equal(await toggle.getAttribute("data-season"), date.season);
  assert.equal(await page.locator("#date").textContent(), date.label);
  assert.equal(await page.locator("#modal").isHidden(), true);
  const save = await savedGame();
  assert.equal(save.day, day);
  assert.equal(save.caught.length, 1);
}

async function resume(day: number) {
  await page.reload();
  await page.waitForSelector("#loading", { state: "detached", timeout: 18000 });
  await checkDate(day);
  await page.evaluate(accelerateWalks);
}

async function checkCalendar(today: number, selection: number) {
  const current = schoolDate(today);
  const chosen = schoolDate(selection);
  assert.equal(await calendar.locator("button[data-month]").count(), 12);
  assert.equal(await calendar.locator("button[data-day]").count(), 7);
  assert.equal(
    await calendar.locator("[data-month][aria-current=true]").textContent(),
    months[current.month][0],
  );
  const currentDate = calendar.locator('[aria-current="date"]');
  if (current.month === chosen.month) {
    assert.equal(
      await currentDate.getAttribute("data-day"),
      String(today % daysPerMonth),
    );
  } else {
    assert.equal(await currentDate.count(), 0);
  }
  assert.equal(
    await calendar
      .locator("[data-month][aria-pressed=true]")
      .getAttribute("data-month"),
    String(chosen.month),
  );
  assert.equal(
    await calendar
      .locator("[data-day][aria-pressed=true]")
      .getAttribute("data-day"),
    String(selection % daysPerMonth),
  );
}

async function chooseDate(today: number, selection: number) {
  await checkCalendar(today, today);
  const date = schoolDate(selection);
  if (schoolDate(today).month !== date.month) {
    await calendar.locator('button[data-month="' + date.month + '"]').tap();
  }
  await calendar
    .locator('button[data-day="' + (selection % daysPerMonth) + '"]')
    .tap();
  await checkCalendar(today, selection);
  assert.equal(await confirmDate.innerText(), "Перейти · " + date.label);
  assert.equal((await savedGame()).day, today);
  assert.equal(
    await page.locator("#date").textContent(),
    schoolDate(today).label,
  );
}

async function cancelChoice(
  today: number,
  selection: number,
  close: "Escape" | "KeyK",
) {
  const before = await savedGame();
  await chooseDate(today, selection);
  await key(close);
  await checkDate(today);
  assert.deepEqual(await savedGame(), before);
}

async function changeDate(today: number, selection: number) {
  await key("KeyK");
  await chooseDate(today, selection);
  await confirmDate.tap();
  await page.locator("#modal").waitFor({ state: "hidden" });
  await page
    .locator("#date")
    .filter({ hasText: schoolDate(selection).label })
    .waitFor({ state: "attached" });
  await checkDate(selection);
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
  await cancelChoice(0, daysPerYear - 1, "KeyK");

  const september2 = 1;
  const december4 = 3 * daysPerMonth + 3;
  await changeDate(0, september2);
  await key("KeyK");
  await cancelChoice(september2, december4, "Escape");
  await changeDate(september2, december4);
  await resume(december4);
  await picture("december-4");

  await changeDate(december4, 29);
  await resume(29);
  await picture("winter");
  await toggle.tap();
  await cancelChoice(29, 49, "Escape");
  await travel("lake");
  await picture("frozen");
  await leavePier();
  const jump = page.locator("#jump");
  assert.equal(await jump.getAttribute("aria-disabled"), "false");

  await changeDate(29, 49);
  await resume(49);
  await picture("spring");
  await travel("lake");
  await leavePier();
  await page.locator("#jump[aria-disabled=true]").waitFor();
  await picture("thaw");

  await changeDate(49, daysPerYear - 1);
  await resume(daysPerYear - 1);
  await picture("summer");
  await key("KeyK");
  await cancelChoice(daysPerYear - 1, 0, "KeyK");
  await changeDate(daysPerYear - 1, 0);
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
    "Проверены переход со 2 сентября на 4 декабря, отмена, четыре сезона, сохранение, лёд, вода и задание Тима",
  );
} finally {
  await browser.close();
}
