// Measure the gameplay pose before borrowing the reference lens. Then
// render the same view in all editions with independent, disposable saves.
import { strict as assert } from "node:assert";
import { mkdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { launch } from "./browser";
import type { Page } from "playwright-core";

type Lens = {
  position: number[];
  direction: number[];
  hero: number[];
  field: number;
  dimensions: number[];
};
type Reading = {
  mean: number;
  contrast: number;
  white: number;
  dark: number;
  warmth: number;
  distance: number;
};
type Series = {
  label: string;
  lens: Record<string, Lens>;
  directory: string;
};

const { values, positionals } = parseArgs({
  args: process.argv.slice(2),
  options: {
    season: { type: "string", default: "winter" },
    reuse: { type: "boolean" },
    free: { type: "boolean" },
    target: { type: "string", default: "both" },
    output: { type: "string", default: "build/visual" },
  },
  allowPositionals: true,
});
const entries = positionals.length
  ? positionals
  : [
      "yard",
      "postcard",
      "east",
      "west",
      "threshold",
      "bridge",
      "millInside",
      "millDoor",
      "alcove",
      "exit",
      "forest",
      "shore",
      "glide",
      "skate",
      "swim",
      "dawn",
    ];
const term = values.season;
assert(["winter", "autumn", "spring", "summer"].includes(term));
assert(["both", "native", "web"].includes(values.target));
assert(entries.every((id) => /^[a-zA-Z0-9]+$/.test(id)));
const output = resolve(
  values.output,
  term,
  values.free ? "gameplay" : "matched",
);
const edition = values.target === "both" ? ["native", "web"] : [values.target];
await mkdir(output, { recursive: true });

async function run(
  command: string,
  flags: string[],
  environment: Record<string, string>,
) {
  const child = Bun.spawn(
    [process.execPath, join("tools/qa", command + ".ts"), ...flags],
    {
      env: { ...process.env, ...environment },
      stdout: "pipe",
      stderr: "pipe",
    },
  );
  const [out, err, code] = await Promise.all([
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
    child.exited,
  ]);
  await Bun.write(join(output, command + ".log"), out + err);
  assert.equal(code, 0, (out + err).slice(-1800));
  return out;
}

async function source() {
  const directory = resolve("build/reference", term);
  if (!values.reuse) {
    await run("views", entries, { SEASON: term });
  }
  const lens: Record<string, Lens> = {};
  for (const id of entries) {
    const fixture = await Bun.file(join(directory, id + ".json")).json();
    assert.equal(fixture.lens.position.length, 3, id);
    lens[id] = fixture.lens;
  }
  return { label: "Оригинал · 24749b8", directory, lens };
}

async function capture(platform: string, reference: Series) {
  const flags = [
    "--verify",
    "--scenery",
    "--season=" + term,
    "--views=" + entries.join(","),
  ];
  const directory = join(output, platform);
  if (!values.free) {
    const poses = Buffer.from(JSON.stringify(reference.lens)).toString(
      "base64",
    );
    flags.push("--cameras=" + poses);
  }
  const lines = await run(platform, flags, { WINTER_RESULTS: directory });
  const lens: Record<string, Lens> = {};
  for (const line of lines.split("\n")) {
    if (!line.startsWith("LENS ")) {
      continue;
    }
    const [, id, pose] = line.split(" ");
    lens[id] = JSON.parse(pose);
  }
  for (const id of entries) {
    assert(lens[id], "No gameplay pose for " + id);
    assert.deepEqual(lens[id].dimensions, reference.lens[id].dimensions, id);
    if (!values.free) {
      assert(lines.includes("PASS source pose " + id), id);
    }
  }
  return {
    label: platform === "native" ? "Godot · macOS" : "Godot · WebGL 2",
    lens,
    directory,
  };
}

function length(a: number[], b: number[]) {
  return Math.hypot(...a.map((value, i) => value - b[i]));
}
function deviation(a: Lens, b: Lens) {
  return {
    cameraMetres: length(a.position, b.position),
    angleDegrees:
      (Math.asin(Math.min(1, length(a.direction, b.direction) * 0.5)) * 360) /
      Math.PI,
    heroMetres: length(a.hero, b.hero),
    fovDegrees: Math.abs(a.field - b.field),
  };
}

async function picture(series: Series, id: string, original: boolean) {
  const ext = original ? "jpg" : "png";
  const file = Bun.file(join(series.directory, id + "." + ext));
  const content = Buffer.from(await file.bytes());
  return "data:" + file.type + ";base64," + content.toString("base64");
}

async function contact(
  page: Page,
  group: string[],
  series: Series[],
  index: number,
) {
  const rows = [];
  for (const id of group) {
    const images = await Promise.all(
      series.map((s, i) => picture(s, id, i === 0)),
    );
    rows.push({ id, images });
  }
  const titles = series.map((s) => s.label);
  const pictures = await page.evaluate(
    async ({ rows, titles }) => {
      const canvas = document.createElement("canvas");
      const width = 540;
      const height = 304;
      const gap = 6;
      const header = 36;
      const label = 28;
      canvas.width = (width + gap) * titles.length + gap;
      canvas.height = header + (height + label + gap) * rows.length;
      const paint = canvas.getContext("2d", { willReadFrequently: true })!;
      paint.fillStyle = "#171425";
      paint.fillRect(0, 0, canvas.width, canvas.height);
      paint.fillStyle = "#ffdda2";
      paint.font = "bold 18px system-ui, sans-serif";
      for (const [column, title] of titles.entries()) {
        paint.fillText(title, 12 + (width + gap) * column, 26);
      }
      const results: Record<string, Reading[]> = {};
      function measure(
        frame: Uint8ClampedArray,
        original: Uint8ClampedArray,
      ): Reading {
        let sum = 0,
          square = 0,
          white = 0,
          dark = 0,
          warm = 0,
          distance = 0;
        const count = frame.length / 4;
        for (let i = 0; i < frame.length; i += 4) {
          const r = frame[i],
            g = frame[i + 1],
            b = frame[i + 2];
          const shade = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
          sum += shade;
          square += shade * shade;
          warm += r - b;
          if (Math.min(r, g, b) > 249) {
            white++;
          }
          if (Math.max(r, g, b) < 7) {
            dark++;
          }
          for (let c = 0; c < 3; c++) {
            distance += Math.abs(frame[i + c] - original[i + c]);
          }
        }
        const mean = sum / count;
        return {
          mean,
          contrast: Math.sqrt(Math.max(0, square / count - mean ** 2)),
          white: white / count,
          dark: dark / count,
          warmth: warm / (255 * count),
          distance: distance / (3 * 255 * count),
        };
      }
      paint.font = "15px system-ui, sans-serif";
      for (const [i, row] of rows.entries()) {
        const y = header + i * (height + label + gap);
        const readings: Reading[] = [];
        let reference: Uint8ClampedArray | undefined;
        for (const [j, url] of row.images.entries()) {
          const img = new Image();
          img.src = url;
          await img.decode();
          const x = gap + (width + gap) * j;
          paint.drawImage(img, x, y, width, height);
          const frame = paint.getImageData(x, y, width, height).data;
          reference ??= frame;
          const reading = measure(frame, reference);
          readings.push(reading);
          paint.fillStyle = "#e4dcfa";
          paint.fillText(
            row.id +
              "   ·   средняя яркость " +
              reading.mean.toFixed(3) +
              "   ·   контраст " +
              reading.contrast.toFixed(3),
            x + 6,
            y + height + 20,
          );
        }
        results[row.id] = readings;
      }
      return {
        results,
        sheet: canvas.toDataURL("image/jpeg", 0.954).split(",")[1],
      };
    },
    { rows, titles },
  );
  const filename = "comparison-" + String(index).padStart(2, "0") + ".jpg";
  await Bun.write(
    join(output, filename),
    Buffer.from(pictures.sheet, "base64"),
  );
  return pictures.results;
}

const reference = await source();
const series: Series[] = [reference];
for (const platform of edition) {
  series.push(await capture(platform, reference));
}
const browser = await launch();
try {
  const page = await browser.newPage({ offline: true });
  const measurements = [];
  for (let offset = 0; offset < entries.length; offset += 4) {
    const group = entries.slice(offset, offset + 4);
    const results = await contact(page, group, series, offset / 4 + 1);
    for (const id of group) {
      const readings = results[id];
      for (const [i, row] of series.entries()) {
        const shift = deviation(row.lens[id], reference.lens[id]);
        const metrics = readings[i];
        assert(
          metrics.contrast > 0.02 &&
            metrics.dark < 0.92 &&
            metrics.white < 0.72,
          "Blank or obscured " + id + " in " + row.label,
        );
        const result = {
          id,
          edition: row.label,
          gameplay: shift,
          frame: metrics,
        };
        measurements.push(result);
        console.log(
          "VIEW",
          id,
          row.label,
          shift.cameraMetres.toFixed(3) + "m",
          shift.angleDegrees.toFixed(2) + "°",
          "Y",
          metrics.mean.toFixed(3),
          "RGB Δ",
          metrics.distance.toFixed(3),
        );
      }
    }
  }
  const report = { season: term, matched: !values.free, measurements };
  await Bun.write(
    join(output, "results.json"),
    JSON.stringify(report, null, 2) + "\n",
  );
} finally {
  await browser.close();
}
