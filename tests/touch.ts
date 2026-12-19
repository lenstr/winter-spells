import { strict as assert } from "node:assert";
import { openGame } from "./browser";
const { page, browser, snapshot, errors } = await openGame(844, 390, true);
try {
  await snapshot("touch-landscape");
  await page.locator("#player").tap();
  assert.equal(await page.locator("#name").textContent(), "Лев");
  await page.locator("#map").tap();
  await page.locator("[data-action=bells]").tap();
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
  await page.waitForFunction(
    () => document.querySelector("#place")?.textContent === "Зимний двор",
  );
  await page.waitForFunction(
    () =>
      !document.getElementById("objective")?.textContent?.includes("В пути"),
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
