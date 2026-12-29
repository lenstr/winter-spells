import { strict as assert } from "node:assert";

type Sample = {
  location: string;
  players: number;
  frames: number;
  view: string;
  size: string;
  mean_ms: number;
  worst_ms: number;
  over_20: number;
  gpu_bytes: number;
  triangles: number;
  draws: number;
};

async function read(path: string): Promise<Sample[]> {
  const log = await Bun.file(path).text();
  assert.match(log, /^WINTER_RESULT \{"failures":0\}/m, path);
  return [...log.matchAll(/^MEASURE (.+)$/gm)].map((match) =>
    JSON.parse(match[1]),
  );
}

function stats(samples: Sample[]) {
  const frames = samples.reduce((sum, item) => sum + item.frames, 0);
  const elapsed = samples.reduce(
    (sum, item) => sum + item.mean_ms * item.frames,
    0,
  );
  return {
    frames,
    fps: Number(((1000 * frames) / elapsed).toFixed(2)),
    mean_ms: Number((elapsed / frames).toFixed(2)),
    worst_ms: Math.max(...samples.map((item) => item.worst_ms)),
    over_20: samples.reduce((sum, item) => sum + item.over_20, 0),
    gpu_mib: Math.round(
      Math.max(...samples.map((item) => item.gpu_bytes)) / 1048576,
    ),
  };
}

const [apkFile, webFile] = process.argv.slice(2);
assert(apkFile && webFile, "Pass APK and Chrome log paths");
const apk = await read(apkFile);
const web = await read(webFile);
assert.equal(apk.length, web.length, "Run the same number of stops");
const turning = apk[0]?.location === "yard";
const length = turning ? 4 : 8;
assert(apk.length > 0 && apk.length % length === 0, "Incomplete route");
for (const [index, a] of apk.entries()) {
  const b = web[index];
  for (const key of [
    "location",
    "players",
    "frames",
    "size",
    "view",
  ] as const) {
    assert.equal(a[key], b[key], a.location + " " + key);
  }
  if (turning) {
    assert.equal(a.triangles, b.triangles, a.location + " triangles");
    assert.equal(a.draws, b.draws, a.location + " draws");
  }
}

for (let start = 0; start < apk.length; start += length) {
  const end = start + length;
  const rows = apk.slice(start, end).map((sample, index) => ({
    location: sample.location,
    apk_fps: stats([sample]).fps,
    web_fps: stats([web[start + index]]).fps,
  }));
  console.table(rows);
  console.table({
    APK: stats(apk.slice(start, end)),
    Chrome: stats(web.slice(start, end)),
  });
}
