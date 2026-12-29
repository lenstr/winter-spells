import { launch } from "./browser";
import { resolution } from "./resolution";
import { saveGL, traceGL } from "./gl_trace";
import { mkdir, readdir } from "node:fs/promises";
import { join } from "node:path";
import { strict as assert } from "node:assert";

const root = process.env.WEB_ROOT ?? "dist/web";
const files = new Set(await readdir(root));
const results = process.env.WINTER_RESULTS ?? "build/web";
await mkdir(results, { recursive: true });
const flags = process.argv.slice(2);
const args = flags.length ? flags : ["--verify"];
const html = (await Bun.file(root + "/index.html").text()).replace(
  '"args":[]',
  '"args":' + JSON.stringify(["--", ...args]),
);
const host = Bun.serve({
  hostname: "127.0.0.1",
  port: 0,
  fetch(request) {
    const name = new URL(request.url).pathname.slice(1) || "index.html";
    if (name === "index.html") {
      return new Response(html, {
        headers: { "Content-Type": "text/html; charset=utf-8" },
      });
    }
    if (files.has(name)) {
      return new Response(Bun.file(join(root, name)));
    }
    return new Response(null, { status: 404 });
  },
});
const browser = await launch();
try {
  const screens = {
    portrait: { width: 390, height: 844 },
    landscape: { width: 844, height: 390 },
    narrow: { width: 320, height: 568 },
    compact: { width: 486, height: 768 },
    horizontal: { width: 568, height: 320 },
    tablet: { width: 611, height: 480 },
  };
  const screen = Object.entries(screens).find(([name]) =>
    flags.includes("--" + name),
  );
  const phone = screen !== undefined;
  const page = await browser.newPage({
    viewport: screen?.[1] ?? resolution(flags),
    isMobile: phone,
    hasTouch: phone,
    deviceScaleFactor: 1,
  });
  const cdp = await browser.newBrowserCDPSession();
  if (flags.includes("--trace-gl")) {
    await traceGL(page);
  }
  const start = performance.now();
  async function memory() {
    const { processInfo } = await cdp.send("SystemInfo.getProcessInfo");
    const renderers = processInfo.filter((p) => p.type === "renderer");
    const readings = renderers.map((p) => {
      const out = Bun.spawnSync(["ps", "-o", "rss=", "-p", String(p.id)]);
      return Number(out.stdout.toString().trim());
    });
    console.log("LARGEST_RENDERER_RSS_KIB", Math.max(...readings, 0));
  }
  const captures: Promise<unknown>[] = [];
  const problems: string[] = [];
  const downloaded: Promise<[number, number]>[] = [];
  const expected: [number, number][] = [];
  if (flags.includes("--photo")) {
    page.on("download", (download) => {
      const index = downloaded.length;
      const task = async (): Promise<[number, number]> => {
        const name = download.suggestedFilename();
        assert.match(name, /^Зимние чары — [0-9]{3}\.png$/);
        const file = join(results, "photo-" + index + ".png");
        await download.saveAs(file);
        const data = await Bun.file(file).bytes();
        const header = new DataView(data.buffer, data.byteOffset);
        assert.equal(header.getUint32(0), 0x89504e47);
        const w = header.getUint32(16);
        const h = header.getUint32(20);
        assert.ok(data.byteLength > 0.24 * w * h, "Blank frame");
        console.log("BROWSER_PNG", name, w, h, data.byteLength);
        return [w, h];
      };
      downloaded.push(
        task().catch((error) => {
          problems.push(String(error));
          return [0, 0];
        }),
      );
    });
  }
  page.on("pageerror", (error) => {
    console.error(error);
    problems.push(String(error));
  });
  page.on("console", (message) => {
    const line = message.text();
    console.log(line.slice(0, 600));
    if (flags.includes("--trace-gl") && /^(SLOW |FRAME |READY )/.test(line)) {
      console.log("GL_TICK", Math.round(performance.now() - start), line);
    }
    if (line.startsWith("SNAPSHOT ")) {
      const [, w, h] = line.split(" ");
      expected.push([Number(w), Number(h)]);
    }
    if (line.startsWith("AUDIO_UNLOCK ")) {
      captures.push(page.mouse.click(14, 230));
    }
    if (line.startsWith("READY ")) {
      console.log("LOAD_MS", Math.round(performance.now() - start));
    }
    if (line.startsWith("MEASURE ")) {
      captures.push(memory());
    }
    if (line.startsWith("FRAME ")) {
      const file = line.slice(6).replace(/[^a-z0-9_-]/gi, "");
      captures.push(page.screenshot({ path: join(results, file + ".png") }));
    }
    if (/SCRIPT ERROR|WebGL: INVALID|GL_INVALID|ERROR:|FAIL /.test(line)) {
      problems.push(line);
    }
  });
  const resultPromise = page.waitForEvent("console", {
    timeout: [
      "--circuit",
      "--through",
      "--village",
      "--adventures",
      "--school-day",
    ].some((key) => flags.includes(key))
      ? 480000
      : 120000,
    predicate: (msg) => msg.text().startsWith("WINTER_RESULT "),
  });
  await page.goto(host.url.href + "index.html");
  await page.mouse.click(14, 230);
  const event = await resultPromise;
  const report = JSON.parse(event.text().slice("WINTER_RESULT ".length));
  if (flags.includes("--trace-gl")) {
    await saveGL(page, join(results, "graphics.json"));
  }
  await Promise.all(captures);
  if (flags.includes("--photo")) {
    const pictures = await Promise.all(downloaded);
    assert.deepEqual(pictures, expected, problems.join("\n"));
    assert.equal(pictures.length, flags.includes("--duo") ? 2 : 4);
  }
  assert.deepEqual(problems, []);
  assert.equal(report.failures, 0);
} finally {
  await browser.close();
  host.stop(true);
}
