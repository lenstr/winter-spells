import { strict as assert } from "node:assert";
import { ingredients } from "../src/alchemy";
import { campaignProfile, openGame } from "./browser";

const { page, browser, snapshot, errors, travel, followRoute } = await openGame(
  1280,
  720,
  true,
);
const screen = page.locator("#cauldron");
async function formula(photo: string) {
  await page.waitForTimeout(451);
  const formula = page.locator(".formula");
  assert.ok(
    await formula.evaluate(
      (node) => node.scrollHeight <= node.clientHeight + 1,
    ),
  );
  await page.screenshot({ path: "test-results/" + photo + ".png" });
}
async function point(number: number) {
  const node = screen.locator('[data-node="' + number + '"] circle');
  const box = await node.boundingBox();
  assert.ok(box);
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

try {
  await travel("brew");
  const prompt = page.locator("#context").filter({ hasText: "Сварить зелье" });
  await prompt.waitFor();
  await snapshot("cottage");
  await page.keyboard.press("KeyF");
  await screen.waitFor();
  await page.keyboard.press("Escape");
  await screen.waitFor({ state: "hidden" });
  await prompt.tap();
  await formula("brew-recipe");
  for (let stage = 0; stage < 3; stage++) {
    assert.equal(
      await screen.locator("small").textContent(),
      "Выберите ингредиент",
    );
    const clue = await screen.locator("p").innerText();
    const id = ingredients.findIndex((item) => item.riddle === clue);
    assert.ok(id >= 0);
    if (stage === 0) {
      await screen
        .locator('[data-ingredient="' + ((id + 1) % 3) + '"]')
        .click();
      await screen.locator("small").filter({ hasText: "Ещё раз" }).waitFor();
      await screen.locator('[data-ingredient="' + id + '"]').click();
    } else {
      await page.keyboard.press("Digit" + (id + 1));
    }
    await screen.locator("#rune").waitFor();
    await formula("brew-rune-" + stage);
    for (const [index, n] of ingredients[id].path.entries()) {
      const target = await point(n);
      if (stage === 0) {
        await page.mouse.move(target.x, target.y, { steps: 4 });
        if (index === 0) {
          await page.mouse.down();
        }
      } else if (stage === 1) {
        await page.touchscreen.tap(target.x, target.y);
      } else {
        await page.keyboard.press("Digit" + n);
      }
    }
    await page.mouse.up();
    await screen.locator("#rune").waitFor({ state: "detached" });
    if (stage < 2) {
      await screen.locator(".formula[data-phase=ingredient]").waitFor();
      assert.equal(
        await screen.locator("small").textContent(),
        "Выберите ингредиент",
      );
    }
    console.log("Пройдена руна", ingredients[id].rune);
    if (stage === 0) {
      await page.setViewportSize({ width: 390, height: 844 });
      await formula("brew-portrait");
    }
    if (stage === 1) {
      await page.setViewportSize({ width: 844, height: 390 });
      await formula("brew-landscape");
    }
  }
  await page.setViewportSize({ width: 1280, height: 720 });
  await formula("brew-win");
  await screen.locator("[data-finish=lake]").click();
  await followRoute();
  await page.locator("#place").filter({ hasText: "Лунное озеро" }).waitFor();
  await page.locator("#context").filter({ hasText: "Тим" }).waitFor();
  await snapshot("aurora");
  await page.reload();
  await page.waitForSelector("#loading", { state: "detached" });
  await page.keyboard.press("Escape");
  const sky = page.locator("[data-action=sky]");
  await sky.filter({ hasText: "Северное сияние" }).waitFor();
  await sky.click();
  await sky.filter({ hasText: "По сезону" }).waitFor();
  await page.keyboard.press("Escape");
  await page.keyboard.press("KeyJ");
  await page
    .locator("#paper .summary")
    .filter({ hasText: campaignProfile ? "6 / 7" : "1 / 7" })
    .waitFor();
  assert.deepEqual(errors, []);
  console.log("Награда, смена неба и сохранение работают");
} finally {
  await browser.close();
}
