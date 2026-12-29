import { strict as assert } from "node:assert";
import { exercisePage, type GamePage } from "./game_page";

async function rename(game: GamePage, slot: number, value: string) {
  const page = game.page;
  await game.click("name", slot);
  await game.until((v) => v[slot].typing, "focus name");
  await page.waitForFunction(() =>
    document.activeElement?.classList.contains("ime"),
  );
  await page.keyboard.press(
    process.platform === "darwin" ? "Meta+a" : "Control+a",
  );
  await page.keyboard.press("Backspace");
  await page.keyboard.insertText(value);
  await page.waitForTimeout(270);
  await game.next();
}

async function submit(game: GamePage, slot: number, house: number) {
  await game.page.keyboard.press("Enter");
  await game.at("assembly", slot);
  await game.click("skip", slot);
  await game.until((v) => v[slot].step === "choice", "select house");
  await game.click("house/" + house, slot);
  await game.until((v) => !!v[slot].house, "announcement");
  await game.click("skip", slot);
  await game.at("play", slot);
}

async function duo(game: GamePage) {
  const keyboard = game.page.keyboard;
  await game.until(
    (v) => v.length === 2 && v.every((view) => view.page === "creator"),
    "two creators",
  );
  await game.save("creators");
  await game.click("slot/1");
  await game.click("style/2");
  await game.click("colour/3");
  await game.click("robe/4");
  await game.click("winter");
  await game.until(
    ([view]) => view.winter && view.draft.robe === 4,
    "winter on first",
  );
  const style = game.view().draft;
  assert.deepEqual([style.slot, style.style, style.colour], [1, 2, 3]);
  assert.equal(game.view(1).winter, false);
  await game.save("winter_left");
  await rename(game, 0, "Я".repeat(55));
  assert.equal(game.view().draft.name.length, 50);
  await rename(game, 0, "1289+++?!");
  assert.equal(game.view().draft.name.length, 0);
  await keyboard.press("Enter");
  await game.next();
  assert.equal(game.view(0).page, "creator");
  await rename(game, 0, "Тимофей");
  assert.equal(game.view().draft.name, "Тимофей");
  await submit(game, 0, 0);
  await game.until(([v]) => v.hero === "Тимофей", "first profile");
  const before = game.view().point[1];
  await keyboard.down("KeyW");
  await game.until(
    ([v]) => v.point[1] < before - 0.62,
    "first can move while second designs",
  );
  await game.click("name", 1);
  await game.until((v) => v[1].typing, "second typing");
  await keyboard.up("KeyW");
  await game.page.waitForTimeout(440);
  const stopped = game.view().point;
  await keyboard.press(process.platform === "darwin" ? "Meta+a" : "Control+a");
  await keyboard.type("asdmw");
  await keyboard.press("Backspace");
  await game.until(
    (v) => v[1].draft?.name === "asdm",
    "ordinary typing is not a game action",
  );
  const location = game.view().point;
  assert.ok(
    Math.hypot(location[0] - stopped[0], location[1] - stopped[1]) < 0.08,
  );
  assert.equal(game.view().page, "play");
  await rename(game, 1, "Снежинка");
  assert.equal(game.view(1).draft.name, "Снежинка");
  await submit(game, 1, 1);
  await game.save("together");
  await keyboard.press("Minus");
  await keyboard.press("Equal");
  await game.until(
    (v) => v.every((view) => view.page === "inventory"),
    "two independent inventories",
  );
  await keyboard.press("KeyF");
  await keyboard.press("Escape");
  await keyboard.press("KeyH");
  await game.until((v) => v.every((view) => view.playing), "close separately");
  assert.ok(game.view().tray[0] >= 0 && game.view(1).tray[0] === -1);
  await game.page.waitForTimeout(860);
  await game.page.reload();
  await game.next();
  await game.until(
    (v) => v.length === 2 && v.every((view) => view.playing),
    "reload both",
  );
  assert.equal(game.view().hero, "Тимофей");
  assert.equal(game.view(1).hero, "Снежинка");
  assert.equal(game.view().house, "wing");
  assert.equal(game.view(1).house, "grove");
  const initial = game.views.map((view) => view.point);
  await keyboard.down("ArrowRight");
  await game.until((v) => v[1].point[0] > initial[1][0] + 0.62, "right moves");
  await keyboard.up("ArrowRight");
  assert.ok(Math.abs(game.view().point[0] - initial[0][0]) < 0.03);
  await keyboard.down("ShiftLeft");
  await keyboard.down("ShiftRight");
  await game.until((v) => v[1].altitude > 0.15, "right shift jumps");
  assert.ok(game.view().altitude < 0.01);
  await keyboard.up("ShiftRight");
  await keyboard.up("ShiftLeft");
  await game.save("reloaded");
  await keyboard.press("Escape");
  await game.at("pause");
  await game.click("edit");
  await game.at("creator");
  assert.deepEqual(
    [game.view().draft.name, game.view().draft.colour, game.view().draft.style],
    ["Тимофей", 3, 2],
  );
  await game.click("slot/0");
  await rename(game, 0, "Лира");
  await keyboard.press("Enter");
  await game.at("play");
  await keyboard.press("Tab");
  await game.until(([v]) => v.hero === "Лев", "first turns to Lev");
  await keyboard.press("Tab");
  await game.until(
    ([v]) => v.hero === "Лира",
    "first returns to custom character",
  );
  await keyboard.press("KeyU");
  await game.until((v) => v[1].hero === "Марк", "other turns to Mark");
  await game.save("others");
  await keyboard.press("Escape");
  await game.at("pause");
  await game.click("duo");
  await game.until((v) => v.length === 1 && v[0].page === "play", "one player");
  await keyboard.press("Escape");
  await game.at("pause");
  await game.click("duo");
  await game.until(
    (v) => v.length === 2 && v.every((view) => view.playing),
    "second returns",
  );
  assert.equal(game.view(1).hero, "Марк");
  await game.save("returned");
}

async function solo(game: GamePage) {
  const page = game.page;
  await game.at("creator");
  await game.click("slot/1");
  await game.click("style/2");
  await game.click("robe/5");
  await game.click("colour/3");
  await game.until(
    ([v]) =>
      v.draft?.slot === 1 &&
      v.draft.style === 2 &&
      v.draft.robe === 5 &&
      v.draft.colour === 3,
    "selected profile",
  );
  await rename(game, 0, "Светлый Маг");
  assert.equal(game.view().draft.name, "Светлый Маг");
  await game.page.keyboard.press("Escape");
  const sizes: Array<[number, number]> = [
    [1366, 768],
    [320, 568],
    [393, 852],
    [568, 320],
    [844, 390],
    [1024, 768],
  ];
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    await game.until(
      ([v]) => v.size[0] === width && v.size[1] === height,
      "creator resize " + width,
    );
    await game.next();
    await game.save("creator_" + width);
    const buttons = game.view().buttons;
    for (const id of [
      "name",
      "slot/0",
      "slot/1",
      "turn/1",
      "winter",
      "saves",
      "submit",
      "style/2",
      "colour/5",
      "robe/5",
    ]) {
      const [x, y] = buttons[id];
      assert.ok(
        x > 0 && x < width && y > 0 && y < height,
        "bounds " + width + " " + id,
      );
    }
  }
  await game.click("winter");
  await game.click("submit");
  await game.at("assembly");
  await game.click("skip");
  await game.at("play");
  assert.equal(game.view().hero, "Светлый Маг");
  await page.keyboard.press("Tab");
  await game.until(([v]) => v.hero === "Мира", "other default character");
  await page.keyboard.press("Tab");
  await game.until(
    ([v]) => v.hero === "Светлый Маг",
    "custom character retained",
  );
  await page.keyboard.press("KeyJ");
  await game.at("journal");
  const selected = game.view().focus;
  await page.keyboard.press("ArrowDown");
  await game.until(
    ([v]) => !!v.focus && v.focus !== selected,
    "next journal row",
  );
  await page.keyboard.press("KeyM");
  await game.at("map");
  await page.keyboard.press("KeyI");
  await game.at("inventory");
  await page.keyboard.press("Escape");
  await game.at("play");
  await game.save("single");
}
async function mobile(game: GamePage) {
  const page = game.page;
  await game.at("creator");
  await game.touch("name");
  await game.until(([view]) => view.typing, "touch the name");
  await page.waitForFunction(
    () => document.activeElement instanceof HTMLInputElement,
  );
  await page.keyboard.press(
    process.platform === "darwin" ? "Meta+a" : "Control+a",
  );
  await page.keyboard.insertText("Алёна");
  await game.until(([v]) => v.draft?.name === "Алёна", "virtual keyboard");
  await game.touch("style/1");
  await game.until(([v]) => !v.typing && v.draft.style === 1, "leave keyboard");
  await game.touch("winter");
  await game.until(([v]) => v.winter, "try winter robe");
  await game.save("mantle");
  await game.touch("submit");
  await game.at("assembly");
  await game.touch("skip");
  await game.at("play");
  assert.equal(game.view().hero, "Алёна");
  await game.save("ready");
}

const modes = process.argv.slice(2);
if (!modes.length || modes.includes("--duo")) {
  await exercisePage("creator-duo", duo, {
    args: ["--duo", "--test-folder", crypto.randomUUID().replaceAll("-", "")],
    viewport: { width: 1500, height: 850 },
    touch: false,
  });
}
if (!modes.length || modes.includes("--solo")) {
  await exercisePage("creator", solo, {
    viewport: { width: 1366, height: 768 },
    touch: false,
  });
}
if (!modes.length || modes.includes("--mobile")) {
  await exercisePage("creator-mobile", mobile, {
    viewport: { width: 390, height: 844 },
    touch: true,
    mobile: true,
  });
}
