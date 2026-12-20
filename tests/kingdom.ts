import { strict as assert } from "node:assert";
import { loadSave } from "../src/rules";
import { firstDecember } from "../src/friendship/story";
import { openGame, accelerateWalks } from "./browser";

const width = Number(process.env.WIDTH ?? 1280);
const height = Number(process.env.HEIGHT ?? 720);
const { page, browser, errors, travel } = await openGame(
  width,
  height,
  width < 768,
);
const { keyboard } = page;
const context = page.locator("#context");
const paper = page.locator("#paper");

async function capture(name: string) {
  await page.screenshot({
    path: `test-results/kingdom/${width}-${name}.jpg`,
    quality: 92,
    animations: "disabled",
  });
  console.log(name, await context.textContent());
}

async function advance(count: number) {
  await page.evaluate(async (frames) => {
    for (let i = 0; i < frames; i++) {
      await new Promise(requestAnimationFrame);
    }
  }, count);
}

async function forwardTo(label: string) {
  await keyboard.down("KeyW");
  try {
    await context.filter({ hasText: label }).waitFor({ timeout: 18000 });
  } finally {
    await keyboard.up("KeyW");
  }
}

async function choice(action: string) {
  await paper.locator(`.reef-talk [data-action="${action}"]`).click();
}

async function talk(label: string, id: string) {
  await keyboard.press("KeyF");
  await paper.locator(".reef-talk").waitFor();
  assert.equal(await paper.locator("h2").innerText(), label);
  await advance(12);
  await capture(id);
  const line = await paper.locator("p").innerText();
  await choice(id === "king" ? "reef-bracelet" : "ask");
  await advance(10);
  assert.notEqual(await paper.locator("p").innerText(), line);
  await capture(id + "-reply");
}

async function dive() {
  await keyboard.press("KeyF");
  await context.filter({ hasText: "Всплыть" }).waitFor();
  await advance(20);
  assert.ok(await page.locator("#actions").isHidden());
  assert.equal(await page.locator(".sign:not(.reef):visible").count(), 0);
}

try {
  await page.evaluate(
    (save) => localStorage.setItem("winter-spells.v1", JSON.stringify(save)),
    {
      ...loadSave(null),
      house: "wing",
      friendship: "dive",
      day: firstDecember,
    },
  );
  await page.reload();
  await page.locator("#hud").waitFor();
  await page.evaluate(accelerateWalks);
  await travel("lake");
  await forwardTo("Нырнуть");
  await dive();
  await capture("palace");
  await page.locator(".sign.reef").click();
  await paper.locator(".reef-talk").waitFor();
  assert.equal(await paper.locator("h2").innerText(), "Лира");
  await choice("close");
  await advance(5);
  await forwardTo("Лира");
  await talk("Лира", "guide");
  await choice("close");
  await advance(4);
  await forwardTo("Король");
  await advance(5);
  await capture("throne");
  await talk("Король Нерей", "king");
  await choice("close");
  await advance(5);
  await keyboard.press("KeyF");
  await choice("reef-exit");
  await advance(22);
  assert.match(await context.innerText(), /Нырнуть/);
  await capture("return");
  await dive();
  await keyboard.down("KeyS");
  try {
    await advance(114);
  } finally {
    await keyboard.up("KeyS");
  }
  assert.match(await context.innerText(), /Всплыть/);
  await capture("edge");
  await keyboard.press("KeyF");
  await advance(22);
  assert.match(await context.innerText(), /Нырнуть/);
  assert.deepEqual(errors, []);
  console.log(
    "Погружение, Лира, Нерей, граница рифа и возврат в полынью проверены",
  );
} catch (error) {
  await capture("failure");
  console.log(await page.locator("#hud").innerText(), errors);
  throw error;
} finally {
  await browser.close();
}
