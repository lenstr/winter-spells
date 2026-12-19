import { strict as assert } from "node:assert";
import { mkdir } from "node:fs/promises";
import { accelerateWalks, openGame } from "./browser";
import { loadSave } from "../src/rules";
import { months, schoolDate } from "../src/calendar";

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

async function changeMonth(month: number) {
  await toggle.tap();
  await calendar
    .getByRole("button", { name: months[month][0], exact: true })
    .tap();
  await checkDate(month * 7);
}

async function next() {
  await key("KeyK");
  await calendar.locator("[data-action=next-day]").click();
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
  const original = await page.evaluateHandle(() =>
    document.getElementById("world")!,
  );
  await picture("autumn");
  await key("Escape");
  await page.locator("#paper [data-action=calendar]").click();
  assert.equal(await calendar.locator("[data-month]").count(), 12);
  await key("ArrowRight");
  await key("Enter");
  await checkDate(21);
  await picture("winter");
  await changeMonth(6);
  await picture("spring");
  await changeMonth(9);
  await picture("summer");
  await changeMonth(11);
  for (let day = 78; day <= 84; day++) {
    await next();
    await checkDate(day % 84);
  }
  assert.ok(
    await original.evaluate(
      (node) => node === document.getElementById("world"),
    ),
  );
  await original.dispose();
  await changeMonth(4);
  await next();
  await page.reload();
  await page.waitForSelector("#loading", { state: "detached" });
  await checkDate(29);
  await page.evaluate(accelerateWalks);
  await travel("lake");
  await picture("frozen");
  await page.keyboard.down("KeyW");
  await page.keyboard.down("ShiftLeft");
  await page.evaluate(async () => {
    for (let i = 0; i < 11; i++) {
      await new Promise((resolve) => requestAnimationFrame(resolve));
    }
  });
  await page.keyboard.up("KeyW");
  await page.keyboard.up("ShiftLeft");
  await changeMonth(7);
  const jump = page.locator("#jump");
  await page.waitForFunction(
    () =>
      document.getElementById("jump")?.getAttribute("aria-disabled") === "true",
  );
  await picture("thaw");
  await changeMonth(3);
  await page.locator("#jump[aria-disabled=false]").waitFor();
  await changeMonth(0);
  await travel("lake");
  await picture("pier");
  assert.equal(await jump.getAttribute("aria-disabled"), "false");
  await page.locator("#context").filter({ hasText: "Тим" }).waitFor();
  await key("KeyF");
  await page.locator("[data-action=ice]").click();
  await page.locator("#objective").filter({ hasText: "Поймано" }).waitFor();
  await changeMonth(4);
  assert.match(await page.locator("#objective").innerText(), /Поймано/);
  assert.deepEqual(errors, []);
  console.log(
    "Проверены календарь, смена года, сохранение, оттепель под ногами, пристань и задание Тима",
  );
} finally {
  await browser.close();
}
