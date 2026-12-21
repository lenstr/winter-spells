import { strict as assert } from "node:assert";
import { buildPages } from "../scripts/pages";
import { launchBrowser } from "./browser";

const first = await buildPages("first");
const second = await buildPages("second");
const incomplete = new Map(second);
incomplete.set("index.html", first.get("index.html")!);
let site = first;
let connected = true;
const base = "/winter-spells/";
const mime: Record<string, string> = {
  html: "text/html; charset=utf-8",
  webmanifest: "application/manifest+json",
  js: "text/javascript",
  png: "image/png",
};

// Serve only in this test, at a project path as on GitHub Pages. Simulate an
// incomplete rollout, and take the origin away entirely for offline launches.
const server = Bun.serve({
  hostname: "127.0.0.1",
  port: 0,
  fetch(request) {
    const { pathname } = new URL(request.url);
    const path = pathname.slice(base.length) || "index.html";
    const bytes = site.get(path);
    if (!connected || !pathname.startsWith(base) || !bytes) {
      return new Response(null, { status: 404 });
    }
    const type = mime[path.split(".").at(-1)!];
    return new Response(new Uint8Array(bytes), {
      headers: { "Content-Type": type, "Cache-Control": "no-store" },
    });
  },
});

const browser = await launchBrowser("chromium");
try {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 780 },
  });
  context.setDefaultTimeout(90000);
  const page = await context.newPage();
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const url = new URL(base, server.url).href;
  const banner = page.locator(".game-update");
  const release = () =>
    page.locator('meta[name="winter-release"]').getAttribute("content");
  async function play() {
    await page.locator("#loading").waitFor({ state: "detached" });
    if (await page.locator("#saveHero").isVisible()) {
      await page.locator("#saveHero").click();
    }
    if (await page.locator("#skipSorting").isVisible()) {
      await page.locator("#skipSorting").click();
    }
    await page.locator("#hud").waitFor();
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  }

  await page.goto(url);
  await play();
  const original = await release();
  assert.ok(original);
  assert.equal(await banner.count(), 1);
  assert.equal(await banner.isVisible(), false);
  await page.evaluate(async () => {
    await caches.open("other-game");
    const install = new Event("beforeinstallprompt", { cancelable: true });
    Object.assign(install, {
      prompt: async () => {
        document.title = "Install requested";
      },
    });
    window.dispatchEvent(install);
  });
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Установить игру" }).click();
  assert.equal(await page.title(), "Install requested");
  await page.keyboard.press("Escape");
  await page.keyboard.press("KeyC");
  await page.locator("#score").filter({ hasText: "1" }).waitFor();
  console.log("Первый запуск и установка из меню");

  site = incomplete;
  await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.ready;
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(
        () => reject(new Error("Пропущен сбой установки")),
        12000,
      );
      reg.addEventListener(
        "updatefound",
        () => {
          const worker = reg.installing!;
          worker.addEventListener("statechange", () => {
            if (worker.state === "redundant") {
              clearTimeout(timer);
              resolve();
            }
          });
        },
        { once: true },
      );
      window.dispatchEvent(new Event("online"));
    });
  });
  assert.equal(await banner.isVisible(), false);
  assert.equal(await release(), original);
  console.log("Неполная версия отвергнута");

  site = second;
  await page.evaluate(() =>
    document.dispatchEvent(new Event("visibilitychange")),
  );
  await banner.waitFor();
  assert.equal(await release(), original);
  await page.screenshot({ path: "test-results/pwa-ready.png" });
  await page.setViewportSize({ width: 375, height: 812 });
  await page.screenshot({ path: "test-results/pwa-mobile.png" });
  const box = await banner.boundingBox();
  assert.ok(box && box.x >= 0 && box.x + box.width <= 375);
  await page.setViewportSize({ width: 1280, height: 780 });
  await banner.locator("[data-later]").click();
  await banner.waitFor({ state: "hidden" });
  await page.keyboard.press("Escape");
  const update = page.getByRole("button", { name: "Обновить игру" });
  await update.waitFor();
  console.log("Обновление в фоне и «Позже»");

  const duo = await context.newPage();
  await duo.setViewportSize({ width: 900, height: 520 });
  duo.on("pageerror", (error) => errors.push(error.message));
  const splitScreen = await duo.goto(url + "#duo");
  assert.ok(splitScreen?.fromServiceWorker());
  await duo.locator(".game-update").waitFor();
  assert.equal(await duo.locator("iframe").count(), 2);
  for (const frame of duo.frames().slice(1)) {
    assert.equal(await frame.locator(".game-update").count(), 0);
  }
  const duoVersion = duo.locator('meta[name="winter-release"]');
  assert.equal(await duoVersion.getAttribute("content"), original);
  console.log("Одно уведомление на двух игроков при уже готовом обновлении");

  connected = false;
  await context.setOffline(true);
  await page.bringToFront();
  await Promise.all([page.waitForEvent("load"), update.click()]);
  await play();
  const installed = await release();
  assert.ok(installed && installed !== original);
  console.log("Новая версия запущена в первой вкладке");
  await duo.bringToFront();
  assert.equal(await duoVersion.getAttribute("content"), original);
  await Promise.all([
    duo.waitForEvent("load"),
    duo.locator("[data-update]").click(),
  ]);
  assert.equal(await duoVersion.getAttribute("content"), installed);
  assert.equal(new URL(duo.url()).hash, "#duo");
  await duo.close();
  console.log("Обновление по кнопке независимо в каждой вкладке");
  assert.equal(await banner.isVisible(), false);
  assert.equal(await page.locator("#score").innerText(), "1");
  const keys = await page.evaluate(() => caches.keys());
  assert.ok(keys.includes("other-game"));
  assert.equal(
    keys.filter((key) => key.startsWith("winter-spells:")).length,
    1,
  );
  const response = await page.goto(url + "index.html?offline");
  assert.ok(response?.fromServiceWorker());
  await play();
  assert.equal(await release(), installed);
  const resources = await page.evaluate(async () => {
    const response = await fetch("./manifest.webmanifest");
    const manifest = await response.json();
    const images = await Promise.all(
      manifest.icons.map(async (icon: { src: string }) => {
        const image = new Image();
        image.src = icon.src;
        await image.decode();
        return image.naturalWidth;
      }),
    );
    return [manifest.start_url, manifest.scope, manifest.display, ...images];
  });
  assert.deepEqual(resources, ["./", "./", "standalone", 192, 512, 512]);
  assert.deepEqual(errors, []);
  console.log("Новая версия, сохранение, значки и повторный запуск без сети");
} finally {
  await browser.close();
  server.stop(true);
}
