import { strict as assert } from "node:assert";
import { exercisePage } from "./game_page";

await exercisePage(
  "recovery",
  async (game) => {
    const page = game.page;
    await game.ready();
    await page.keyboard.press("Tab");
    await game.until(([v]) => v.hero === "Лев", "first selection");
    await page.keyboard.down("KeyW");
    await game.until(([v]) => v.point[1] < 9, "walk before context loss");
    await page.keyboard.up("KeyW");
    await game.save("before");
    const saved = game.view().clock;
    page.on("console", (msg) => {
      if (!msg.text().startsWith("INPUT_STATE "))
        console.log(msg.text().slice(0, 177));
    });
    const reload = page.waitForEvent("load", { timeout: 19000 });
    await page.evaluate(async () => {
      const canvas = document.querySelector<HTMLCanvasElement>("#canvas")!;
      const gl = canvas.getContext("webgl2")!;
      const context = gl.getExtension("WEBGL_lose_context");
      if (!context) throw new Error("Missing WebGL test extension");
      const lost = new Promise((resolve) =>
        canvas.addEventListener("webglcontextlost", resolve, { once: true }),
      );
      context.loseContext();
      await lost;
      if (!gl.isContextLost()) throw new Error("Context still alive");
      setTimeout(() => context.restoreContext(), 300);
    });
    await page.locator("#loading").waitFor({ state: "visible" });
    await game.save("restoring");
    await reload;
    await page.locator("#loading").waitFor({ state: "hidden", timeout: 38000 });
    await page
      .locator("#notice")
      .filter({ hasText: "Игра продолжена" })
      .waitFor();
    await game.next();
    await game.at("play");
    assert.equal(game.view().hero, "Лев");
    assert.ok(game.view().clock >= saved - 0.1);
    await game.save("after");
    const initial = game.view().point;
    await page.keyboard.down("KeyD");
    await game.until(
      ([v]) => Math.abs(v.point[0] - initial[0]) > 0.6,
      "move after restart",
    );
    await page.keyboard.up("KeyD");
    console.log("CONTEXT_RESUMED", saved, game.view().clock, game.view().hero);
  },
  { args: ["--test-folder", crypto.randomUUID().replaceAll("-", "")] },
);
