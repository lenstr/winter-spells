import { strict as assert } from "node:assert";
import { openGame } from "./browser";
const { page, browser, snapshot, errors, followRoute } = await openGame(
  844,
  390,
  true,
);
const compass = page.locator("#routeCompass");
async function stationaryDistance() {
  const marker = compass.locator("strong");
  await marker.waitFor();
  const first = await marker.innerText();
  await page.evaluate(async () => {
    for (let frame = 0; frame < 24; frame++) {
      await new Promise(requestAnimationFrame);
    }
  });
  assert.ok(await compass.isVisible(), "Маршрут исчез после остановки");
  assert.equal(await marker.innerText(), first, "Герой пошёл без команды");
  return Number.parseInt(first, 10);
}

async function checkManualTravel() {
  await page.locator("#map").tap();
  await page.locator("[data-action=bells]").tap();
  const initial = await stationaryDistance();
  assert.ok(initial > 5);
  await page.keyboard.down("KeyG");
  try {
    await page.waitForFunction((start) => {
      const label = document.querySelector("#routeCompass strong");
      return Number.parseInt(label?.textContent ?? "", 10) < start - 1;
    }, initial);
  } finally {
    await page.keyboard.up("KeyG");
  }
  assert.ok((await stationaryDistance()) < initial);
  await compass.getByRole("button", { name: "Отменить маршрут" }).tap();
  await compass.waitFor({ state: "hidden" });
}

try {
  await snapshot("touch-landscape");
  await page.locator("#player").tap();
  assert.equal(await page.locator("#name").textContent(), "Лев");
  await checkManualTravel();
  await page.locator("#map").tap();
  await page.locator("[data-action=bells]").tap();
  await compass.waitFor();
  await followRoute();
  await page.waitForFunction(
    () => document.querySelector("#place")?.textContent === "Колокольня",
  );
  await page.locator("#context").waitFor();
  await page.locator("#context").tap();
  await page.locator("#beat").waitFor();
  await snapshot("touch-bells");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(600);
  await snapshot("touch-portrait");
  await page.locator("#pause").tap();
  await page.locator("[data-action=graphics]").tap();
  await page.locator("[data-action=close].cta").tap();
  await page.locator("#map").tap();
  await page.locator("[data-action=yard]").tap();
  await followRoute();
  await page.waitForFunction(
    () => document.querySelector("#place")?.textContent === "Двор замка",
  );
  await page.locator("#magic").tap();
  await snapshot("touch-yard");
  await page.locator("#wings").tap();
  await page.locator("#context").filter({ hasText: "Начать гонку" }).waitFor();
  await page.locator("#lower").waitFor();
  await page.waitForTimeout(1700);
  await snapshot("touch-flight");
  await page.locator("#context").tap();
  await page.locator("#objective").filter({ hasText: "Кольца" }).waitFor();
  await page.locator("#wings").tap();
  await page
    .locator("#context")
    .filter({ hasText: "Взлететь на Инее" })
    .waitFor();
  await page.locator("#journal").tap();
  assert.equal(await page.locator("#paper .row").count(), 7);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
