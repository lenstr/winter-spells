import { strict as assert } from "node:assert";
import { join, resolve } from "node:path";
import { launch } from "./browser";

const base = "/winter-spells/";
const previous = resolve(process.argv[2] ?? "build/old");
assert.ok(await Bun.file(join(previous, "sw.js")).exists());
const godot = await Bun.file(join(previous, "index.pck")).exists();
let folder = previous;
let packRequests = 0;
let blockBytes = 0;
const server = Bun.serve({
  hostname: "127.0.0.1",
  port: 0,
  fetch(request) {
    const path = new URL(request.url).pathname;
    if (!path.startsWith(base)) return new Response(null, { status: 404 });
    const item = Bun.file(
      join(folder, path.slice(base.length) || "index.html"),
    );
    if (path === base + "index.pck") packRequests++;
    if (path.startsWith(base + "blocks/")) blockBytes += item.size;
    return new Response(item, { headers: { "Cache-Control": "no-store" } });
  },
});
const browser = await launch();
try {
  const page = await browser.newPage();
  const url = new URL(base, server.url).href;
  await page.goto(url);
  if (godot) {
    await page.locator("#loading").waitFor({ state: "hidden" });
  } else {
    await page.locator("#saveHero").click();
    await page.locator("#skipSorting").click();
  }
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await page.evaluate(() => localStorage.setItem("migration-check", "kept"));
  folder = resolve("dist/web");
  await page.evaluate(async () =>
    (await navigator.serviceWorker.ready).update(),
  );
  const update = page.locator(godot ? "#apply" : ".game-update [data-update]");
  await update.waitFor({ timeout: 60000 });
  if (godot) {
    assert.equal(packRequests, 1, "reuse the installed Godot pack");
    console.log("UPGRADE_BLOCK_BYTES", blockBytes);
  } else {
    assert.equal(await page.locator("#loading").count(), 0);
  }
  await Promise.all([page.waitForEvent("load"), update.click()]);
  await page.waitForFunction(
    () => document.getElementById("loading")?.hidden,
    null,
    { timeout: 60000 },
  );
  await page.context().setOffline(true);
  await page.reload();
  await page.waitForFunction(
    () => document.getElementById("loading")?.hidden,
    null,
    { timeout: 60000 },
  );
  assert.equal(
    await page.evaluate(() => localStorage.getItem("migration-check")),
    "kept",
  );
  const names = await page.evaluate(() => caches.keys());
  assert.ok(
    names.includes(
      "winter-school-godot:" +
        url +
        ":" +
        (await page
          .locator('meta[name="winter-release"]')
          .getAttribute("content")),
    ),
  );
  assert.ok(
    !names.some((name) => name.startsWith("winter-spells:" + url + ":")),
  );
  console.log("PAGES_UPGRADE_OK");
} finally {
  await browser.close();
  server.stop(true);
}
