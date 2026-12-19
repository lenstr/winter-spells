import { strict as assert } from "node:assert";
import type { Frame, Page } from "playwright-core";
import type { Route } from "./profileScene";

export async function mountScenes(
  root: Frame,
  script: string,
  surface: string,
  split: boolean,
) {
  if (split) {
    await root.setContent(
      "<body style='display:flex;gap:2px;margin:0'></body>",
    );
    await root.evaluate((content) => {
      for (const name of ["winter-first", "winter-second"]) {
        const node = document.createElement("iframe");
        node.style.cssText = "flex:1;min-width:0;height:100vh;border:0";
        node.name = name;
        node.srcdoc = content;
        document.body.append(node);
      }
    }, surface);
  } else {
    await root.setContent(surface);
  }
  const views = split ? root.childFrames() : [root];
  assert.equal(views.length, split ? 2 : 1);
  for (const view of views) {
    await view.waitForSelector("canvas");
    await view.addScriptTag({ content: script });
  }
}

// Each version gets its own parent window for split-screen pose exchange.
// Compare the two drawing buffers before the browser presents the frame.
// Readback stalls the GPU, so never use this run as a performance sample.
export async function compareMotion(
  page: Page,
  builds: [string, string],
  surface: string,
  routes: Route[][],
  count: number,
  folder: string,
) {
  const split = routes[0].length === 2;
  await page.setContent("<body style='margin:0'></body>");
  for (const [index, script] of builds.entries()) {
    await page.evaluate(() => {
      const wrapper = document.createElement("iframe");
      wrapper.style.cssText =
        "position:absolute;inset:0;width:100%;height:100%;border:0";
      document.body.append(wrapper);
    });
    const root = page.mainFrame().childFrames()[index];
    await mountScenes(root, script, surface, split);
  }

  for (const pair of routes) {
    const result = await page.evaluate(
      async ({ pair, count }) => {
        async function load(parent: Window) {
          return Promise.all(
            pair.map(async (route, i) => {
              const frame = parent.frames[i] ?? parent;
              const game = await frame.profileScene;
              game.start(route);
              const gl = frame.document
                .querySelector("canvas")!
                .getContext("webgl2")!;
              const width = gl.drawingBufferWidth;
              const height = gl.drawingBufferHeight;
              const data = new Uint8Array(width * height * 4);
              function draw() {
                const sample = game.step();
                if (gl.isContextLost()) {
                  throw new Error("Потерян контекст WebGL");
                }
                gl.readPixels(
                  0,
                  0,
                  width,
                  height,
                  gl.RGBA,
                  gl.UNSIGNED_BYTE,
                  data,
                );
                if (gl.getError() !== gl.NO_ERROR) {
                  throw new Error("Не удалось прочитать кадр WebGL");
                }
                return sample;
              }
              return { game, data, width, height, draw };
            }),
          );
        }

        const before = await load(window.frames[0]);
        const after = await load(window.frames[1]);
        const crossing = pair.includes("flight");
        let peak = 0;
        let tick = 0;
        do {
          await new Promise(requestAnimationFrame);
          for (let i = 0; i < pair.length; i++) {
            const a = before[i];
            const b = after[i];
            if (
              a.width !== b.width ||
              a.height !== b.height ||
              !a.width ||
              !a.height
            ) {
              throw new Error("Различаются размеры буферов");
            }
            const from = a.draw();
            const to = b.draw();
            // Older frozen scenes recorded only the east-west position.
            if (
              from.x !== to.x ||
              (from.y !== undefined && from.y !== to.y) ||
              (from.z !== undefined && from.z !== to.z) ||
              a.game.flying() !== b.game.flying()
            ) {
              throw new Error("Разошлись маршруты на кадре " + tick);
            }
            for (let k = 0; k < a.data.length; k++) {
              peak = Math.max(peak, Math.abs(a.data[k] - b.data[k]));
            }
            if (peak > 1) {
              return {
                tick,
                peak,
                view: i,
                images: [a.game.capture(), b.game.capture()],
              };
            }
          }
          tick++;
          if (crossing && tick > 2000) {
            throw new Error("Перелёт не завершился");
          }
        } while (crossing ? before[0].game.flying() : tick < count);
        return { tick, peak };
      },
      { pair, count },
    );
    const name = pair.join("+");
    if (result.images) {
      const id = name + "-" + result.tick + "-" + result.view;
      for (const [index, data] of result.images.entries()) {
        const label = index ? "after" : "before";
        await Bun.write(
          `${folder}/${id}-${label}.png`,
          Buffer.from(data, "base64"),
        );
      }
      assert.fail(`${id} · разница до ${result.peak}/255`);
    }
    console.log(
      name,
      result.tick * pair.length,
      "кадров · максимум",
      result.peak,
      "/ 255",
    );
  }
}
