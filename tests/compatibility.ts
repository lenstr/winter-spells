import { strict as assert } from "node:assert";
import { accelerateWalks, openGame } from "./browser";
const { page, browser, errors, travel } = await openGame(960, 600, true);

try {
  // Exercise the non-HDR path even on desktop hardware that supports
  // floating-point colour attachments. Keep WebGL 2 and depth textures.
  await page.addInitScript(() => {
    const extension = WebGL2RenderingContext.prototype.getExtension;
    WebGL2RenderingContext.prototype.getExtension = new Proxy(extension, {
      apply(method, renderer, args) {
        if (/^EXT_color_buffer_(half_)?float$/.test(args[0])) {
          return null;
        }
        return Reflect.apply(method, renderer, args);
      },
    });
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new DOMException("Private mode", "SecurityError");
      },
    });
  });
  async function restart() {
    await page.reload();
    await page.waitForSelector("#loading", { state: "detached" });
    await page.locator("#saveHero").click();
    await page.locator("#skipSorting").click();
    await page.evaluate(accelerateWalks);
  }
  await restart();
  await page.locator("#magic").tap();
  await page.locator("#message").filter({ hasText: "звезда" }).waitFor();
  await page.locator("#player").tap();
  await page
    .locator("#message")
    .filter({ hasText: "Сохранение недоступно" })
    .waitFor();
  await page.screenshot({ path: "test-results/compatibility-yard.png" });
  await travel("stars");
  await page.screenshot({ path: "test-results/compatibility-stars.png" });
  await page.addInitScript(() => {
    // Simulate a browser unable to decode a large embedded PNG.
    const element = Object.getOwnPropertyDescriptor(
      HTMLImageElement.prototype,
      "src",
    )!;
    Object.defineProperty(HTMLImageElement.prototype, "src", {
      ...element,
      set(source: string) {
        if (source.startsWith("data:image/") && source.length > 1000000) {
          queueMicrotask(() => this.dispatchEvent(new Event("error")));
          return;
        }
        element.set!.call(this, source);
      },
    });
  });
  await restart();
  await page.locator("#magic").tap();
  await page.locator("#score").filter({ hasText: "1" }).waitFor();
  await page.screenshot({ path: "test-results/compatibility-texture.png" });
  assert.deepEqual(errors, []);
  console.log(
    "Управление и магия работают без HDR, локального хранилища и больших текстур",
  );
} finally {
  await browser.close();
}
