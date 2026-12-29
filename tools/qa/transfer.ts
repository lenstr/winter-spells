import { strict as assert } from "node:assert";
import { join, resolve } from "node:path";
import { mkdtemp, copyFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { exercisePage, type GamePage } from "./game_page";

async function originalCopy(game: GamePage) {
  const page = await game.page.context().newPage();
  const helper = pathToFileURL(resolve("dist/web/transfer.html")).href;
  await page.goto(helper);
  const mark = await page.locator("#take").getAttribute("href");
  assert.ok(mark?.startsWith("javascript:"));
  // Captured from a disposable profile of the last Three.js release.
  const records = await Bun.file(
    join(import.meta.dir, "legacy-save.json"),
  ).json();
  const before = await page.evaluate((values: Record<string, unknown>) => {
    return Object.entries(values).map(([key, value]) => {
      const record = JSON.stringify(value);
      localStorage.setItem(key, record);
      return record;
    });
  }, records);
  const result = page.waitForEvent("download", { timeout: 9000 });
  await page.evaluate((code) => {
    const anchor = document.createElement("a");
    anchor.href = code!;
    document.body.appendChild(anchor);
    anchor.click();
  }, mark);
  const download = await result;
  const filename = join(game.folder, "legacy.json");
  await download.saveAs(filename);
  const data = await Bun.file(filename).json();
  const after = await page.evaluate(() =>
    [
      "winter-spells.v1",
      "winter-spells.second.v1",
      "winter-spells.daylight.v1",
    ].map((key) => localStorage.getItem(key)),
  );
  assert.deepEqual(after, before);
  assert.deepEqual(Object.values(data), before);
  await page.close();
  await game.page.bringToFront();
  console.log("READ_ONLY_LEGACY", JSON.parse(data["winter-spells.v1"]).hero);
  return filename;
}

async function submit(game: GamePage, file: string) {
  const waiting = game.page.waitForEvent("filechooser", { timeout: 7000 });
  if (file.endsWith("legacy.json")) {
    await game.click("read");
  } else {
    await game.touch("read");
  }
  const chooser = await waiting;
  await chooser.setFiles(file);
}

async function settings(game: GamePage) {
  await game.page.keyboard.press("Escape");
  await game.at("pause");
  await game.touch("saves");
  await game.at("saves");
}

async function run(game: GamePage) {
  await game.at("creator");
  await game.save("first-boot");
  const legacy = await originalCopy(game);
  await game.touch("saves");
  await game.at("saves");
  await game.save("from-wardrobe");
  const raw = await Bun.file(legacy).json();
  await game.page.evaluate((records: Record<string, string>) => {
    for (const [key, value] of Object.entries(records)) {
      localStorage.setItem(key, value);
    }
  }, raw);
  await game.touch("help");
  await game.at("transfer-help");
  await game.touch("local");
  await game.at("choose-save");
  await game.touch("home");
  await game.at("saves");
  const same = await game.page.evaluate(
    (keys: string[]) => keys.map((key) => localStorage.getItem(key)),
    Object.keys(raw),
  );
  assert.deepEqual(same, Object.values(raw));
  console.log("READ_ONLY_SITE");
  const broken = join(game.folder, "broken.json");
  await Bun.write(broken, '{"players":[]}');
  await submit(game, broken);
  await game.until(
    ([view]) => view.page === "saves" && view.message.includes("Не удалось"),
    "malformed copy",
  );
  assert.equal(game.views.length, 1);
  await submit(game, legacy);
  await game.at("choose-save");
  await game.save("choose");
  await game.click("both");
  await game.at("confirm-save");
  assert.equal(game.view().focus, "choose");
  await game.save("confirm");
  await game.page.keyboard.press("Enter");
  await game.at("choose-save");
  assert.equal(game.views.length, 1);
  assert.ok(game.view().clock === 0);
  await game.touch("both");
  await game.at("confirm-save");
  await game.click("apply");
  await game.until(
    (v) => v.length === 2 && v[0].page === "assembly" && v[1].page === "play",
    "import both",
  );
  assert.equal(game.view().hero, "Лев");
  assert.equal(game.view(1).hero, "Ласточка");
  assert.equal(game.view(1).day, 24);
  assert.equal(game.view(1).house, "tide");
  assert.ok(game.view().clock >= 317.512 && game.view().clock < 323);
  // A pupil who skipped the ceremony alone still has to choose a
  // faculty when entering split-screen on the first day.
  await game.touch("skip");
  await game.until(
    ([v]) => v.step === "choice",
    "first partner chooses a house",
  );
  await game.click("house/0");
  await game.until(([v]) => v.house === "wing", "house saved");
  await game.touch("skip");
  await game.at("play");
  await game.save("imported");
  await settings(game);
  const file = game.page.waitForEvent("download", { timeout: 8000 });
  await game.touch("backup");
  const saved = await file;
  const path = join(game.folder, "transfer.json");
  await saved.saveAs(path);
  const data = await Bun.file(path).json();
  assert.equal(data.format, "winter-spells-godot-1");
  assert.equal(data.players[1].profile.name, "Ласточка");
  assert.equal(data.players[1].rescue, "pearl");
  assert.equal(data.players[1].reunited, true);
  assert.equal(data.players[1].broom, true);
  await game.until(
    ([view]) => view.message.includes("загрузки браузера"),
    "browser reported export",
  );
  await game.next();
  await submit(game, path);
  await game.at("choose-save");
  await game.touch("pick/1");
  await game.at("confirm-save");
  await game.page.keyboard.down("ArrowUp");
  await game.until((v) => v[1].point[1] < 10, "second walks while confirming");
  await game.page.keyboard.up("ArrowUp");
  await game.page.waitForTimeout(330);
  const place = game.view(1).point;
  await game.touch("apply");
  await game.until(
    (v) => v[0].hero === "Ласточка" && v[0].page === "play",
    "replace one slot",
  );
  const moved = game.view(1).point;
  assert.ok(Math.hypot(moved[0] - place[0], moved[1] - place[1]) < 0.24);
  await settings(game);
  await game.touch("undo");
  await game.at("choose-save");
  await game.touch("pick/0");
  await game.at("confirm-save");
  await game.touch("apply");
  await game.until(
    (v) => v[0].hero === "Лев" && v[0].page === "play",
    "undo even after autosaves",
  );
  await game.page.waitForTimeout(900);
  await game.page.reload();
  await game.next();
  await game.until(
    (v) => v.length === 2 && v[0].hero === "Лев" && v[1].hero === "Ласточка",
    "reload transferred profiles",
  );
  await game.save("reloaded");
  if (process.platform === "darwin" && !process.argv.includes("--web-only")) {
    const folder = await mkdtemp(join(game.folder, "roundtrip-"));
    await copyFile(path, join(folder, "transfer.json"));
    const child = Bun.spawn(
      [
        process.execPath,
        "run",
        "tools/qa/native.ts",
        "--verify",
        "--saves",
        "--from-web",
      ],
      {
        env: { ...process.env, WINTER_RESULTS: resolve(folder) },
        stdout: "inherit",
        stderr: "inherit",
      },
    );
    assert.equal(await child.exited, 0);
    await game.page.bringToFront();
    await settings(game);
    await submit(game, join(folder, "return.json"));
    await game.at("choose-save");
    await game.touch("both");
    await game.at("confirm-save");
    await game.touch("apply");
    await game.until(
      (v) =>
        v[0].hero === "Мира" &&
        v[1].hero === "Ласточка" &&
        v[0].page === "play",
      "return from Mac",
    );
    await game.save("returned");
    console.log("ROUND_TRIP Web macOS Web");
  }
}
await exercisePage("transfer", run, {
  args: ["--test-folder", crypto.randomUUID().replaceAll("-", "")],
});
