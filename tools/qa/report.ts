import { join } from "node:path";
import { strict as assert } from "node:assert";

const root = process.argv[2] ?? "build/profile";
const targets = ["native", "web"];
const rows: string[] = [];
const fmt = new Intl.NumberFormat("ru-RU", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

for (const target of targets) {
  for (const players of [1, 2]) {
    const file = join(root, target + "-" + players, "profile.log");
    const content = await Bun.file(file).text();
    assert.match(content, /WINTER_RESULT \{"failures":0\}/);
    assert.doesNotMatch(content, /ERROR:|FAIL |WARNING:/);
    const load = Number(content.match(/^LOAD_MS (\d+)/m)?.[1]);
    const inside = Number(content.match(/^READY (\d+)/m)?.[1]);
    const memory = [
      ...content.matchAll(/^(?:LARGEST_RENDERER_)?RSS_KIB (\d+)/gm),
    ].map((item) => Math.round(Number(item[1]) / 1024));
    const measures = [...content.matchAll(/^MEASURE (.+)$/gm)].map((item) =>
      JSON.parse(item[1]),
    );
    assert.equal(measures.length, memory.length);
    assert.ok(
      measures.length && Number.isFinite(load) && Number.isFinite(inside),
    );
    for (const [i, m] of measures.entries()) {
      assert.equal(m.players, players);
      rows.push(
        "| " +
          [
            target === "native" ? "macOS" : "Web",
            m.location,
            m.players,
            fmt.format(m.fps),
            fmt.format(m.mean_ms),
            fmt.format(m.p95_ms),
            fmt.format(m.p99_ms),
            fmt.format(m.worst_ms),
            m.over_20 + " / " + m.frames,
            memory[i],
            Math.round(m.gpu_bytes / 1048576),
            i > 0 ? "—" : inside + " / " + load,
          ].join(" | ") +
          " |",
      );
    }
  }
}

console.log(
  "| Сборка | Сцена | Игроков | FPS | Кадр, мс | p95 | p99 | Худший | Дольше 20 мс | RSS, МиБ | GPU, МиБ | Запуск, мс |",
);
console.log("|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|");
console.log(rows.join("\n"));
