import { strict as assert } from "node:assert";
import { openGame } from "./browser";
const { page, browser, snapshot, travel, errors } = await openGame(1280, 720);
const keys = page.keyboard;
async function waitText(selector: string, content: string, timeout = 8000) {
  await page.waitForFunction(
    ([selector, content]) =>
      document.querySelector(selector)?.textContent?.includes(content),
    [selector, content],
    { timeout },
  );
}
async function result() {
  await page.locator("#modal:not([hidden])").waitFor({ timeout: 5000 });
  assert.match(
    await page.locator("#paper-title").innerText(),
    /Печать получена|Часы пробили/,
  );
  await keys.press("Escape");
}
try {
  await keys.press("Tab");
  await waitText("#name", "Лев");
  await keys.press("KeyC");
  await waitText("#score", "1");
  await keys.down("Shift");
  await keys.down("KeyW");
  await page.waitForTimeout(1400);
  await snapshot("run");
  await waitText("#place", "Большой зал", 17500);
  await keys.up("KeyW");
  await keys.up("Shift");
  await snapshot("landing");
  await travel("hall");
  await page.waitForTimeout(750);
  await keys.press("KeyF");
  await waitText("#meter", "книги");
  for (let i = 0; i < 90; i++) {
    await keys.press("KeyC");
    await page.waitForTimeout(170);
    if (await page.locator("#modal").isVisible()) {
      break;
    }
  }
  await result();
  console.log("Пройдены лестница и зал");
  await travel("stars");
  await keys.press("KeyF");
  await waitText("#meter", "Удерживайте");
  for (let i = 0; i < 3; i++) {
    await keys.down("KeyC");
    await waitText("#meter", "Отпустите сейчас");
    if (i === 0) {
      await snapshot("lift");
    }
    await keys.up("KeyC");
    if (i === 2) {
      break;
    }
    await waitText("#meter", "Удерживайте");
    await page.waitForTimeout(1680);
  }
  await result();
  console.log("Пройдена обсерватория");
  await travel("bells");
  await keys.press("KeyF");
  for (let round = 0; round < 3; round++) {
    await waitText("#beat", "Слушайте");
    const notes = await page.evaluate(async () => {
      const notes: string[] = [];
      const beat = document.getElementById("beat")!;
      while (beat.textContent === "Слушайте") {
        const value =
          document.querySelector<HTMLElement>("[data-note].lit")?.dataset.note;
        if (value !== undefined && notes.at(-1) !== value) {
          notes.push(value);
        }
        await new Promise((resolve) => requestAnimationFrame(resolve));
      }
      return notes;
    });
    assert.equal(notes.length, 3 + round);
    for (const note of notes) {
      await keys.press("Digit" + (Number(note) + 1));
      await page.waitForTimeout(185);
    }
    console.log("Мелодия", round + 1, notes);
  }
  await result();
  await travel("yard");
  await snapshot("victory");
  await page.locator('[data-destination="talk-mentor"]').click();
  await page.locator('[data-action="claim"]').click();
  await waitText("#message", "Награда · Тайна лунных часов");
  await page.reload();
  await page.waitForSelector("#loading", { state: "detached" });
  await waitText("#name", "Лев");
  await waitText("#score", "1");
  await keys.press("KeyM");
  await waitText("#paper", "3 / 3");
  assert.deepEqual(errors, []);
  console.log("Все печати, герой и звезда сохранились после перезагрузки");
} catch (error) {
  await snapshot("failure");
  throw error;
} finally {
  await browser.close();
}
