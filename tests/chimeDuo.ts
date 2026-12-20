import { strict as assert } from "node:assert";
import { riddles } from "../src/chime/story";
import { loadSave } from "../src/rules";
import { openGame } from "./browser";

const { page, browser, errors } = await openGame(1440, 810);
const { clock, keyboard } = page;
const left = page.frameLocator('iframe[name="winter-first"]');
const right = page.frameLocator('iframe[name="winter-second"]');
const first = left.locator("#chime");
const second = right.locator("#chime");

async function advance(count: number) {
  for (let frame = 0; frame < count; frame++) {
    await clock.fastForward(80);
  }
}

async function stages() {
  const saves = await page.evaluate(() =>
    ["winter-spells.v1", "winter-spells.second.v1"].map((key) =>
      localStorage.getItem(key),
    ),
  );
  return saves.map((record) => loadSave(record).chime);
}

async function start() {
  const time = new Date(2026, 8, 2, 9);
  await clock.install({ time });
  await clock.pauseAt(new Date(time.getTime() + 5000));
  await page.evaluate(
    (profile) => {
      localStorage.setItem("winter-spells.v1", JSON.stringify(profile));
      localStorage.setItem(
        "winter-spells.second.v1",
        JSON.stringify({ ...profile, house: "star" }),
      );
      location.hash = "duo";
    },
    { ...loadSave(null), house: "wing", chime: "bells" },
  );
  await page.reload();
  for (const view of [left, right]) {
    await view
      .locator("#loading.ready")
      .waitFor({ state: "attached", timeout: 26000 });
  }
  await advance(16);
}

async function visitTower() {
  await keyboard.press("KeyY");
  await advance(3);
  assert.ok(await right.locator("[data-action=chime-guide]").isVisible());
  assert.ok(await left.locator("#paper").isHidden());
  await keyboard.press("Enter");
  await keyboard.press("KeyJ");
  await keyboard.press("KeyF");
  await advance(4);
  const routes = [left, right].map((view) => view.locator("#routeCompass"));
  for (const route of routes) {
    assert.ok(await route.isVisible());
  }
  await keyboard.down("KeyL");
  await keyboard.down("KeyG");
  try {
    for (let step = 0; step < 32; step++) {
      await advance(5);
      if ((await routes[0].isHidden()) && (await routes[1].isHidden())) {
        break;
      }
    }
  } finally {
    await keyboard.up("KeyG");
    await keyboard.up("KeyL");
  }
  await advance(5);
  for (const view of [left, right]) {
    assert.match(
      await view.locator("#context").innerText(),
      /Разгадать записку/,
    );
  }
}

try {
  await start();
  await visitTower();
  await keyboard.press("Enter");
  await advance(6);
  assert.ok(await first.isHidden());
  assert.ok(await second.isVisible());
  await keyboard.press("KeyF");
  await keyboard.press("Digit3");
  await advance(5);
  assert.equal(await first.locator("h2").innerText(), riddles[1].text);
  assert.equal(await second.locator("h2").innerText(), riddles[0].text);

  // Both screens are answering different questions on the same keyboard.
  for (const code of ["Backslash", "BracketLeft", "BracketRight"]) {
    await keyboard.press(code);
    await advance(6);
    assert.equal(await first.locator("h2").innerText(), riddles[1].text);
  }
  assert.equal(await second.getAttribute("data-phase"), "solved");
  assert.deepEqual(await stages(), ["bells", "stones"]);
  await page.screenshot({ path: "test-results/chime/duo.jpg", quality: 92 });
  await keyboard.press("Enter");
  await advance(3);
  assert.ok(await right.locator("#routeCompass").isVisible());
  assert.ok(await first.isVisible());
  assert.deepEqual(errors, []);
  console.log(
    "Тринадцатый звон · отдельные загадки и сохранения у обоих игроков",
  );
} finally {
  await browser.close();
}
