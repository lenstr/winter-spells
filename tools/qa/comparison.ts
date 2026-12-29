// Pair matching scenarios only. The original, Web and macOS report in
// different units and are run in separate processes to avoid interference.
import { strict as assert } from "node:assert";
import { join } from "node:path";

const [original, profile] = process.argv.slice(2);
assert.ok(
  original && profile,
  "Specify original results and Godot profile directory",
);

type Metrics = {
  frames: number;
  fps: number;
  mean_ms: number;
  p95_ms: number;
  p99_ms: number;
  worst_ms: number;
  over_20: number;
};

const ru = new Intl.NumberFormat("ru-RU", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
function row(label: string, reading: Metrics, rss: number) {
  const values = [
    reading.fps,
    reading.mean_ms,
    reading.p95_ms,
    reading.p99_ms,
    reading.worst_ms,
  ];
  const stats = values.map((value) => ru.format(value));
  console.log(
    [
      "",
      label,
      ...stats,
      reading.over_20 + " / " + reading.frames,
      Math.round(rss / 1024),
      "",
    ]
      .join(" | ")
      .trim(),
  );
}

async function parse(edition: string, players: number) {
  const file = join(profile, edition + "-" + players, "profile.log");
  const content = await Bun.file(file).text();
  assert.match(content, /WINTER_RESULT \{"failures":0\}/);
  assert.doesNotMatch(content, /ERROR:|FAIL |WARNING:/);
  const runs = Array.from(content.matchAll(/^MEASURE (.+)$/gm), (match) =>
    JSON.parse(match[1]),
  );
  const memory = Array.from(
    content.matchAll(/^(?:LARGEST_RENDERER_)?RSS_KIB (\d+)/gm),
    (match) => Number(match[1]),
  );
  assert.ok(runs.length > 0);
  assert.equal(memory.length, runs.length);
  return runs.map((metrics, index) => ({ metrics, rss: memory[index] }));
}

for (const players of [1, 2]) {
  const native = await parse("native", players);
  const web = await parse("web", players);
  assert.equal(native.length, web.length);
  console.log(players === 1 ? "### Один игрок\n" : "### Два игрока\n");
  console.log(
    "| Место и сборка | FPS | Кадр, мс | p95 | p99 | Худший | Дольше 20 мс | RSS, МиБ |",
  );
  console.log("|---|---:|---:|---:|---:|---:|---:|---:|");
  for (let i = 0; i < native.length; i++) {
    const name = native[i].metrics.location.replaceAll("_", "+");
    const source = await Bun.file(
      join(original, "ref-" + players, name + ".json"),
    ).json();
    assert.equal(source.summary.people, players);
    assert.equal(native[i].metrics.location, web[i].metrics.location);
    assert.equal(native[i].metrics.size, "(1366.0, 768.0)");
    assert.equal(web[i].metrics.size, native[i].metrics.size);
    if (!name.startsWith("flight")) {
      assert.equal(source.summary.frames, native[i].metrics.frames);
      assert.equal(web[i].metrics.frames, native[i].metrics.frames);
    }
    row(name + " · оригинал", source.summary, source.summary.rendererKiB);
    row(name + " · Web", web[i].metrics, web[i].rss);
    row(name + " · macOS", native[i].metrics, native[i].rss);
  }
  console.log();
}
