import { strict as assert } from "node:assert";
import { openGame } from "./browser";
import { outings } from "../src/people/outings";
import { travellers } from "../src/skyway/travellers";
import { loadSave } from "../src/rules";

const { page, browser, errors } = await openGame(1280, 720);
const { clock, keyboard } = page;
const context = page.locator("#context");
const compass = page.locator("#routeCompass");
const panel = page.locator('#paper[data-view="dialogue"]');

async function advance(frames: number) {
  for (let i = 0; i < frames; i++) {
    await clock.fastForward(80);
  }
}

async function capture(label: string) {
  for (const frame of page.frames()) {
    await frame.evaluate(() => {
      for (const animation of document.getAnimations()) {
        if (animation.effect?.getTiming().iterations !== Infinity) {
          animation.finish();
        }
      }
    });
  }
  await page.screenshot({
    path: "test-results/neighbours/" + label + ".jpg",
    quality: 94,
  });
  console.log(
    label,
    await page.locator("#place,#context,#paper-title").allTextContents(),
  );
}

async function press(action: string) {
  const button = page.locator('#paper [data-action="' + action + '"]');
  assert.ok(await button.isVisible(), action);
  await button.evaluate((element: HTMLElement) => element.click());
  await advance(6);
}

async function conversation(name: string) {
  await advance(12);
  const story = outings[name] ?? travellers.find((t) => t.name === name);
  assert.ok(story, name);
  assert.ok(await panel.isVisible(), name);
  assert.equal(await panel.locator("h2").innerText(), name);
  const opening = await panel.locator("p").innerText();
  assert.ok(story.stops.some((stop) => stop.line === opening));
  assert.equal(
    await panel.locator('[data-action="ask"]').innerText(),
    story.question,
  );
  await capture(name);
  await press("ask");
  assert.equal(await panel.locator("p").innerText(), story.reply);
  assert.ok(await panel.locator('[data-action="ask"]').isHidden());
  await keyboard.press("Enter");
  await advance(6);
  assert.ok(await panel.isHidden());
}

async function approach(name: string, maxFrames: number) {
  await keyboard.down("KeyG");
  try {
    for (let i = 0; i < maxFrames; i += 2) {
      await advance(2);
      if (
        (await context.isVisible()) &&
        (await context.innerText()).includes(name)
      ) {
        return;
      }
    }
    assert.fail("Не встретили " + name);
  } finally {
    await keyboard.up("KeyG");
    await advance(4);
  }
}

async function twoPlayers() {
  await page.evaluate(
    (profile) => {
      localStorage.setItem("winter-spells.v1", JSON.stringify(profile));
      localStorage.setItem("winter-spells.second.v1", JSON.stringify(profile));
      location.hash = "duo";
    },
    { ...loadSave(null), house: "star" },
  );
  await page.reload();
  const first = page.frameLocator('iframe[name="winter-first"]');
  const second = page.frameLocator('iframe[name="winter-second"]');
  for (const view of [first, second]) {
    await view
      .locator("#loading.ready")
      .waitFor({ state: "attached", timeout: 26000 });
  }
  await advance(16);
  assert.ok(await first.locator("#hud").isVisible());
  await keyboard.down("ArrowLeft");
  await keyboard.down("ArrowUp");
  await advance(28);
  await keyboard.up("ArrowLeft");
  await keyboard.up("ArrowUp");
  await advance(6);
  const hint = second.locator("#context");
  assert.match(await hint.innerText(), /Поговорить · Ника/);
  await keyboard.press("Enter");
  await advance(12);
  assert.ok(await first.locator("#modal").isHidden());
  assert.equal(await second.locator("#paper-title").innerText(), "Ника");
  await keyboard.press("Enter");
  await advance(4);
  assert.equal(
    await second.locator("#paper p").innerText(),
    outings.Ника.reply,
  );
  await capture("duo");
  await keyboard.press("Enter");
  await advance(4);
  assert.ok(await second.locator("#modal").isHidden());
}

try {
  const time = new Date(2026, 8, 1, 16);
  await clock.install({ time });
  await clock.pauseAt(new Date(time.getTime() + 5000));
  await page.reload();
  await page.locator("#loading.ready").waitFor({ state: "attached" });
  await advance(16);
  await keyboard.down("KeyW");
  await keyboard.down("KeyA");
  await advance(13);
  await capture("stars");
  await advance(9);
  await keyboard.up("KeyA");
  await advance(3);
  await keyboard.up("KeyW");
  await advance(8);
  await capture("school");
  assert.match(await context.innerText(), /Поговорить · Ника/);
  const sign = page.locator('[data-destination="talk-walk-Ника"]');
  assert.ok(await sign.isVisible());
  await sign.evaluate((button: HTMLElement) => button.click());
  await conversation("Ника");
  await advance(307);
  assert.ok(
    !(await context.isVisible()) ||
      !(await context.innerText()).includes("Ника"),
  );

  await keyboard.press("KeyM");
  await advance(6);
  await press("atlas-sky");
  await press("atlas-walk");
  await press("walk-0");
  assert.ok(await compass.isVisible());
  await approach("Дуся", 205);
  await capture("mountain-path");
  await keyboard.press("KeyF");
  await conversation("Дуся");
  assert.ok(await compass.isVisible());
  await approach("Маруся", 310);
  await capture("farm");
  await keyboard.press("KeyF");
  await conversation("Маруся");
  assert.ok(await compass.isVisible());
  await twoPlayers();
  assert.deepEqual(errors, []);
} catch (error) {
  await capture("last-frame");
  throw error;
} finally {
  await browser.close();
}
