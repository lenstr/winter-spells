import { createHash } from "node:crypto";
import { rm } from "node:fs/promises";
import { join } from "node:path";

async function bundle(entry: string, define: Record<string, string> = {}) {
  const result = await Bun.build({
    entrypoints: [`src/pwa/${entry}.ts`],
    target: "browser",
    format: "iife",
    define,
  });
  if (!result.success) {
    throw new AggregateError(result.logs, `Ошибка сборки ${entry}`);
  }
  return result.outputs[0].text();
}

// Keep the portable game unchanged. Only the Pages edition can use a worker.
export async function buildPages(commit = process.env.GITHUB_SHA ?? "local") {
  const game = await Bun.file("dist/WinterSpells.html").text();
  const client = await bundle("client");
  const styles = await Bun.file("src/pwa/update.css").text();
  const files = new Map<string, Uint8Array>();
  const manifest = "manifest.webmanifest";
  const apple = "icons/apple-touch-icon.png";
  const icons: { src: string }[] = (await Bun.file(`pwa/${manifest}`).json())
    .icons;
  const stamp = createHash("sha256")
    .update(commit)
    .update(game)
    .update(styles)
    .update(client)
    .update(await Bun.file("src/pwa/worker.ts").bytes());
  for (const path of [manifest, apple, ...icons.map((icon) => icon.src)]) {
    const data = await Bun.file(`pwa/${path}`).bytes();
    files.set(path, data);
    stamp.update(data);
  }
  const version = stamp.digest("hex").slice(0, 20);
  const links = `
    <meta name="winter-release" content="${version}">
    <meta name="theme-color" content="#0a1224">
    <meta name="mobile-web-app-capable" content="yes">
    <meta name="apple-mobile-web-app-capable" content="yes">
    <meta name="apple-mobile-web-app-title" content="Зимние чары">
    <link rel="manifest" href="./${manifest}">
    <link rel="apple-touch-icon" href="./${apple}">
    <link rel="icon" type="image/png" sizes="192x192" href="./icons/icon-192.png">
    <style>${styles}</style>`;
  if (!game.includes("</head>") || !game.includes("</body>")) {
    throw new Error("Не найден шаблон страницы игры");
  }
  const page = game
    .replace("</head>", () => links + "\n  </head>")
    .replace("</body>", () => `<script>${client}</script>\n  </body>`);
  files.set("index.html", Buffer.from(page));
  const precache = Array.from(files, ([path, data]) => ({
    path,
    integrity: "sha256-" + createHash("sha256").update(data).digest("base64"),
  }));
  const worker = await bundle("worker", {
    RELEASE: JSON.stringify(version),
    PRECACHE: JSON.stringify(precache),
  });
  files.set("sw.js", Buffer.from(worker));
  return files;
}

if (import.meta.main) {
  const output = "dist/pages";
  const files = await buildPages();
  await rm(output, { recursive: true, force: true });
  for (const [path, data] of files) {
    await Bun.write(join(output, path), data);
  }
  console.log(`GitHub Pages · ${output} · ${files.size} файлов`);
}
