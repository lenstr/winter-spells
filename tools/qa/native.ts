import { join, resolve } from "node:path";
import { mkdir } from "node:fs/promises";
import assert from "node:assert/strict";
import { resolution } from "./resolution";

const root = resolve(process.env.WINTER_RESULTS ?? "build/native");
await mkdir(root, { recursive: true });
const app = resolve(
  process.env.APP ?? "dist/macos/WinterSpells.app/Contents/MacOS/Зимние чары",
);
const user = process.argv.slice(2);
const flags = user.length ? user : ["--verify"];
const size = resolution(flags);
// A minimized AppKit window stops receiving draw events. For automated
// screenshots the game submits each draw explicitly, still on the GPU.
// Benchmarks use the ordinary visible window unless the caller explicitly
// requests a separate offscreen profile. Never switch modes during a run.
const covered =
  process.platform === "darwin" &&
  !flags.includes("--window-modes") &&
  (flags.includes("--offscreen") ||
    ((flags.includes("--verify") || flags.includes("--check-edits")) &&
      !["--profile", "--costs", "--inputs", "--reel"].some((option) =>
        flags.includes(option),
      )));
const start = performance.now();
const child = Bun.spawn(
  [
    app,
    "--audio-driver",
    "Dummy",
    ...(flags.includes("--native-scale") && !process.env.WINTER_RESOLUTION
      ? []
      : ["--resolution", `${size.width}x${size.height}`]),
    ...(flags.includes("--profile") ? ["--disable-vsync"] : []),
    ...(covered ? ["--disable-render-loop"] : []),
    "--quit-after",
    "30000",
    "--",
    ...flags,
    ...(covered ? ["--covered"] : []),
  ],
  {
    env: { ...process.env, WINTER_RESULTS: root },
    stdout: "pipe",
    stderr: "pipe",
  },
);
let peak = 0;
let latest = 0;
let problems = 0;
let passed = false;
function sample() {
  const result = Bun.spawnSync(["ps", "-o", "rss=", "-p", String(child.pid)]);
  const rss = Number(result.stdout.toString().trim());
  if (Number.isFinite(rss)) {
    latest = rss;
    peak = Math.max(peak, rss);
  }
}
const sampler = setInterval(sample, 225);
async function read(stream: ReadableStream<Uint8Array>) {
  const decoder = new TextDecoder();
  let rest = "";
  for await (const chunk of stream) {
    const lines = (rest + decoder.decode(chunk, { stream: true })).split("\n");
    rest = lines.pop() ?? "";
    for (const line of lines) {
      console.log(line);
      if (/ERROR:|FAIL |WARNING:/.test(line)) {
        problems++;
      }
      if (line.startsWith("READY ")) {
        console.log("LOAD_MS", Math.round(performance.now() - start));
      }
      if (line.startsWith("MEASURE ")) {
        console.log("RSS_KIB", latest, "PEAK_KIB", peak);
      }
      if (line.startsWith('WINTER_RESULT {"failures":0}')) {
        passed = true;
      }
    }
  }
}
try {
  await Promise.all([child.exited, read(child.stdout), read(child.stderr)]);
} finally {
  clearInterval(sampler);
}
assert.equal(child.exitCode, 0);
assert.equal(problems, 0);
assert.ok(passed);
