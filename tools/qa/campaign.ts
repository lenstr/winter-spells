import { strict as assert } from "node:assert";
import { mkdir, readdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { launch } from "./browser";

// Keep one origin in one fresh browser context, but close each page. In the
// native build each chapter is launched as a new process. No fixture saves.
const valley = process.argv.includes("--valley");
const chapters = valley
  ? ["valley_start", "valley_continue", "valley_delivery", "valley_journal"]
  : ["valley", "towers", "race", "brew", "five", "nine", "finale", "again"];
const target =
  process.argv.slice(2).find((arg) => arg !== "--valley") ?? "both";
assert.ok(
  ["native", "web", "both"].includes(target),
  "Expected native, web or both",
);
const root = resolve(
  process.env.WINTER_RESULTS ??
    (valley ? "build/valley-restores" : "build/campaign"),
);
const id = crypto.randomUUID().replaceAll("-", "");
const flags = (chapter: string) => ["--verify", "--campaign", id, chapter];

function compareRecords(rows: string[]) {
  if (valley) {
    assert.equal(
      rows.length,
      3,
      "record after capture and two further launches",
    );
    assert.equal(new Set(rows).size, 1, "lake record changed on restart");
  }
}

async function nativeCampaign() {
  const results = join(root, "native");
  const rows: string[] = [];
  await mkdir(results, { recursive: true });
  for (const chapter of chapters) {
    console.log("native", chapter);
    const child = Bun.spawn(
      [process.execPath, "run", "tools/qa/native.ts", ...flags(chapter)],
      {
        env: { ...process.env, WINTER_RESULTS: results },
        stdout: "pipe",
        stderr: "inherit",
      },
    );
    const transcript = await new Response(child.stdout).text();
    process.stdout.write(transcript);
    rows.push(
      ...transcript
        .split(/\r?\n/)
        .filter((line) => line.startsWith("VALLEY_RECORD ")),
    );
    assert.equal(await child.exited, 0, chapter);
  }
  compareRecords(rows);
}

async function webCampaign() {
  const results = join(root, "web");
  const rows: string[] = [];
  await mkdir(results, { recursive: true });
  const folder = process.env.WEB_ROOT ?? "dist/web";
  const files = new Set(await readdir(folder));
  const html = await Bun.file(join(folder, "index.html")).text();
  const host = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    fetch(request) {
      const url = new URL(request.url);
      const file = url.pathname.slice(1);
      const chapter = url.searchParams.get("chapter");
      if (file === "index.html" && chapter && chapters.includes(chapter)) {
        const args = JSON.stringify(["--", ...flags(chapter)]);
        return new Response(html.replace('"args":[]', '"args":' + args), {
          headers: {
            "Content-Type": "text/html; charset=utf-8",
            "Cache-Control": "no-store",
          },
        });
      }
      if (files.has(file)) {
        return new Response(Bun.file(join(folder, file)));
      }
      return new Response(null, { status: 404 });
    },
  });
  const browser = await launch();
  try {
    const context = await browser.newContext({
      viewport: { width: 1366, height: 768 },
      // The offline installation has a separate test. Here each boot gets
      // its own instrumentation arguments and shares the same IndexedDB.
      serviceWorkers: "block",
    });
    for (const chapter of chapters) {
      console.log("web", chapter);
      const page = await context.newPage();
      const errors: string[] = [];
      const captures: Promise<unknown>[] = [];
      page.on("pageerror", (error) => errors.push(String(error)));
      page.on("console", (message) => {
        const text = message.text();
        console.log(text.slice(0, 440));
        if (text.startsWith("VALLEY_RECORD ")) {
          rows.push(text);
        }
        if (/SCRIPT ERROR|WebGL: INVALID|GL_INVALID|ERROR:|FAIL /.test(text)) {
          errors.push(text);
        }
        if (text.startsWith("FRAME ")) {
          const filename = text.slice(6).replace(/[^a-z0-9_-]/gi, "");
          captures.push(
            page.screenshot({ path: join(results, filename + ".png") }),
          );
        }
      });
      const done = page.waitForEvent("console", {
        predicate: (event) => event.text().startsWith("WINTER_RESULT "),
        timeout: 150000,
      });
      await page.goto(host.url.href + "index.html?chapter=" + chapter);
      await page.mouse.click(14, 230);
      const report = JSON.parse(
        (await done).text().slice("WINTER_RESULT ".length),
      );
      await Promise.all(captures);
      assert.deepEqual(errors, []);
      assert.equal(report.failures, 0);
      await page.close();
    }
    compareRecords(rows);
  } finally {
    await browser.close();
    host.stop(true);
  }
}

if (target !== "web") {
  await nativeCampaign();
}
if (target !== "native") {
  await webCampaign();
}
