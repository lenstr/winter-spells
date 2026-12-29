// The original game bundles its canvas, assets and worker in memory.
// Its entry point resolves assets against cwd. Restore ours before all I/O.
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";

export async function sourceFixture(
  entry: string,
  instrument?: (source: string) => string,
): Promise<string> {
  const root = process.cwd();
  const source = resolve(process.env.WINTER_SOURCE ?? "../winter-spells");
  const { bundleGame } = await import(join(source, "scripts/bundle.ts"));
  let temporary: string | undefined;
  try {
    let path = entry;
    if (instrument) {
      // Keep the installed game, repository and its tests read-only.
      // Resolve imports from the original directory before copying the
      // test entry point to this project's ignored build directory.
      const original = join(source, entry);
      const text = instrument(await Bun.file(original).text());
      const relocated = text.replace(
        /(\bfrom\s+)(["'])([^"']+)\2/g,
        (_: string, prefix: string, _quote: string, specifier: string) =>
          prefix +
          JSON.stringify(Bun.resolveSync(specifier, dirname(original))),
      );
      const work = join(root, "build");
      await mkdir(work, { recursive: true });
      await Bun.write(join(work, ".gdignore"), "");
      temporary = await mkdtemp(join(work, "source-"));
      path = join(temporary, "fixture.ts");
      await Bun.write(path, relocated);
    }
    process.chdir(source);
    return await bundleGame(path);
  } finally {
    process.chdir(root);
    if (temporary) {
      await rm(temporary, { recursive: true, force: true });
    }
  }
}
