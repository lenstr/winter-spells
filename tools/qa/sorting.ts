import { strict as assert } from "node:assert";
import { exercisePage, type GamePage } from "./game_page";

async function welcome(game: GamePage) {
  const page = game.page;
  async function step(id: string) {
    await game.until(
      ([v]) => v.page === "assembly" && v.step === id,
      "ceremony " + id,
      38000,
    );
  }
  async function reload() {
    await game.page.waitForTimeout(760);
    await page.reload();
    await game.next();
    await page.locator("#loading").waitFor({ state: "hidden" });
    await game.next();
  }
  await game.at("creator");
  await game.touch("slot/1");
  await game.until(([v]) => v.draft?.slot === 1, "choose Lev");
  await game.touch("submit");
  await step("opening");
  await game.touch("sound");
  await game.until(([v]) => v.muted, "mute during roll call");
  await reload();
  await step("opening");
  assert.ok(game.view().muted);
  await game.touch("skip");
  await game.at("play");
  await reload();
  await game.at("play");
  assert.equal(game.view().house, "");
  assert.equal(game.view().hero, "Лев");
  await page.keyboard.press("Escape");
  await game.at("pause");
  await game.click("sort");
  await game.until(
    ([v]) => v.route === "yard" || v.page === "assembly",
    "resume at the invitation",
  );
  await page.keyboard.down("KeyG");
  await step("opening");
  await page.keyboard.up("KeyG");
  await page.keyboard.press("KeyV");
  await game.until(([v]) => !v.muted, "sound restored");
  await page.keyboard.press("KeyF");
  await step("decision");
  await game.save("first");
  await step("waiting");
  assert.equal(game.view().buttons["house/0"], undefined);
  await game.touch("advance");
  await step("choice");
  for (const [width, height] of [
    [1366, 768],
    [320, 568],
    [393, 852],
    [568, 320],
    [844, 390],
    [1024, 768],
  ]) {
    await page.setViewportSize({ width, height });
    await game.until(
      ([v]) => v.size[0] === width && v.size[1] === height,
      "choice resize " + width,
    );
    await game.next();
    const view = game.view();
    for (let i = 0; i < 4; i++) {
      const [x, y] = view.buttons["house/" + i];
      assert.ok(x > 0 && x < width && y > 0 && y < height);
    }
    await game.save("choice_" + width);
  }
  await page.setViewportSize({ width: 1366, height: 768 });
  await game.until(([v]) => v.size[0] === 1366, "return to desktop");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await game.until(([v]) => v.focus === "house/2", "keyboard choice");
  await game.save("preview");
  await page.keyboard.press("Enter");
  await step("decision");
  assert.equal(game.view().house, "star");
  await step("settle");
  await game.save("place");
  await step("decision");
  await game.touch("skip");
  await game.at("play");
  await reload();
  await game.at("play");
  assert.equal(game.view().house, "star");
  assert.equal(game.view().hero, "Лев");
  await page.keyboard.press("Escape");
  await game.at("pause");
  await game.until(([v]) => !!v.buttons.residence, "faculty in pause");
  assert.equal(game.view().buttons.sort, undefined);
  await game.save("reloaded");
}

await exercisePage("school", welcome, {
  viewport: { width: 1366, height: 768 },
  touch: true,
  args: ["--test-folder", crypto.randomUUID().replaceAll("-", "")],
});
