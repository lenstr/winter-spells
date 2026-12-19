import { openGame } from "./browser";
const { page, browser, snapshot, travel, errors } = await openGame();
try {
  await snapshot("yard");
  console.log(
    "GPU",
    await page.evaluate(() => {
      const gl = document.querySelector("canvas")!.getContext("webgl2")!;
      const d = gl.getExtension("WEBGL_debug_renderer_info");
      return d ? gl.getParameter(d.UNMASKED_RENDERER_WEBGL) : "unknown";
    }),
  );
  await page.keyboard.press("Space");
  await snapshot("magic");
  await page.keyboard.press("KeyM");
  await page.waitForTimeout(380);
  await snapshot("map");
  await page.keyboard.press("Escape");
  for (const place of ["bells", "stars", "hall"]) {
    await travel(place);
    await snapshot(place);
  }
  if (errors.length) {
    throw new Error(errors.join("\n"));
  }
} finally {
  await browser.close();
}
