import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

// A throwaway browser profile lets us test six independent launches of
// the same local game. No storage keys or save files are written by the test.
const profile = await mkdtemp(join(tmpdir(), "winter-spells-campaign-"));
const chapters = [
  "valley",
  "playthrough",
  "flight",
  "brewing",
  "collect",
  "finale",
];
try {
  for (const name of chapters) {
    console.log("Проверяется", name);
    const child = Bun.spawn(
      [process.execPath, "run", "tests/" + name + ".ts"],
      {
        env: { ...process.env, WINTER_TEST_PROFILE: profile },
        stdout: "inherit",
        stderr: "inherit",
      },
    );
    const code = await child.exited;
    if (code !== 0) {
      throw new Error("Проверка прервана на этапе " + name);
    }
  }
  console.log(
    "Пройдено с чистого профиля до финала без подстановки сохранения",
  );
} finally {
  await rm(profile, { recursive: true, force: true });
}
