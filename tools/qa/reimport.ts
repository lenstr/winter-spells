// Re-run the artwork importer in a disposable copy. The optional editor
// fixture contains actual edits saved by EditorInterface on the same Mac.
import { cp, mkdir, mkdtemp, readFile, rm } from "node:fs/promises";
import { join, resolve, dirname } from "node:path";
import { strict as assert } from "node:assert";

const root = process.cwd();
const build = resolve("build");
const editor = join(build, "editor");
const source = resolve(process.env.WINTER_SOURCE ?? "../winter-spells");
const flags = process.argv.slice(2);
const complete = flags.includes("--all");
const groups = flags.filter((item) => !item.startsWith("--"));
assert(!complete || !groups.length, "Use --all or specific groups");
let authored = resolve("game");

if (flags.includes("--editor-copy")) {
  const fixture = (await readFile(join(editor, "current"), "utf8")).trim();
  assert.equal(dirname(fixture), editor);
  assert(
    await Bun.file(join(fixture, "fixture-only")).exists(),
    "Run tools/editor-test first",
  );
  authored = join(fixture, "game");
}

async function snapshot(cwd: string, pattern: string) {
  const hashes = new Map<string, string>();
  for await (const path of new Bun.Glob(pattern).scan({ cwd })) {
    const bytes = await Bun.file(join(cwd, path)).bytes();
    hashes.set(path, Bun.hash(bytes).toString(36));
  }
  return hashes;
}

async function run(folder: string, command: string, args: string[]) {
  const child = Bun.spawn(
    [process.execPath, join(root, "tools/art", command), ...args],
    {
      cwd: folder,
      env: { ...process.env, WINTER_SOURCE: source },
      stdout: "inherit",
      stderr: "inherit",
    },
  );
  assert.equal(await child.exited, 0, command);
}

await mkdir(build, { recursive: true });
await Bun.write(join(build, ".gdignore"), "");
const folder = await mkdtemp(join(build, "reimport-"));
try {
  await cp("assets", join(folder, "assets"), { recursive: true });
  await cp(authored, join(folder, "game"), { recursive: true });
  const scenes = await snapshot(folder, "game/**/*");
  const art = await snapshot(folder, "assets/art/*.wsp");
  const pictures = await snapshot(folder, "assets/**/*.webp");
  assert(scenes.size > 100 && art.size > 20, "Missing authored content");
  await run(
    folder,
    "bake.ts",
    groups.length || complete
      ? groups
      : [
          "pieces",
          "pathsToSchool",
          "landscape",
          "estate",
          "forest",
          "boutiques",
        ],
  );
  const after = await snapshot(folder, "game/**/*");
  assert.deepEqual(after, scenes, "Reimport changed the authored scene tree");
  console.log("REIMPORT", scenes.size, "authored files unchanged");
  await run(folder, "check.ts", []);
  const images = await snapshot(folder, "assets/**/*.webp");
  assert.deepEqual(images, pictures, "Reimport changed pictures or lettering");
  console.log("REIMPORT", images.size, "identical pictures");
  const generated = await snapshot(folder, "assets/art/*.wsp");
  const changed = [...generated.keys()].filter(
    (name) => art.get(name) !== generated.get(name),
  );
  console.log("REIMPORT", art.size, "archives. Content differs in", changed);
  assert.deepEqual(
    generated,
    art,
    "Generated archives differ from this checkout",
  );
} finally {
  await rm(folder, { recursive: true, force: true });
}
