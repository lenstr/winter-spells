import { strict as assert } from "node:assert";
import { mkdir, readFile } from "node:fs/promises";
import { join, resolve } from "node:path";

// A single program for the same journeys in both exports. Each launch uses
// the game's test ledger. A failed journey does not hide later failures.
type Target = "native" | "web";
type Screen = "desktop" | "duo" | "portrait" | "landscape";
type Journey = [id: string, controls: Screen, ...flags: string[]];

const journeys: Journey[] = [
  ["from-emma", "portrait", "--friendship", "--through", "--escape-story"],
  ["upper-school", "desktop", "--summit"],
  ["new-lessons", "portrait", "--magic-lessons"],
  ["flight-school", "landscape", "--airschool"],
  ["team-training", "duo", "--airschool"],
  ["spellbook", "portrait", "--spells", "--touch"],
  ["two-spellbooks", "duo", "--spells"],
  ["animal-forms", "desktop", "--forms"],
  ["two-animals", "duo", "--forms", "--part=pair"],
  ["lunch", "portrait", "--lunch"],
  ["two-cells", "duo", "--lunch"],
  ["reef-arrows", "landscape", "--arrows"],
  ["friends", "duo", "--friendship"],
  ["calendar", "landscape", "--calendar"],
  ["school-day", "portrait", "--school-day"],
  ["classmates", "duo", "--school-day"],
  ["staircase", "desktop", "--galleries"],
  ["two-staircases", "duo", "--galleries"],
  ["secrets", "landscape", "--riddles"],
  ["two-secrets", "duo", "--riddles"],
  ["valley", "desktop", "--valley", "--glass"],
  ["two-gardens", "duo", "--valley"],
  ["playroom", "landscape", "--nursery"],
  ["shared-toys", "duo", "--nursery"],
  ["tribune", "portrait", "--cup", "--stands"],
  ["friends-at-cup", "duo", "--cup", "--stands"],
  ["village", "portrait", "--village"],
  ["neighbours", "duo", "--village"],
  ["palace", "desktop", "--palace"],
  ["chambers", "portrait", "--palace", "--chambers"],
  ["patrol", "landscape", "--watch"],
  ["shark", "portrait", "--beasts"],
  ["royal-box", "landscape", "--arrest", "--from-terrace"],
  ["two-divers", "duo", "--arrest"],
  ["river", "landscape", "--river"],
  ["river-upright", "portrait", "--river"],
  ["river-and-castle", "duo", "--river"],
  ["profile", "portrait", "--quest-reload"],
  ["two-profiles", "duo", "--quest-reload"],
  ["medals", "desktop", "--finale"],
  ["medals-together", "duo", "--finale"],
];
const sizes: Record<Screen, string> = {
  desktop: "1366x768",
  duo: "1366x768",
  portrait: "390x844",
  landscape: "844x390",
};
const args = process.argv.slice(2);
const resume = args.includes("--resume");
const [platform = "both", ...wanted] = args.filter((arg) => arg !== "--resume");
assert.ok(
  platform === "native" || platform === "web" || platform === "both",
  "Expected native, web or both",
);
const targets: Target[] = platform === "both" ? ["native", "web"] : [platform];
for (const name of wanted) {
  assert.ok(
    journeys.some(([id]) => id === name),
    "Unknown journey " + name,
  );
}
const root = resolve(process.env.WINTER_RESULTS ?? "build/adventures");
const web = resolve(process.env.WEB_ROOT ?? "dist/web");
const app = resolve("dist/macos/WinterSpells.app/Contents");
const program = join(app, "MacOS/Зимние чары");
const failures: string[] = [];

async function fingerprint(target: Target) {
  // Include code as well as assets. Re-exporting the same filename must
  // invalidate earlier checkpoints, even with an unchanged release number.
  const hash = new Bun.CryptoHasher("sha256");
  const files =
    target === "web"
      ? ["index.html", "index.js", "index.pck", "index.wasm"].map((file) =>
          join(web, file),
        )
      : [program, join(app, "Resources/Зимние чары.pck")];
  for (const file of [
    ...files,
    import.meta.path,
    "tools/qa/" + target + ".ts",
    "tools/qa/resolution.ts",
  ]) {
    hash.update(await readFile(file));
  }
  return hash.digest("hex");
}

async function run(
  target: Target,
  stamp: string,
  [id, screen, ...flags]: Journey,
) {
  const name = target + "/" + id;
  const dir = join(root, name);
  await mkdir(dir, { recursive: true });
  const checkpoint = join(dir, "result.json");
  const old = await Bun.file(checkpoint)
    .json()
    .catch(() => null);
  if (resume && old?.passed && old.stamp === stamp) {
    console.log("RESUME", name);
    return;
  }
  if (screen === "duo") flags.push("--duo");
  if (screen === "portrait" || screen === "landscape") {
    flags.push("--handheld", "--" + screen);
    if (target === "native") flags.push("--android-art");
  }
  const command = [
    process.execPath,
    "tools/qa/" + target + ".ts",
    "--verify",
    ...flags,
  ];
  const options = { stamp, command, size: sizes[screen] };
  await Bun.write(
    checkpoint,
    JSON.stringify({ ...options, passed: false }, null, 2),
  );
  console.log("START", name, options.size);
  const started = performance.now();
  const child = Bun.spawn(command, {
    env: {
      ...process.env,
      APP: program,
      WEB_ROOT: web,
      WINTER_RESULTS: dir,
      WINTER_RESOLUTION: sizes[screen],
    },
    stdout: "pipe",
    stderr: "pipe",
  });
  const [code, out, err] = await Promise.all([
    child.exited,
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
  ]);
  const log = out + "\n" + err;
  await Bun.write(join(dir, "run.log"), log);
  const checks = out.match(/^PASS /gm)?.length ?? 0;
  const seconds = Math.round(performance.now() - started) / 1000;
  const passed =
    code === 0 && checks > 0 && out.includes('WINTER_RESULT {"failures":0}');
  await Bun.write(
    checkpoint,
    JSON.stringify({ ...options, passed, code, checks, seconds }, null, 2),
  );
  console.log(passed ? "PASS" : "FAIL", name, checks, seconds, "s");
  if (!passed) {
    failures.push(name);
    const problem = log
      .split("\n")
      .find((line) => /ERROR|FAIL|AssertionError/.test(line));
    console.error(problem ?? log.slice(-300));
  }
}

for (const target of targets) {
  const stamp = await fingerprint(target);
  for (const journey of journeys) {
    if (!wanted.length || wanted.includes(journey[0])) {
      await run(target, stamp, journey);
    }
  }
}
assert.deepEqual(failures, []);
