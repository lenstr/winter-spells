import { strict as assert } from "node:assert";
import { exercisePage } from "./game_page";

const viewport = { width: 1462, height: 914 };
await exercisePage(
  "retina",
  async (game) => {
    await game.at("creator");
    await game.next();
    const pixels = await game.page
      .locator("#canvas")
      .evaluate((canvas: HTMLCanvasElement) => [canvas.width, canvas.height]);
    assert.deepEqual(pixels, [viewport.width * 2, viewport.height * 2]);
    await game.save("creator");
    assert.deepEqual(game.view().size, [viewport.width, viewport.height]);
    await game.click("submit");
    await game.at("assembly");
    await game.click("skip");
    await game.at("play");
    for (const [width, height] of [
      [1920, 1080],
      [1200, 750],
      [1462, 914],
    ]) {
      await game.page.setViewportSize({ width, height });
      await game.until(
        ([view]) => view.size[0] === width && view.size[1] === height,
        "logical display size",
      );
      await game.next();
      await game.save("yard-" + width);
      await game.click("pause");
      await game.at("pause");
      await game.page.keyboard.press("Escape");
      await game.at("play");
    }
  },
  { viewport, density: 2, touch: false },
);
