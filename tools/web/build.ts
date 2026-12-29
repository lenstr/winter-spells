import { boundaries, directoryOffset, blockPath, type Block } from "./pack";
import { strict as assert } from "node:assert";
import { mkdir, rename, rm } from "node:fs/promises";
import { join, resolve } from "node:path";

const folder = resolve(process.env.WEB_ROOT ?? "dist/web");
const edition = resolve(process.env.OFFLINE_ROOT ?? "dist/offline");
const source = import.meta.dir;
const read = (path: string) => Bun.file(join(source, path)).text();
const file = (path: string) => Bun.file(join(folder, path));
const digest = (bytes: string | Uint8Array) =>
  new Bun.CryptoHasher("sha256").update(bytes).digest("base64");
const uri = async (path: string, type: string) =>
  "data:" +
  type +
  ";base64," +
  Buffer.from(await Bun.file(path).bytes()).toString("base64");

async function bundle(path: string, define: Record<string, string> = {}) {
  const build = await Bun.build({
    target: "browser",
    format: "iife",
    entrypoints: [join(source, path)],
    define,
    minify: false,
  });
  if (!build.success) throw new AggregateError(build.logs, "Building " + path);
  return (await build.outputs[0].text()).replaceAll(
    /<\/script/gi,
    "<\\/script",
  );
}

const original = await file("index.html").text();
const configText = original.match(/const GODOT_CONFIG = (\{[^\n]+?\});/)?.[1];
assert.ok(
  configText,
  "Missing engine configuration. Export Web before packaging.",
);
const config = JSON.parse(configText);
const flags = process.argv.slice(2);
if (process.env.WINTER_WEB_TEMPLATE) {
  config.fileSizes["index.wasm"] = (await file("index.wasm").stat()).size;
}
if (flags.includes("--inputs")) {
  // Used only by the two-release installation test fixture.
  assert.notEqual(folder, resolve("dist/web"));
  config.fileSizes["index.pck"] = file("index.pck").size;
  config.args = [
    "--",
    "--verify",
    "--inputs",
    "--install-probe",
    "--test-folder",
    "a".repeat(32),
  ];
}
const basic = await read("shell.html");
const css = (await read("shell.css"))
  .replace(
    "__WINTER_FONT__",
    await uri("assets/fonts/Alegreya.ttf", "font/ttf"),
  )
  .replace(
    "__WINTER_BACKDROP__",
    await uri("assets/calendar/winter.webp", "image/webp"),
  );
const template = basic
  .replace("__WINTER_CSS__", () => css)
  .replace("__WINTER_CONFIG__", () => JSON.stringify(config));

const manifest = {
  id: "./",
  name: "Зимние чары",
  short_name: "Зимние чары",
  description:
    "Волшебная школа, полёты, тайны и приключения для одного и двух игроков.",
  lang: "ru",
  start_url: "./",
  scope: "./",
  display: "standalone",
  orientation: "any",
  theme_color: "#111a38",
  background_color: "#101933",
  icons: [
    { src: "index.192x192.png", sizes: "192x192", type: "image/png" },
    { src: "index.512x512.png", sizes: "512x512", type: "image/png" },
    {
      src: "index.maskable.png",
      sizes: "512x512",
      type: "image/png",
      purpose: "maskable",
    },
  ],
};
await Bun.write(
  join(folder, "index.manifest.json"),
  JSON.stringify(manifest, null, 2),
);
await Bun.write(join(folder, "index.offline.html"), await read("offline.html"));

async function describe(path: string) {
  const data = await file(path).bytes();
  const ext = path.split(".").at(-1)!;
  const types: Record<string, string> = {
    js: "text/javascript; charset=utf-8",
    wasm: "application/wasm",
    html: "text/html; charset=utf-8",
    png: "image/png",
    json: "application/manifest+json",
    pck: "application/octet-stream",
  };
  assert.ok(types[ext]);
  return { path, type: types[ext], bytes: data.length, digest: digest(data) };
}

async function splitPack() {
  const data = await file("index.pck").bytes();
  const header = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const offset = directoryOffset(header);
  const directory = new DataView(
    data.buffer,
    data.byteOffset + offset,
    data.length - offset,
  );
  const cuts = boundaries(header, directory);
  const blocks: Block[] = [];
  const output = join(folder, "blocks");
  await rm(output, { recursive: true, force: true });
  await mkdir(output);
  for (let i = 1; i < cuts.length; i++) {
    const offset = cuts[i - 1];
    const content = data.subarray(offset, cuts[i]);
    const tag = digest(content);
    await Bun.write(join(folder, blockPath(tag)), content);
    blocks.push({ offset, bytes: content.length, digest: tag });
  }
  return blocks;
}

const blocks = await splitPack();
const entries = [];
for (const name of [
  "index.js",
  "index.wasm",
  "index.pck",
  "index.audio.worklet.js",
  "index.audio.position.worklet.js",
  "index.manifest.json",
  "index.apple-touch-icon.png",
  "index.icon.png",
  "index.192x192.png",
  "index.512x512.png",
  "index.maskable.png",
  "index.offline.html",
  "transfer.html",
]) {
  const item = await describe(name);
  if (config.fileSizes[name]) assert.equal(item.bytes, config.fileSizes[name]);
  entries.push(item);
}
const page = template
  .replace(
    "__WINTER_LINKS__",
    [
      '<link rel="icon" href="index.icon.png">',
      '<link rel="apple-touch-icon" href="index.apple-touch-icon.png">',
      '<link rel="manifest" href="index.manifest.json">',
    ].join("\n"),
  )
  .replace("__WINTER_ENGINE__", '<script src="index.js"></script>')
  .replace(
    "__WINTER_BOOT__",
    await bundle("client.ts", { FILE_EDITION: "false" }),
  );
const worker = await read("worker.ts");
const version = new Bun.CryptoHasher("sha256")
  .update(page)
  .update(worker)
  .update(await read("pack.ts"))
  .update(JSON.stringify(blocks))
  .update(JSON.stringify(entries))
  .digest("hex")
  .slice(0, 20);
const html = page.replaceAll("__WINTER_RELEASE__", version);
await Bun.write(join(folder, "index.html"), html);
entries.unshift(await describe("index.html"));
await Bun.write(
  join(folder, "index.service.worker.js"),
  await bundle("worker.ts", {
    VERSION: JSON.stringify(version),
    FILES: JSON.stringify(entries),
    BLOCKS: JSON.stringify(blocks),
  }),
);
// Keep the installed Pages application on its original manifest and worker URLs.
await Bun.write(join(folder, "sw.js"), file("index.service.worker.js"));
await Bun.write(
  join(folder, "manifest.webmanifest"),
  file("index.manifest.json"),
);
console.log(
  "WEB_RELEASE",
  version,
  entries.length,
  "files",
  entries.reduce((bytes, item) => bytes + item.bytes, 0),
  "bytes",
);

function changeOnce(input: string, needle: string, replacement: string) {
  assert.equal(
    input.split(needle).length,
    2,
    "Expected a single match for " + needle,
  );
  return input.replace(needle, () => replacement);
}

async function standalone() {
  await mkdir(edition, { recursive: true });
  // Only adapt file resolution in the local copy of Godot's generated
  // loader. The game code and the two binary resources are identical.
  let loader = await file("index.js").text();
  loader = changeOnce(
    loader,
    "return fetch(file).then(function (response) {",
    "return window.winterBundledFile(file).then(function (response) {",
  );
  // The local file has no service worker origin. The engine's optional
  // PWA callback otherwise queries a registration even when disabled.
  const workerHook = "function _godot_js_pwa_cb(p_update_cb){";
  loader = changeOnce(
    loader,
    workerHook,
    workerHook + 'if(location.protocol==="file:")return;',
  );
  for (const name of ["audio.worklet.js", "audio.position.worklet.js"]) {
    const address = await uri(join(folder, "index." + name), "text/javascript");
    loader = changeOnce(
      loader,
      "return `${loadPath}." + name + "`;",
      "return " + JSON.stringify(address) + ";",
    );
  }
  const inline = await bundle("embedded.ts");
  const boot = await bundle("client.ts", { FILE_EDITION: "true" });
  const icon = await uri(join(folder, "index.192x192.png"), "image/png");
  const framed = template
    .replace("__WINTER_LINKS__", '<link rel="icon" href="' + icon + '">')
    .replaceAll("__WINTER_RELEASE__", version)
    .replace("__WINTER_BOOT__", () => boot);
  const [head, foot] = framed.split("__WINTER_ENGINE__");
  const path = join(edition, "WinterSpells.html");
  // FileSink can retain the tail of an older, longer HTML export.
  // Publish only the complete new edition, even on repeat builds.
  const temporary = path + "." + crypto.randomUUID() + ".tmp";
  try {
    const sink = Bun.file(temporary).writer();
    sink.write(head);
    for (const filename of ["index.wasm", "index.pck"]) {
      const item = entries.find((entry) => entry.path === filename)!;
      const gzip = Bun.gzipSync(await file(filename).bytes(), { level: 6 });
      sink.write(
        '<script type="application/octet-stream" id="' +
          filename +
          '" data-mime="' +
          item.type +
          '" data-size="' +
          item.bytes +
          '">',
      );
      sink.write(Buffer.from(gzip).toString("base64"));
      sink.write("</script>\n");
      await sink.flush();
    }
    sink.write("<script>" + inline + "</script>\n<script>");
    sink.write(loader.replaceAll(/<\/script/gi, "<\\/script"));
    sink.write("</script>\n" + foot);
    await sink.end();
    await rename(temporary, path);
  } finally {
    await rm(temporary, { force: true });
  }
  console.log("STANDALONE", Bun.file(path).size, "bytes");
}

if (!flags.includes("--web-only")) {
  await standalone();
}
