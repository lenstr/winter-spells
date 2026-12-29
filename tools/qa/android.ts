// Run an exported game on a USB-connected device. Only --apply can
// attach to a live game on a specified port. Other runs use a fresh tab.
import { join } from "node:path";
import { mkdir, readdir } from "node:fs/promises";
import assert from "node:assert/strict";
import type { Point, View } from "./game_page";

function adb(...args: string[]) {
  const cmd = Bun.spawnSync(["adb", ...args]);
  if (cmd.exitCode) throw new Error(cmd.stderr.toString());
  return cmd.stdout.toString().trim();
}

const output = process.env.WINTER_RESULTS ?? "build/android";
const root = process.env.WEB_ROOT ?? "dist/web";
const names = new Set(await readdir(root));
await mkdir(output, { recursive: true });
if (names.has("blocks")) {
  for (const name of await readdir(join(root, "blocks"))) {
    names.add("blocks/" + name);
  }
}
const flags = process.argv.slice(2);
if (!flags.length) flags.push("--comparison", "--groups=yard", "--frames=120");
const touch = flags.includes("--touch-play");
const update = flags.find((flag) => flag.startsWith("--update-offline="));
const updatePort = update?.split("=")[1];
if (update) {
  assert(
    updatePort && /^\d{4,5}$/.test(updatePort) && Number(updatePort) <= 65535,
  );
}
const apply = flags.includes("--apply");
if (apply) assert(update, "Use --apply together with --update-offline=PORT");
const offline = flags.includes("--play-offline") || !!update;
if (offline)
  assert.equal(
    flags.length,
    apply ? 2 : 1,
    "Offline play uses the unmodified export",
  );
const args = touch
  ? ["--", "--verify", "--inputs"]
  : ["--", ...(flags.includes("--verify") ? [] : ["--profile"]), ...flags];
const original = await Bun.file(join(root, "index.html")).text();
assert(original.includes('"args":[]'));
const html = offline
  ? original
  : original.replace('"args":[]', '"args":' + JSON.stringify(args));
const nonce = crypto.randomUUID();
const server = Bun.serve({
  hostname: "127.0.0.1",
  port: 0,
  fetch(request) {
    const id = new URL(request.url).pathname.slice(1);
    if (id === nonce)
      return new Response("<title>Winter GPU test</title>", {
        headers: { "Content-Type": "text/html" },
      });
    if (id === "index.html") {
      const headers = new Headers({
        "Content-Type": "text/html; charset=utf-8",
      });
      return new Response(html, {
        headers,
      });
    }
    if (names.has(id)) return new Response(Bun.file(join(root, id)));
    return new Response(null, { status: 404 });
  },
});
const serial = adb("get-serialno");
assert(
  serial && serial !== "unknown",
  "Connect one unlocked Android phone or set ANDROID_SERIAL",
);
process.env.ANDROID_SERIAL = serial;
if (updatePort) {
  adb("reverse", "--no-rebind", "tcp:" + updatePort, "tcp:" + server.port);
}
const port = updatePort ?? adb("reverse", "tcp:0", "tcp:" + server.port);
const base = "http://127.0.0.1:" + port + "/";
const cdp = adb("forward", "tcp:0", "localabstract:chrome_devtools_remote");
const devtools = "http://127.0.0.1:" + cdp + "/json/";
type PageTab = {
  id: string;
  url: string;
  type: string;
  webSocketDebuggerUrl: string;
};
async function pages(): Promise<PageTab[]> {
  const response = await fetch(devtools + "list", {
    signal: AbortSignal.timeout(3000),
  });
  assert(response.ok, "Cannot list Chrome tabs");
  const list: PageTab[] = await response.json();
  return list.filter((item) => item.type === "page");
}

async function findGameTab(url: string) {
  let tabs = await pages().catch(() => []);
  if (!tabs.length) {
    // A backgrounded Chrome can expose an empty tab list until its
    // activity resumes. Look again before opening a second copy.
    adb(
      "shell",
      "am",
      "start",
      "--user",
      "current",
      "-W",
      "-a",
      "android.intent.action.MAIN",
      "-c",
      "android.intent.category.LAUNCHER",
      "-p",
      "com.android.chrome",
    );
    tabs = await pages();
  }
  const matches = tabs.filter((item) => item.url.split("#")[0] === url);
  assert(matches.length <= 1, "Several game tabs are open on this port");
  return matches[0];
}

let tab: PageTab | undefined;
const playURL = base + "index.html";
let existing = false;
let keep = false;
let ws: WebSocket | undefined;
try {
  console.log(
    "DEVICE",
    adb("shell", "getprop", "ro.product.model"),
    flags.join(" "),
  );
  if (apply) {
    tab = await findGameTab(playURL);
    existing = !!tab;
  }
  if (!tab) {
    adb(
      "shell",
      "am",
      "start",
      "-a",
      "android.intent.action.VIEW",
      "-d",
      base + nonce,
      "-p",
      "com.android.chrome",
    );
    for (let i = 0; i < 80 && !tab; i++) {
      await Bun.sleep(200);
      try {
        tab = (await pages()).find((item) => item.url === base + nonce);
      } catch {}
    }
  }
  assert(tab, "Open Chrome and unlock the device");
  const socket = new WebSocket(
    tab.webSocketDebuggerUrl.replace(/^ws:\/\/[^/]+/, "ws://127.0.0.1:" + cdp),
  );
  ws = socket;
  const done = Promise.withResolvers<void>();
  let seq = 0;
  const waiting = new Map<
    number,
    ReturnType<typeof Promise.withResolvers<any>>
  >();
  const screenshots: Promise<void>[] = [];
  let state: View | undefined;
  const now = performance.now();
  function call(method: string, params: object = {}) {
    const reply = Promise.withResolvers<any>();
    waiting.set(++seq, reply);
    socket.send(JSON.stringify({ id: seq, method, params }));
    return reply.promise;
  }
  async function shot(file: string) {
    const res = await call("Page.captureScreenshot", {
      format: "jpeg",
      quality: 88,
    });
    await Bun.write(
      join(output, file + ".jpg"),
      Buffer.from(res.data, "base64"),
    );
  }
  let failed = false;
  socket.onmessage = (event) => {
    const { id, method, params, result, error } = JSON.parse(event.data);
    if (id) {
      const reply = waiting.get(id);
      waiting.delete(id);
      if (error) reply?.reject(Error(error.message));
      else reply?.resolve(result);
    } else if (method === "Runtime.consoleAPICalled") {
      const line = params.args
        .map((arg: any) => arg.value ?? arg.description)
        .join(" ");
      if (line.startsWith("INPUT_STATE ")) {
        state = JSON.parse(line.slice("INPUT_STATE ".length))[0];
        return;
      }
      if (!line.startsWith("SLOW ") || flags.includes("--trace-load")) {
        console.log(line.slice(0, 600));
      }
      if (/^(SCRIPT ERROR|ERROR:|FAIL )/.test(line)) failed = true;
      if (line.startsWith("READY "))
        console.log("LOAD_MS", Math.round(performance.now() - now));
      if (line.startsWith("FRAME "))
        screenshots.push(shot(line.slice(6).replace(/[^a-z0-9_-]/gi, "")));
      if (line.startsWith("WINTER_RESULT ")) {
        if (failed || JSON.parse(line.slice(14)).failures)
          done.reject(Error("Scenario failed"));
        else done.resolve();
      }
    } else if (method === "Runtime.exceptionThrown") {
      console.log(
        "EXCEPTION",
        params.exceptionDetails.exception?.description?.slice(0, 300),
      );
    } else if (method === "Inspector.targetCrashed")
      done.reject(Error("Chrome renderer crashed"));
  };
  await new Promise<void>((resolve, reject) => {
    socket.onopen = () => resolve();
    socket.onerror = () => reject(Error("CDP unavailable"));
  });
  socket.onclose = () => done.reject(Error("Tab closed"));
  await call("Runtime.enable");
  await call("Page.enable");
  await call("Inspector.enable");
  if (existing) await call("Page.bringToFront");
  const screen = await call("Runtime.evaluate", {
    expression:
      "[innerWidth,innerHeight,devicePixelRatio,document.visibilityState]",
    returnByValue: true,
  });
  console.log("SCREEN", screen.result.value);
  if (!offline)
    await call("Page.addScriptToEvaluateOnNewDocument", {
      source: `
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      const result = start.apply(this, args);
      if (this.loop && this.buffer?.duration > 45) {
        window.theme = {source: this, started: this.context.currentTime, ended: false};
        this.addEventListener("ended", () => { window.theme.ended = true; });
      }
      return result;
    };
    addEventListener("load",async()=>{
      console.log("VIEW",innerWidth,innerHeight,devicePixelRatio,document.visibilityState);
      try { await navigator.wakeLock.request("screen"); } catch {}
    });
  `,
    });
  async function waitFor(description: string, check: (view: View) => boolean) {
    const deadline = performance.now() + 90000;
    while (!state || !check(state)) {
      if (performance.now() > deadline)
        throw Error(description + " on " + state?.page);
      await Bun.sleep(75);
    }
    console.log("TOUCH", description, state.page, state.size, state.screen);
    return state;
  }
  async function send(type: string, points: Point[]) {
    await call("Input.dispatchTouchEvent", {
      type,
      touchPoints: points.map(([x, y], id) => ({ x, y, id })),
    });
  }
  async function tap(id: string) {
    const page = await waitFor(id, (v) => !!v.buttons[id]);
    await send("touchStart", [page.buttons[id]]);
    await send("touchEnd", []);
  }
  async function play() {
    await waitFor("author", (v) => v.page === "creator");
    await Bun.sleep(550);
    await shot("creator");
    await tap("submit");
    await waitFor("sorting", (v) => v.page === "assembly");
    await tap("skip");
    const yard = await waitFor("courtyard", (v) => v.page === "play");
    assert(yard.mobile && yard.economy, "automatic mobile profile");
    if (!yard.route) {
      await tap("map");
      await waitFor("atlas", (v) => v.page === "map");
      await tap("to/hall");
    }
    await tap("cancel_route");
    const start = await waitFor("stick", (v) => !v.route && !!v.stick);
    await shot("start");
    const [x, y] = start.stick;
    await send("touchStart", [[x, y]]);
    await send("touchMove", [[x, y - 50]]);
    await waitFor(
      "moving",
      (v) =>
        Math.hypot(v.point[0] - start.point[0], v.point[1] - start.point[1]) >
        1,
    );
    await send("touchEnd", []);
    await tap("pause");
    await waitFor("pause", (v) => v.page === "pause");
    await shot("pause");
    await tap("close");
    await waitFor("resume", (v) => v.playing);
    await shot("resume");
    const music = await call("Runtime.evaluate", {
      expression: `window.theme && {
        seconds: theme.source.context.currentTime - theme.started,
        state: theme.source.context.state,
        ended: theme.ended
      }`,
      returnByValue: true,
    });
    const clock = music.result.value;
    console.log("THEME", clock);
    assert(clock?.state === "running" && clock.seconds > 1 && !clock.ended);
    assert(!failed);
    console.log("ANDROID_TOUCH_OK");
  }
  const version = original.match(
    /name="winter-release" content="([a-f0-9]+)"/,
  )?.[1];
  if (offline) assert(version);
  async function checkOffline() {
    const url = playURL;
    for (;;) {
      await Bun.sleep(700);
      if (socket.readyState !== WebSocket.OPEN) throw Error("USB disconnected");
      const report = await call("Runtime.evaluate", {
        expression: `location.href.split("#")[0] === ${JSON.stringify(url)} &&
          document.querySelector('meta[name="winter-release"]')?.content === ${JSON.stringify(version)} &&
          document.getElementById("update")?.hidden &&
          !window.WinterSchool?.canUpdate &&
          document.getElementById("loading")?.hidden &&
          !!navigator.serviceWorker.controller`,
        returnByValue: true,
      });
      if (report.result?.value === true) break;
    }
    // Close the HTTP listener before testing the actual worker. No reload
    // or other interference with a game the player may already be using.
    server.stop(true);
    const result = await call("Runtime.evaluate", {
      awaitPromise: true,
      returnByValue: true,
      expression: `(async () => {
        if (location.href.split("#")[0] !== ${JSON.stringify(url)}) return false;
        const service = navigator.serviceWorker;
        const registration = await service.getRegistration();
        if (!registration?.active || registration.waiting || registration.installing) return false;
        const active = await new Promise(resolve => {
          function versionReceived(event) {
            if (event.source !== service.controller || event.data?.type !== "school-version") return;
            service.removeEventListener("message", versionReceived);
            resolve(event.data.version);
          }
          service.addEventListener("message", versionReceived);
          service.controller.postMessage("school-version");
        });
        if (active !== ${JSON.stringify(version)}) return false;
        const store = "winter-school-godot:" + registration.scope + ":" + active;
        const metadata = await caches.match("./.winter-contents", {cacheName: store});
        if (!metadata) return false;
        const files = await metadata.json();
        const expected = ["index.html","index.pck","index.wasm","index.js"];
        if (!expected.every(name => files.some(f => f.path === name))) return false;
        for (const file of files) {
          const response = await fetch(file.path, {cache:"no-store"});
          if (!response.ok || (await response.blob()).size !== file.bytes) return false;
        }
        return {count: files.length, version: active};
      })()`,
    });
    assert(result.result?.value?.count > 0, "Offline assets missing");
    assert.equal(result.result.value.version, version);
    keep = true;
    console.log("ANDROID_OFFLINE_READY", url, result.result.value);
  }
  async function updateOffline() {
    const expected = existing ? playURL : base + nonce;
    const result = await call("Runtime.evaluate", {
      awaitPromise: true,
      returnByValue: true,
      expression: `(async () => {
        if (location.href.split("#")[0] !== ${JSON.stringify(expected)}) return false;
        if (${existing} && !document.querySelector('meta[name="winter-release"]')) return false;
        const registration = await navigator.serviceWorker.getRegistration();
        const key = "winter-school-godot:" + location.origin + "/:";
        if (!registration || !(await caches.keys()).some(name => name.startsWith(key))) return false;
        await registration.update();
        while (registration.installing) await new Promise(resolve => setTimeout(resolve, 200));
        const name = key + ${JSON.stringify(version)};
        if (!await caches.has(name)) return false;
        if (${existing}) {
          const release = document.querySelector('meta[name="winter-release"]').content;
          if (release !== ${JSON.stringify(version)}) {
            navigator.serviceWorker.controller?.postMessage("school-version");
            const ready = () => window.WinterSchool?.canUpdate &&
              window.WinterSchool?.checkpoint && document.getElementById("loading")?.hidden;
            while (!ready()) await new Promise(resolve => setTimeout(resolve, 200));
            // Use the ordinary game action, including its save checkpoint.
            window.WinterSchool.update();
          }
          return true;
        }
        registration.waiting?.postMessage("school-activate");
        while (registration.waiting || registration.active?.state !== "activated") {
          await new Promise(resolve => setTimeout(resolve, 200));
        }
        return true;
      })()`,
    });
    assert.equal(
      result.result?.value,
      true,
      "No matching game cache or update failed",
    );
    if (apply) {
      if (!existing) await call("Page.navigate", { url: playURL });
      await checkOffline();
      return;
    }
    server.stop(true);
    const check = await call("Runtime.evaluate", {
      awaitPromise: true,
      returnByValue: true,
      expression: `(async () => {
        const response = await fetch("./index.html", {cache: "no-store"});
        const page = new DOMParser().parseFromString(await response.text(), "text/html");
        return page.querySelector('meta[name="winter-release"]').content;
      })()`,
    });
    assert.equal(check.result?.value, version);
    console.log("ANDROID_UPDATED", base + "index.html", version);
  }
  if (!update) await call("Page.navigate", { url: base + "index.html" });
  const timer = setTimeout(
    () => done.reject(Error("Profile timed out")),
    Number(process.env.TIMEOUT_MS ?? 240000),
  );
  try {
    if (update) await Promise.race([done.promise, updateOffline()]);
    else if (offline) await Promise.race([done.promise, checkOffline()]);
    else if (touch) await Promise.race([done.promise, play()]);
    else await done.promise;
    await Promise.all(screenshots);
  } catch (error) {
    if (!offline && socket.readyState === 1)
      await shot("failure").catch(() => {});
    throw error;
  } finally {
    clearTimeout(timer);
  }
} finally {
  if (ws) ws.onclose = null;
  ws?.close();
  if (tab && !keep && !existing)
    await fetch(devtools + "close/" + tab.id).catch(() => {});
  for (const [command, id] of [
    ["forward", cdp],
    ["reverse", port],
  ]) {
    try {
      adb(command, "--remove", "tcp:" + id);
    } catch {
      console.warn("USB connection lost while closing", command);
    }
  }
  server.stop(true);
}
