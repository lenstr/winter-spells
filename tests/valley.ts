import { strict as assert } from "node:assert";
import { openGame } from "./browser";

const { page, browser, travel, errors } = await openGame(960, 540);
const keys = page.keyboard;
const paper = page.locator("#paper");

// Advance the game's clock by a fixed amount per rendered frame. Other
// requestAnimationFrame users receive the same timestamp for the same frame.
function accelerateWalks() {
  const request = window.requestAnimationFrame.bind(window);
  let frame = -1;
  let simulated = performance.now();
  window.requestAnimationFrame = (callback) =>
    request((timestamp) => {
      if (timestamp !== frame) {
        frame = timestamp;
        simulated += 85;
      }
      callback(simulated);
    });
}

async function reloadGame() {
  await page.reload();
  await page.waitForSelector("#loading", { state: "detached", timeout: 18000 });
  await page.evaluate(accelerateWalks);
}

async function waitText(selector: string, text: string) {
  await page.locator(selector).filter({ hasText: text }).waitFor();
}

async function action(name: string) {
  await paper.locator(`[data-action="${name}"]`).click();
  await page.locator("#modal").waitFor({ state: "hidden" });
}

async function talk(name: string, choice: string) {
  await waitText("#context", name);
  await keys.press("KeyF");
  await waitText("#paper h2", name);
  await action(choice);
}

async function beacons() {
  await travel("hut");
  await talk("Рун Вяз", "accept");
  await waitText("#objective", "Маяки · 0 / 3");
  const stops = ["stones", "crystals", "mill"];
  for (const [i, stop] of stops.entries()) {
    await travel(stop);
    await waitText("#context", "Зажечь маяк");
    await keys.press(i === 1 ? "Space" : "KeyF");
    const objective = i === 2 ? "Вернитесь к Руну" : `Маяки · ${i + 1} / 3`;
    await waitText("#objective", objective);
    console.log("Зажжён маяк", stop);
    if (i === 0) {
      await reloadGame();
      await waitText("#objective", objective);
    }
  }
  await travel("hut");
  await talk("Рун Вяз", "claim");
  await waitText("#message", "Награда · Огни долины");
}

async function lake() {
  await travel("lake");
  await talk("Тим", "ice");
  await waitText("#objective", "Поймано · 0 / 7");
  const meter = page.locator("#meter");
  const score = page.locator("#objective");
  const caught = new Set<number>();
  // The fireflies circle the lake. Cast at the one nearest the middle of
  // the view, then give the others time to come into range.
  for (let i = 0; i < 120 && (await meter.isVisible()); i++) {
    await keys.press("Space");
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(resolve)),
    );
    const progress = (await score.innerText()).match(/Поймано · (\d+) \/ 7/);
    if (progress) {
      caught.add(Number(progress[1]));
    }
  }
  await waitText("#message", "Все огоньки пойманы");
  for (let i = 1; i < 7; i++) {
    assert.ok(caught.has(i), `Пропущен огонёк ${i}`);
  }
  await talk("Тим", "claim");
  await waitText("#message", "Награда · Светлячки на льду");
  console.log("Пойманы семь светлячков, получена награда Тима");
}

async function owlPost() {
  await travel("owls");
  await waitText("#context", "Взять письмо");
  await keys.press("KeyF");
  await waitText("#objective", "Отнесите письмо в сад");
  await reloadGame();
  await keys.press("KeyJ");
  const letter = paper.locator(".row").filter({ hasText: "Совиная почта" });
  assert.equal(await letter.getAttribute("data-action"), "garden");
  await letter.click();
  await page.waitForFunction(
    () =>
      document
        .getElementById("context")
        ?.textContent?.includes("Разбудить цветок"),
    undefined,
    { timeout: 35000 },
  );
  await keys.press("Space");
  await waitText("#message", "Награда · Совиная почта");
  console.log(
    "Письмо сохранилось после перезагрузки, лунная роза распустилась",
  );
}

async function checkJournal() {
  await keys.press("KeyJ");
  await waitText("#paper .summary", "Награды · 3 / 6");
  const done = paper.locator(".row.complete");
  assert.deepEqual(await done.locator("strong").allTextContents(), [
    "Огни долины",
    "Светлячки на льду",
    "Совиная почта",
  ]);
  const record = await done
    .filter({ hasText: "Светлячки на льду" })
    .locator("small")
    .innerText();
  assert.match(record, /\d+\.\d с/);
  await keys.press("Escape");
  return record;
}

try {
  await page.evaluate(accelerateWalks);
  await keys.press("Escape");
  await paper.locator('[data-action="graphics"]').click();
  await keys.press("Escape");
  await beacons();
  await lake();
  await owlPost();
  const record = await checkJournal();
  await reloadGame();
  assert.equal(await checkJournal(), record);
  assert.deepEqual(errors, []);
  console.log("Три задания и рекорд озера сохранились после перезагрузки");
} catch (error) {
  console.error(await page.locator("#hud").innerText());
  if (await paper.isVisible()) {
    console.error(await paper.innerText());
  }
  throw error;
} finally {
  await browser.close();
}
