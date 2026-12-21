import { strict as assert } from "node:assert";
import type { FrameLocator } from "playwright-core";
import { accelerateWalks, openGame, testEngine } from "./browser";

const { page, browser, errors } = await openGame(
  1500,
  850,
  false,
  testEngine,
  true,
  true,
);
const { keyboard } = page;
const left = page.frameLocator('iframe[name="winter-first"]');
const right = page.frameLocator('iframe[name="winter-second"]');
const firstName = "Тимофей";
const secondName = "Снежинка";

async function position(index: number, frames: number) {
  return page.evaluate(
    async ({ index, frames }) => {
      const host = window as Window & {
        winterSpellsPlayers?: { avatar: Float32Array }[];
      };
      for (let i = 0; i < frames; i++) {
        await new Promise(requestAnimationFrame);
      }
      const { avatar } = host.winterSpellsPlayers![index];
      return { x: avatar[0], z: avatar[2] };
    },
    { index, frames },
  );
}

async function start() {
  await page.evaluate(() => {
    location.hash = "duo";
  });
  await page.reload();
  for (const view of [left, right]) {
    await view
      .locator("#loading")
      .waitFor({ state: "detached", timeout: 26000 });
    await view.locator("#creator[open]").waitFor();
    assert.ok(await view.locator("#sorting").isHidden());
    await view.locator("body").evaluate(accelerateWalks);
  }
  await page.screenshot({ path: "test-results/workshop/duo-creator.jpg" });
}

async function admit(view: FrameLocator, name: string, house: string) {
  const field = view.locator("#heroName");
  await field.fill("");
  await keyboard.insertText(name);
  assert.equal(await field.inputValue(), name);
  await keyboard.press("Enter");
  await view.locator("#sorting[data-stage=opening]").waitFor();
  assert.ok((await view.locator("#roll").textContent())?.includes(name));
  await view.locator("#skipSorting").click();
  await view.locator(`button[data-house="${house}"]`).click();
  await view.locator("#skipSorting").click();
  await view.locator("#hud").waitFor();
  assert.equal(await view.locator("#name").textContent(), name);
}

async function crossFocus() {
  const field = right.locator("#heroName");
  await left.locator("#player").focus();
  const start = await position(0, 6);
  await keyboard.down("KeyW");
  await position(0, 6);
  // A real key-up can land in the other frame. The first player must stop.
  await field.focus();
  await keyboard.up("KeyW");
  const stopped = await position(0, 12);
  assert.ok(stopped.z < start.z - 0.4);
  await field.fill("");
  await keyboard.type("asdmw");
  assert.equal(await field.inputValue(), "asdmw");
  await keyboard.press("Backspace");
  assert.equal(await field.inputValue(), "asdm");
  const typed = await position(0, 9);
  console.log("Переход между экранами", { start, stopped, typed });
  assert.ok(
    Math.hypot(stopped.z - typed.z, stopped.x - typed.x) < 0.06,
    "Клавиша первого игрока осталась зажатой при вводе имени второго",
  );
  assert.ok(await left.locator("#modal").isHidden());
  assert.equal(await left.locator("#name").textContent(), firstName);
}

async function reloadProfiles() {
  await page.reload();
  for (const [view, name, partner] of [
    [left, firstName, secondName],
    [right, secondName, firstName],
  ] as const) {
    await view
      .locator("#loading")
      .waitFor({ state: "detached", timeout: 26000 });
    await view.locator("#hud").waitFor();
    assert.ok(await view.locator("#creator").isHidden());
    assert.ok(await view.locator("#sorting").isHidden());
    assert.equal(await view.locator("#name").textContent(), name);
    await view.locator("#partnerName").filter({ hasText: partner }).waitFor();
    await view.locator("body").evaluate(accelerateWalks);
  }
  await page.screenshot({ path: "test-results/workshop/duo-created.jpg" });
  const [first, second] = await Promise.all([position(0, 4), position(1, 4)]);
  await keyboard.down("ArrowRight");
  await position(1, 6);
  await keyboard.up("ArrowRight");
  const [still, moved] = await Promise.all([position(0, 8), position(1, 8)]);
  assert.ok(moved.x > second.x + 0.4 && Math.abs(still.x - first.x) < 0.02);
}

async function separateInventories() {
  await keyboard.press("Minus");
  await keyboard.press("Equal");
  await keyboard.press("KeyF");
  assert.ok(await left.locator("#pinInventory").isChecked());
  assert.ok(!(await right.locator("#pinInventory").isChecked()));
  await keyboard.press("Escape");
  await keyboard.press("KeyH");
  assert.ok(await left.locator("#inventoryTray").isVisible());
  assert.ok(await right.locator("#inventoryTray").isHidden());
  await right.locator("#inventory").click();
  await keyboard.press("Enter");
  await keyboard.press("KeyH");
  assert.ok(await right.locator("#inventoryTray").isVisible());
  const positions = await page.evaluate(() =>
    ["winter-spells.v1", "winter-spells.second.v1"].map(
      (key) => JSON.parse(localStorage.getItem(key)!).inventoryTray,
    ),
  );
  assert.deepEqual(positions, [
    { x: 1, y: 0 },
    { x: 0, y: 0 },
  ]);
  await page.screenshot({ path: "test-results/workshop/duo-inventory.jpg" });
}

try {
  await start();
  await left.locator('[data-part="slot"][data-option="1"]').click();
  await left.locator('[data-part="robe"][data-option="4"]').click();
  assert.equal(await right.locator("#heroName").inputValue(), "Лина");
  await admit(left, firstName, "wing");
  await crossFocus();
  await right.locator('[data-part="robe"][data-option="3"]').click();
  await admit(right, secondName, "grove");
  const profiles = await page.evaluate(() =>
    ["winter-spells.v1", "winter-spells.second.v1"].map((key) => {
      const { profile, house } = JSON.parse(localStorage.getItem(key)!);
      return [profile.name, profile.slot, profile.robe, house];
    }),
  );
  assert.deepEqual(profiles, [
    [firstName, 1, 4, "wing"],
    [secondName, 0, 3, "grove"],
  ]);
  await reloadProfiles();
  await separateInventories();
  assert.deepEqual(errors, []);
  console.log(
    "Проверены два имени, выбор факультетов и нарядов, сохранение и раздельное управление",
  );
} finally {
  await browser.close();
}
