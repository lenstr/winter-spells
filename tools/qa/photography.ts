import { strict as assert } from "node:assert";
import { join } from "node:path";
import { exercisePage } from "./game_page";

await exercisePage("photography", async (game) => {
  const page = game.page;
  const key = (name: string) => page.keyboard.press(name);
  async function capture(
    label: string,
    width: number,
    height: number,
    keyboard = false,
  ) {
    const waiting = page.waitForEvent("download", { timeout: 12000 });
    if (keyboard) {
      await key("Space");
    } else {
      await game.touch("capture");
    }
    const file = await waiting;
    const path = join(game.folder, label + ".png");
    await file.saveAs(path);
    const bytes = await Bun.file(path).bytes();
    const header = new DataView(bytes.buffer, bytes.byteOffset);
    assert.equal(header.getUint32(0), 0x89504e47);
    assert.equal(header.getUint32(16), width);
    assert.equal(header.getUint32(20), height);
    assert.ok(bytes.length > width * height * 0.25);
    console.log(
      "PHOTO",
      label,
      width,
      height,
      file.suggestedFilename(),
      bytes.length,
    );
  }

  await game.ready();
  await key("KeyP");
  await game.at("photo");
  const frozen = game.view().time;
  await capture("court", 1280, 720);
  await game.touch("grid");
  await game.touch("focus");
  await game.until(([v]) => v.portrait && v.grid, "activate grid and focus");
  const theta = game.view().theta;
  const field = game.view().zoom;
  await page.mouse.move(160, 396);
  await page.mouse.down();
  await page.mouse.move(641, 424, { steps: 10 });
  await page.mouse.up();
  await page.mouse.wheel(0, -328);
  await game.until(
    ([v]) => Math.abs(v.theta - theta) > 2 && v.zoom < field,
    "orbit and zoom",
  );
  await game.save("finder");
  await game.touch("ratio");
  await game.until(([v]) => v.format === 1, "cinema");
  await capture("cinema", 1280, 536);
  await game.touch("ratio");
  await game.until(([v]) => v.format === 2, "square");
  await key("ArrowUp");
  await capture("square", 720, 720, true);
  await game.touch("reset");
  await game.until(([v]) => Math.abs(v.zoom - field) < 0.02, "reset");
  assert.equal(game.view().time, frozen);
  await key("Escape");
  await game.at("play");
  await key("KeyB");
  await game.until(([v]) => v.air && v.time > frozen + 2.6, "fly");
  await key("KeyF");
  await game.until(([v]) => v.race > 0.14, "racing");
  await key("Escape");
  await game.at("pause");
  await game.touch("photo");
  await game.at("photo");
  const paused = game.view().race;
  await page.setViewportSize({ width: 390, height: 844 });
  await game.until(
    ([v]) => v.screen[0] === 390 && v.screen[1] === 844,
    "turn phone",
  );
  await game.touch("ratio");
  await game.until(([v]) => v.format === 3, "vertical");
  await key("ArrowRight");
  await game.save("phone");
  await capture("air", 390, 520);
  assert.equal(game.view().race, paused);
  await game.touch("back");
  await game.until(
    ([v]) => v.playing && v.air && v.race > paused,
    "continue race",
  );
});
