import { strict as assert } from "node:assert";
import { loadSave } from "../src/rules";
import { firstDecember } from "../src/friendship/story";
import { openGame, accelerateWalks } from "./browser";
import { lightStars } from "./kingdomRoute";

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
    await page.waitForFunction(
      (label) =>
        document
          .querySelector("#context:not([hidden])")
          ?.textContent?.includes(label),
      label,
      { timeout: 18000 },
    );
  } finally {
    await keyboard.up("KeyW");
  }
}

async function choice(action: string) {
  await paper.locator(`.reef-talk [data-action="${action}"]`).click();
}

async function visitWing(key: string, label: string, id: string) {
  await keyboard.down(key);
  try {
    await page.waitForFunction(
      (label) =>
        document.getElementById("context")?.textContent?.includes(label),
      label,
      { timeout: 4500 },
    );
    await advance(2);
  } finally {
    await keyboard.up(key);
  }
  await advance(4);
  await keyboard.press("KeyF");
  if (id === "harp") {
    const recital = page.locator("#recital[data-instrument=harp]");
    await recital.waitFor();
    await recital.locator('[data-note="0"]').first().click();
    await capture(id);
    await keyboard.press("Escape");
    await recital.waitFor({ state: "hidden" });
    return;
  }
  await advance(15);
  await capture(id);
  assert.ok(await context.isHidden());
  assert.equal(await page.locator("#objective").innerText(), "Танец рыбок");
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
  const marker = page.locator(".sign.reef");
  assert.equal(await marker.getAttribute("title"), "Лира");
  const initial = await marker.boundingBox();
  await advance(12);
  const here = await marker.boundingBox();
  assert.ok(initial && here);
  assert.ok(Math.hypot(initial.x - here.x, initial.y - here.y) > 0.5);
  // The target follows Lyra continuously. Click it at its current position
  // without waiting for the animation to become stationary.
  await page.mouse.click(here.x + here.width / 2, here.y + here.height / 2);
  await paper.locator(".reef-talk").waitFor();
  assert.equal(await paper.locator("h2").innerText(), "Лира");
  await choice("close");
  await advance(5);
  await forwardTo("Лира");
  await talk("Лира", "guide");
  await choice("close");
  await advance(4);
  await forwardTo("Страж");
  await advance(15);
  await capture("sentinels");
  await talk("Страж Риф", "guard");
  await choice("close");
  await keyboard.down("KeyW");
  try {
    await page.waitForFunction(
      () =>
        document.getElementById("place")?.textContent === "Жемчужная галерея",
    );
    await advance(16);
  } finally {
    await keyboard.up("KeyW");
  }
  await advance(8);
  assert.notEqual(await marker.getAttribute("title"), "Король Нерей");
  await capture("passage");
  await visitWing("KeyA", "Сыграть на арфе", "harp");
  await visitWing("KeyD", "Позвать рыбок", "coral");
  await keyboard.down("KeyA");
  try {
    await page.waitForFunction(
      () =>
        document.getElementById("place")?.textContent === "Жемчужная галерея",
    );
    await advance(8);
  } finally {
    await keyboard.up("KeyA");
  }
  await advance(5);
  const now = new Date();
  await page.clock.install({ time: now });
  await page.clock.pauseAt(new Date(now.getTime() + 3000));
  async function step(frames: number) {
    for (let i = 0; i < frames; i++) {
      await page.clock.fastForward(85);
    }
  }
  await lightStars(keyboard, step, 0.085, capture);
  await page.clock.resume();
  await page.evaluate(accelerateWalks);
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
