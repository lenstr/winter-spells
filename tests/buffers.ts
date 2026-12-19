import { strict as assert } from "node:assert";
import {
  HalfFloatType,
  LessEqualCompare,
  LinearFilter,
  RedFormat,
  UnsignedIntType,
  type WebGLRenderTarget,
} from "three";
import { bundleGame } from "../scripts/bundle";
import { launchBrowser, testEngine } from "./browser";

// Inspect the targets actually used by Three, including automatic shadow
// and bloom passes. A change to a constructor alone need not affect them.
const browser = await launchBrowser(testEngine);
try {
  const page = await browser.newPage({
    offline: true,
    viewport: { width: 1280, height: 720 },
  });
  await page.setContent(
    '<body data-season="winter"><canvas></canvas><div id="hud"></div></body>',
  );
  await page.addScriptTag({
    content: await bundleGame("tests/profileScene.ts"),
  });
  const frames = await page.evaluate(async () => {
    const game = await window.profileScene;
    const { renderer } = game.view;
    const gl = renderer.getContext();
    const bind = renderer.setRenderTarget.bind(renderer);
    type Target = NonNullable<Parameters<typeof bind>[0]>;
    const used = new Set<Target>();
    renderer.setRenderTarget = (target, face, mip) => {
      bind(target, face, mip);
      if (target && !used.has(target)) {
        if (
          gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE
        ) {
          throw new Error("Неполный буфер отрисовки");
        }
        used.add(target);
      }
    };
    function frame() {
      used.clear();
      game.step();
      const { width, height } = renderer.domElement;
      const targets = Array.from(used).filter(
        (target): target is WebGLRenderTarget => !Array.isArray(target.texture),
      );
      const sun = targets.find((t) => t.depthTexture?.compareFunction != null);
      const full = targets.filter(
        (t) => t.width === width && t.height === height,
      );
      const half = targets.filter(
        (t) =>
          t.width === Math.round(width / 2) &&
          t.height === Math.round(height / 2),
      );
      return {
        error: gl.getError(),
        samples: Math.min(4, renderer.capabilities.maxSamples),
        buffers: full.map((t) => [t.samples, t.depthBuffer]),
        hdr: !!(
          gl.getExtension("EXT_color_buffer_float") ||
          gl.getExtension("EXT_color_buffer_half_float")
        ),
        blur: half.map((t) => [t.texture.type, t.depthBuffer]),
        sun: sun && {
          size: [sun.width, sun.height],
          color: sun.texture.format,
          depth: sun.depthTexture?.type,
          compare: sun.depthTexture?.compareFunction,
          filters: [sun.depthTexture?.minFilter, sun.depthTexture?.magFilter],
        },
      };
    }
    game.start("yard");
    const first = frame();
    game.view.economy(true);
    game.step();
    game.view.economy(false);
    return [first, frame()];
  });
  for (const result of frames) {
    assert.equal(result.error, 0);
    assert.deepEqual(result.buffers, [
      [result.samples, true],
      [0, false],
    ]);
    const blur = [HalfFloatType, false];
    assert.deepEqual(result.blur, result.hdr ? [blur, blur] : []);
    assert.deepEqual(result.sun, {
      size: [2048, 2048],
      color: RedFormat,
      depth: UnsignedIntType,
      compare: LessEqualCompare,
      filters: [LinearFilter, LinearFilter],
    });
  }
  console.log(
    testEngine,
    "Проверены буферы кадра, свечение и тени до и после смены режима",
  );
} finally {
  await browser.close();
}
