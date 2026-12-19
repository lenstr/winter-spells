import { strict as assert } from "node:assert";
import { campaignProfile, openGame } from "./browser";

const { page, browser, errors, travel } = await openGame(960, 540);
const keys = page.keyboard;

async function waitText(selector: string, text: string) {
  await page.locator(selector).filter({ hasText: text }).waitFor();
}

async function changeAltitude(key: string, upward: boolean, metres: number) {
  await keys.down(key);
  try {
    await page.waitForFunction(
      ({ upward, metres }) => {
        const current = document.querySelector("#objective")?.textContent;
        const match = current?.match(/Высота · (\d+) м/);
        if (!match) {
          return false;
        }
        const height = Number(match[1]);
        return upward ? height >= metres : height <= metres;
      },
      { upward, metres },
    );
  } finally {
    await keys.up(key);
  }
}

async function takeOff() {
  await waitText("#place", "Зимний двор");
  await keys.press("KeyB");
  await waitText("#place", "Над долиной");
  await waitText("#context", "Начать гонку");
  await changeAltitude("Space", true, 30);
  await changeAltitude("KeyC", false, 25);
  console.log("Иней взлетел, набрал высоту и снизился");
}

async function race() {
  await keys.press("KeyF");
  await waitText("#objective", "Кольца · 0 / 9");
  const passed = new Set<number>();
  let held = "";
  const until = Date.now() + 150000;
  // Follow the same arrow the rider sees. Turn in place until the next
  // gate is in front, then fly straight and let the mount adjust height.
  while (Date.now() < until) {
    const { objective, meter, message } = await page.evaluate(() => ({
      objective: document.querySelector("#objective")!.textContent ?? "",
      meter: document.querySelector("#meter")!.textContent?.trim() ?? "",
      message: document.querySelector("#message")!.textContent ?? "",
    }));
    if (message.includes("Гонка пройдена")) {
      console.log(message);
      break;
    }
    const match = objective.match(/Кольца · (\d+) \/ 9/);
    assert.ok(match, "Гонка прервалась. " + message);
    const count = Number(match[1]);
    if (!passed.has(count)) {
      console.log(objective, meter);
      passed.add(count);
    }
    const arrow = meter[0];
    assert.match(arrow, /[↑↖↗↶]/);
    const steer = arrow === "↑" ? "KeyW" : arrow === "↗" ? "KeyD" : "KeyA";
    if (steer !== held) {
      if (held) {
        await keys.up(held);
      }
      await keys.down(steer);
      held = steer;
    }
    await page.waitForFunction(
      ({ objective, arrow }) => {
        const goal = document.querySelector("#objective")!.textContent;
        const heading = document
          .querySelector("#meter")!
          .textContent?.trim()[0];
        return goal !== objective || heading !== arrow;
      },
      { objective, arrow },
      { timeout: 15000 },
    );
  }
  if (held) {
    await keys.up(held);
  }
  assert.deepEqual([...passed], [0, 1, 2, 3, 4, 5, 6, 7, 8]);
  await waitText("#message", "Гонка пройдена");
  await waitText("#context", "Начать гонку");
}

async function land() {
  await keys.press("KeyB");
  await waitText("#questTitle", "Приземление");
  await waitText("#context", "Взлететь на Инее");
  assert.notEqual(await page.locator("#place").innerText(), "Над долиной");
  console.log("Посадка завершена");
}

async function readRecord() {
  await keys.press("KeyJ");
  await waitText(
    "#paper .summary",
    campaignProfile ? "Награды · 5 / 7" : "Награды · 1 / 7",
  );
  const race = page
    .locator("#paper .row.complete")
    .filter({ hasText: "Выше шпилей" });
  const text = await race.locator("small").innerText();
  assert.match(text, /Выполнено · Лучший полёт · \d+,\d\sс/);
  await keys.press("Escape");
  return text;
}

try {
  await takeOff();
  await race();
  await land();
  await keys.press("KeyF");
  await waitText("#place", "Над долиной");
  await travel("hut");
  await waitText("#context", "Рун Вяз");
  console.log("Повторный взлёт и посадка у хижины прошли успешно");
  const record = await readRecord();
  await page.reload();
  await page.waitForSelector("#loading", { state: "detached", timeout: 18000 });
  assert.equal(await readRecord(), record);
  assert.deepEqual(errors, []);
  console.log("Награда и рекорд сохранились после перезагрузки");
} catch (error) {
  console.error(await page.locator("#hud").innerText());
  throw error;
} finally {
  await browser.close();
}
