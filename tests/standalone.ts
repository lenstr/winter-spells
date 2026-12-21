import { strict as assert } from "node:assert";
import { copyFile, mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { siteIds } from "../src/land";
import { launchBrowser, testEngine } from "./browser";

// Portability is a release requirement. A spaces-and-Cyrillic temp path
// contains just the HTML, with neither a sibling assets folder nor an origin.
const source = process.env.GAME_FILE ?? "dist/WinterSpells.html";
const browser = await launchBrowser(testEngine);
console.log(testEngine, browser.version());
const root = await mkdtemp(join(tmpdir(), "Долина зимой — "));
const copy = join(root, "Зимние чары.html");
const url = pathToFileURL(copy).href;
try {
  await copyFile(source, copy);
  const html = await readFile(copy, "utf8");
  assert.equal(html.match(/data:audio\/mpeg;base64,/g)?.length, 16);
  assert.equal(html.match(/data:font\/woff2;base64,/g)?.length, 12);
  assert.ok(html.includes("SIL OPEN FONT LICENSE"));
  const page = await browser.newPage({
    offline: true,
    viewport: { width: 1024, height: 690 },
  });
  const failures: string[] = [];
  page.on("pageerror", (error) => failures.push(error.message));
  page.on("request", (request) => {
    if (request.url() !== url && !/^(data|blob):/.test(request.url())) {
      failures.push(request.resourceType());
    }
  });
  page.on("console", (message) => {
    if (message.type() === "error") {
      failures.push(message.text().slice(0, 164));
      console.log(message.text().slice(0, 164));
    }
  });
  await page.goto(url);
  await page.waitForSelector("#loading", { state: "detached", timeout: 18000 });
  await page.locator("#saveHero").click();
  await page.locator("#skipSorting").click();
  const faces = await page.evaluate(async () => {
    const set = [...document.fonts];
    await Promise.all(set.map((face) => face.load()));
    return set.filter((face) => face.status === "loaded").length;
  });
  assert.equal(faces, 12);
  await page.screenshot({
    path: `test-results/${testEngine}-offline.png`,
  });
  await page.keyboard.press("KeyC");
  await page.locator("#score").filter({ hasText: "1" }).waitFor();
  await page.keyboard.press("m");
  const pins = await page
    .locator(".pin")
    .evaluateAll((buttons) =>
      buttons.map((button) => button.getAttribute("data-action")),
    );
  assert.deepEqual(pins.sort(), [...siteIds].sort());
  for (const name of ["road", "forest"]) {
    assert.ok(await page.locator(".pin-" + name).isVisible());
  }
  await page.reload();
  await page.waitForSelector("#loading", { state: "detached", timeout: 18000 });
  assert.equal(await page.locator("#score").innerText(), "1");
  assert.deepEqual(failures, []);
  console.log(
    "Отдельный HTML запущен по пути с пробелами и кириллицей. Шрифты, карта, заклинание и прогресс работают без сети.",
  );

  // A device without a WebGL context must receive actionable text instead
  // of waiting forever on the splash screen.
  const limited = await browser.newPage({
    offline: true,
    viewport: { width: 320, height: 568 },
  });
  await limited.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = new Proxy(get, {
      apply(method, canvas, args) {
        return String(args[0]).includes("webgl")
          ? null
          : Reflect.apply(method, canvas, args);
      },
    });
  });
  await limited.goto(url);
  await limited
    .locator("#loading")
    .filter({ hasText: "WebGL 2" })
    .waitFor({ timeout: 8000 });
  await limited.screenshot({ path: `test-results/${testEngine}-no-webgl.png` });
  const retry = limited.getByRole("button", { name: "Повторить запуск" });
  await Promise.all([limited.waitForEvent("load"), retry.click()]);
  await retry.waitFor();
  console.log("При отсутствии WebGL 2 показана подсказка");
} finally {
  await browser.close();
  await rm(root, { recursive: true, force: true });
}
