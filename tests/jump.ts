import { strict as assert } from "node:assert";
import { openGame } from "./browser";

const { page, browser, snapshot, errors } = await openGame(1280, 720, true);
const { keyboard, clock } = page;
const jump = page.getByRole("button", { name: "Прыжок", exact: true });
const score = page.locator("#score");

// Advance the actual offline game in 40 ms frames, including cases where
// an input event arrives immediately before or after touching the ground.
async function advance(frames: number) {
  for (let frame = 0; frame < frames; frame++) {
    await clock.fastForward(40);
  }
}

try {
  const time = new Date(2026, 11, 21, 17);
  await clock.install({ time });
  await clock.pauseAt(new Date(time.getTime() + 5000));
  await page.reload();
  await page.locator("#loading.ready").waitFor({ state: "attached" });
  await clock.fastForward(820);
  assert.equal(await jump.isEnabled(), true);
  await keyboard.down("Space");
  await advance(8);
  assert.equal(await jump.isDisabled(), true);
  assert.equal(await score.innerText(), "0", "Прыжок не должен колдовать");
  await snapshot("jump-apex");

  await keyboard.press("KeyB");
  await keyboard.up("Space");
  await keyboard.down("Space");
  await advance(11);
  assert.equal(await jump.isEnabled(), true, "Повторный прыжок в воздухе");
  assert.equal(await score.innerText(), "0");
  await snapshot("jump-landing");
  await keyboard.up("Space");
  await advance(6);
  await keyboard.press("KeyC");
  await advance(3);
  assert.equal(await score.innerText(), "1");
  assert.equal(await jump.isEnabled(), true);

  await keyboard.down("Shift");
  await keyboard.down("KeyW");
  await advance(10);
  await keyboard.press("Space");
  await advance(8);
  assert.equal(await jump.isDisabled(), true);
  await snapshot("jump-running");
  await keyboard.press("Escape");
  await advance(20);
  assert.equal(await jump.getAttribute("aria-disabled"), "true");
  await keyboard.press("Escape");
  await keyboard.up("KeyW");
  await keyboard.up("Shift");
  await advance(15);
  assert.equal(await jump.isEnabled(), true);

  await page.setViewportSize({ width: 390, height: 844 });
  await jump.tap();
  await advance(8);
  assert.equal(await jump.isDisabled(), true);
  await snapshot("jump-touch");
  await advance(15);
  assert.equal(await jump.isEnabled(), true);
  const input = await page.context().newCDPSession(page);
  try {
    const stick = await page.locator("#touch").boundingBox();
    const button = await jump.boundingBox();
    assert.ok(stick && button);
    const run = { id: 1, x: stick.x + stick.width / 2, y: stick.y + 12 };
    const leap = {
      id: 2,
      x: button.x + button.width / 2,
      y: button.y + button.height / 2,
    };
    await input.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [run],
    });
    await advance(7);
    await input.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [run, leap],
    });
    await advance(6);
    assert.equal(await jump.isDisabled(), true, "Прыжок вторым пальцем");
    await snapshot("jump-stick");
    await input.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await advance(15);
    assert.equal(await jump.isEnabled(), true);
  } finally {
    await input.detach();
  }
  assert.deepEqual(errors, []);
  console.log(
    "Прыжок с места, бег, пауза, касание и отдельное заклинание проверены",
  );
} finally {
  await browser.close();
}
