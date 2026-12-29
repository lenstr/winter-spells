import { strict as assert } from "node:assert";
import { copyFile, mkdir, readdir, open } from "node:fs/promises";
import { resolve, join } from "node:path";
import { launch } from "./browser";
import { GamePage } from "./game_page";
import type { Page } from "playwright-core";

const folder = resolve(process.env.WINTER_RESULTS ?? "build/pwa");
const original = resolve(process.env.WEB_ROOT ?? "dist/web");
assert.notEqual(folder, original);
const files = new Set(await readdir(original));

async function make(name: string) {
  const copy = join(folder, name);
  await mkdir(copy, { recursive: true });
  for (const file of files) {
    const from = join(original, file);
    if ((await Bun.file(from).stat()).isFile()) {
      await copyFile(from, join(copy, file));
    }
  }
  if (name === "winter") {
    const pack = join(copy, "index.pck");
    if (process.env.PREVIOUS_PACK) {
      await copyFile(process.env.PREVIOUS_PACK, pack);
    } else {
      // A byte in the reserved header changes the download without breaking Godot.
      const handle = await open(pack, "r+");
      try {
        await handle.write(Uint8Array.of(1), 0, 1, 40);
      } finally {
        await handle.close();
      }
    }
  }
  const task = Bun.spawnSync(
    [process.execPath, "run", "tools/web/build.ts", "--web-only", "--inputs"],
    {
      env: { ...process.env, WEB_ROOT: copy },
      stdout: "inherit",
      stderr: "inherit",
    },
  );
  assert.equal(task.exitCode, 0);
  return copy;
}

const first = await make("winter");
const second = await make("summer");
let revision = first;
let damaged = false;
let connected = true;
const requests: string[] = [];
const blocks: string[] = [];
for (const name of await readdir(join(second, "blocks"))) {
  files.add("blocks/" + name);
}
const server = Bun.serve({
  hostname: "127.0.0.1",
  port: 0,
  fetch(request) {
    if (!connected) return new Response(null, { status: 503 });
    const url = new URL(request.url);
    if (!url.pathname.startsWith("/school/"))
      return new Response(null, { status: 404 });
    const name = url.pathname.slice("/school/".length) || "index.html";
    if (!files.has(name)) {
      return new Response(null, { status: 404 });
    }
    requests.push(name);
    const path = join(revision, name);
    if (name.startsWith("blocks/")) {
      blocks.push(path);
      if (damaged) return new Response(new Uint8Array(Bun.file(path).size));
    }
    return new Response(Bun.file(path), {
      headers: { "Cache-Control": "no-store" },
    });
  },
});

const address = new URL("school/", server.url).href;
const browser = await launch();
const release = (page: Page) =>
  page.locator('meta[name="winter-release"]').getAttribute("content");
const started = async (page: Page) => {
  await page.waitForFunction(
    () => document.getElementById("loading")?.hidden,
    null,
    { timeout: 39000 },
  );
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
};

try {
  const context = await browser.newContext({
    hasTouch: true,
    viewport: { width: 1280, height: 720 },
  });
  const page = await context.newPage();
  const game = new GamePage(page, folder);
  const startedAt = performance.now();
  page.on("console", (m) => {
    if (!m.text().startsWith("INPUT_STATE "))
      console.log(m.text().slice(0, 193));
  });
  try {
    await page.goto(address);
    await game.save("installing");
    await started(page);
    const initial = await release(page);
    console.log("FIRST_INSTALL_MS", Math.round(performance.now() - startedAt));
    console.log("FIRST_NETWORK", requests.join(" "));
    for (const file of ["index.wasm", "index.pck"]) {
      assert.equal(
        requests.filter((name) => name === file).length,
        1,
        "initial fetch " + file,
      );
    }
    await game.ready();
    await game.save("ready");
    await page.evaluate(async () => {
      await caches.open("other-game");
      const prompt = new Event("beforeinstallprompt", { cancelable: true });
      Object.assign(prompt, {
        prompt: async () => {
          document.title = "Install requested";
        },
      });
      window.dispatchEvent(prompt);
    });
    await page.keyboard.press("Escape");
    await game.at("pause");
    await game.touch("web-install");
    await page.waitForFunction(() => document.title === "Install requested");
    await page.keyboard.press("Escape");
    await game.at("play");
    await page.keyboard.press("Tab");
    await game.until(([view]) => view.hero === "Лев", "save a second hero");
    await page.waitForTimeout(1000);
    connected = false;
    await context.setOffline(true);
    const fromCache = await page.goto(address + "index.html?offline");
    assert.ok(fromCache?.fromServiceWorker());
    await started(page);
    await game.next();
    assert.equal(game.view().hero, "Лев");
    assert.equal(await release(page), initial);
    console.log("FIRST_OFFLINE_OK");
    connected = true;
    await context.setOffline(false);
    await page.waitForTimeout(480);
    revision = second;
    damaged = true;
    const broken = await page.evaluate(async () => {
      const reg = await navigator.serviceWorker.ready;
      await reg.update();
      const worker = reg.installing;
      if (!worker) return reg.waiting ? "waiting" : "none";
      return new Promise<string>((resolve) => {
        function change() {
          if (worker?.state === "redundant" || worker?.state === "installed") {
            resolve(worker.state);
          }
        }
        worker.addEventListener("statechange", change);
        change();
        window.setTimeout(() => resolve("timeout"), 8000);
      });
    });
    console.log("BAD_UPDATE", broken);
    assert.ok(broken === "redundant" || broken === "none");
    assert.equal(await page.locator("#update").isVisible(), false);
    assert.equal(await release(page), initial);
    assert.ok(blocks.length > 0, "reject a corrupt pack block");
    blocks.length = 0;
    damaged = false;
    await page.evaluate(() => window.dispatchEvent(new Event("online")));
    await page.locator("#update").waitFor({ state: "visible", timeout: 11000 });
    assert.equal(await release(page), initial);
    await game.save("later");
    await page.setViewportSize({ width: 375, height: 812 });
    await game.until(
      ([view]) => view.size[0] === 375,
      "resize with update visible",
    );
    const box = await page.locator("#update").boundingBox();
    assert.ok(box && box.x >= 0 && box.x + box.width <= 375);
    await game.save("mobile");
    await page.locator("#later").click();
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.keyboard.press("Escape");
    await game.until(
      ([view]) => !!view.buttons["web-update"],
      "update from pause",
    );
    const duoPage = await context.newPage();
    const duo = new GamePage(duoPage, folder);
    const split = await duoPage.goto(address + "#duo");
    assert.ok(split?.fromServiceWorker());
    await started(duoPage);
    await duo.until((v) => v.length === 2, "two subviewports");
    await duoPage.locator("#update").waitFor({ state: "visible" });
    assert.equal(await duoPage.locator("#update").count(), 1);
    assert.equal(await release(duoPage), initial);
    await duo.save("together");
    connected = false;
    await context.setOffline(true);
    await page.bringToFront();
    await Promise.all([
      page.waitForEvent("load", { timeout: 14000 }),
      game.touch("web-update"),
    ]);
    await started(page);
    const current = await release(page);
    assert.notEqual(current, initial);
    await game.next();
    assert.equal(game.view().hero, "Лев");
    await duoPage.bringToFront();
    assert.equal(await release(duoPage), initial);
    await Promise.all([
      duoPage.waitForEvent("load", { timeout: 10000 }),
      duoPage.locator("#apply").click(),
    ]);
    await started(duoPage);
    assert.equal(await release(duoPage), current);
    assert.equal(new URL(duoPage.url()).hash, "#duo");
    await duoPage.close();
    await page.bringToFront();
    const info = await page.evaluate(async () => {
      const manifest = await (await fetch("./index.manifest.json")).json();
      const icons = await Promise.all(
        manifest.icons.map(async ({ src }: { src: string }) => {
          const icon = new Image();
          icon.src = src;
          await icon.decode();
          return icon.naturalWidth;
        }),
      );
      return {
        settings: [manifest.start_url, manifest.scope, manifest.display],
        icons,
        keys: await caches.keys(),
        worker: (await navigator.serviceWorker.ready).active?.state,
        wasm: (await fetch("index.wasm")).headers.get("Content-Type"),
      };
    });
    assert.deepEqual(info.icons, [192, 512, 512]);
    assert.deepEqual(info.settings, ["./", "./", "standalone"]);
    assert.equal(info.wasm, "application/wasm");
    assert.equal(info.worker, "activated");
    assert.ok(info.keys.includes("other-game"));
    assert.equal(
      info.keys.filter((key) => key.startsWith("winter-school-godot:")).length,
      1,
    );
    for (const file of ["index.wasm", "index.pck"]) {
      assert.equal(
        requests.filter((name) => name === file).length,
        1,
        "reuse " + file,
      );
    }
    const bytes = blocks.reduce((sum, path) => sum + Bun.file(path).size, 0);
    assert.ok(bytes > 0 && bytes < Bun.file(join(second, "index.pck")).size);
    if (!process.env.PREVIOUS_PACK) assert.equal(bytes, 112);
    console.log("PACK_UPDATE", blocks.length, "blocks", bytes, "bytes");
    game.checkErrors();
    duo.checkErrors();
    console.log("PWA_OK", initial, current, info.icons);
  } catch (error) {
    await game.save("failed");
    console.log(
      "LAST_INSTALL",
      await page.locator("#phase").textContent(),
      await release(page),
    );
    console.log("REQUESTS", requests.join(" "));
    throw error;
  }
} finally {
  await browser.close();
  server.stop(true);
}
