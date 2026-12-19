import { strict as assert } from "node:assert";
import { bundleGame } from "../scripts/bundle";
import { launchBrowser } from "./browser";

// Re-render the same instant without the far room. Count changed pixels
// in the opening, so merely loading the model cannot satisfy the test.
const browser = await launchBrowser("chromium");
try {
  const script = await bundleGame("tests/profileScene.ts");
  for (const [width, height] of [
    [650, 1016],
    [960, 540],
  ]) {
    const page = await browser.newPage({
      offline: true,
      viewport: { width, height },
    });
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.setContent(
      '<body style="margin:0" data-season="autumn"><canvas></canvas><div id="hud"></div></body>',
    );
    await page.addScriptTag({ content: script });
    const seen = await page.evaluate(async () => {
      const game = await window.profileScene;
      const { view } = game;
      const { camera, renderer, scene } = view;
      const gl = renderer.getContext();
      const width = gl.drawingBufferWidth;
      const height = gl.drawingBufferHeight;
      const first = new Uint8Array(width * height * 4);
      const second = new Uint8Array(first.length);
      const render = renderer.renderBufferDirect;
      function visiblePixels(name: string) {
        const group = scene.getObjectByName(name);
        if (!group) {
          return 0;
        }
        const skip = new Set<number>();
        group.traverse((node) => skip.add(node.id));
        gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, first);
        renderer.renderBufferDirect = (eye, stage, mesh, mat, node, range) => {
          if (eye !== camera || !skip.has(node.id)) {
            render.call(renderer, eye, stage, mesh, mat, node, range);
          }
        };
        try {
          view.draw();
          gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, second);
        } finally {
          renderer.renderBufferDirect = render;
        }
        let changed = 0;
        for (let i = 0; i < first.length; i += 4) {
          const delta = Math.max(
            Math.abs(first[i] - second[i]),
            Math.abs(first[i + 1] - second[i + 1]),
            Math.abs(first[i + 2] - second[i + 2]),
          );
          if (delta > 24) {
            changed++;
          }
        }
        return changed;
      }

      const checkpoints = new Map([
        [30, "Учебное крыло"],
        [45, "Учебное крыло"],
        [95, "Сад светлячков"],
        [120, "Сад светлячков"],
        [245, "castle"],
        [255, "castle"],
      ]);
      const results = [];
      game.start("stairs");
      for (let frame = -40; frame <= 255; frame++) {
        await new Promise(requestAnimationFrame);
        const { z } = game.step();
        const target = checkpoints.get(frame);
        if (target) {
          results.push({ frame, target, z, pixels: visiblePixels(target) });
        }
      }
      return results;
    });
    console.log(width, height, seen);
    for (const { frame, target, pixels } of seen) {
      assert.ok(pixels > 10, `${target} не виден на кадре ${frame}`);
    }
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
}
