// Compare the source and output of a material-only reimport. A new
// vertex stream may split a batch, but must preserve the authored objects.
import { strict as assert } from "node:assert";
import { readdir } from "node:fs/promises";
import { join, resolve } from "node:path";

type Surface = {
  style: string;
  mask?: string;
  grain?: string;
  relief?: number;
  arrays: Record<string, string>;
  instances?: string;
};
type Model = { surfaces: Surface[]; skeleton?: object; fixtures: number[] };
type Index = {
  objects?: Record<string, Model>;
  lights: number[][];
  motions?: object;
  ranges: Record<string, [number, number]>;
};
const [original, revised] = process.argv.slice(2);
assert(original && revised, "Provide two assets/art directories");

async function archives(folder: string) {
  return (await readdir(folder)).filter((name) => name.endsWith(".wsp")).sort();
}

async function unpack(folder: string, name: string) {
  const packed = await Bun.file(join(folder, name)).bytes();
  const raw = Buffer.from(Bun.zstdDecompressSync(packed.subarray(4)));
  const index: Index = JSON.parse(
    raw.toString("utf8", 4, 4 + raw.readUInt32LE(0)),
  );
  // The first importer stored switches in UV2 alone. Recover that list
  // from the stream and compare the actual indices, including old files.
  const start = raw.readUInt32LE(0) + 4;
  for (const model of Object.values(index.objects ?? {})) {
    if (model.fixtures) {
      continue;
    }
    const lamps = new Set<number>();
    for (const surface of model.surfaces) {
      const [offset, length] = index.ranges[surface.arrays.finish];
      for (let i = 4; i < length; i += 8) {
        const id = raw.readFloatLE(start + offset + i);
        if (id > 0) {
          lamps.add(id);
        }
      }
    }
    model.fixtures = Array.from(lamps);
  }
  return { index, bytes: packed.length };
}

const measured = {
  models: 0,
  bulbs: 0,
  skeletons: 0,
  triangles: 0,
  batchesBefore: 0,
  batchesAfter: 0,
  bytesBefore: 0,
  bytesAfter: 0,
  radiance: 0,
  radianceBytes: 0,
  masks: 0,
  relief: 0,
  grain: 0,
  billboards: 0,
};

function triangles(index: Index, model: Model) {
  let total = 0;
  for (const { arrays, instances } of model.surfaces) {
    const repeats = instances ? index.ranges[instances][1] / 64 : 1;
    total += (index.ranges[arrays.indices][1] / 12) * repeats;
  }
  return total;
}

function finishes(index: Index, model: Model, sources: Set<string>) {
  for (const surface of model.surfaces) {
    if (surface.arrays.radiance) {
      measured.radiance++;
      if (!sources.has(surface.arrays.radiance)) {
        measured.radianceBytes += index.ranges[surface.arrays.radiance][1];
        sources.add(surface.arrays.radiance);
      }
    }
    if (surface.mask) {
      measured.masks++;
    }
    if (surface.arrays.billboard) {
      measured.billboards++;
    }
    if (surface.relief) {
      measured.relief++;
    }
    if (surface.grain) {
      measured.grain++;
    }
  }
}

const names = await archives(original);
assert.deepEqual(await archives(revised), names, "Archive list changed");
for (const name of names) {
  const before = await unpack(resolve(original), name);
  const after = await unpack(resolve(revised), name);
  measured.bytesBefore += before.bytes;
  measured.bytesAfter += after.bytes;
  const expected = before.index.objects ?? {};
  const actual = after.index.objects ?? {};
  assert.deepEqual(Object.keys(actual), Object.keys(expected), name);
  assert.deepEqual(
    after.index.lights,
    before.index.lights,
    name + " bulb locations",
  );
  assert.deepEqual(
    after.index.motions,
    before.index.motions,
    name + " animation tracks",
  );
  const sources = new Set<string>();
  for (const [key, model] of Object.entries(actual)) {
    const label = name + "/" + key;
    assert.deepEqual(
      model.fixtures.toSorted((a, b) => a - b),
      expected[key].fixtures.toSorted((a, b) => a - b),
      label + " interaction points",
    );
    assert.deepEqual(
      model.skeleton,
      expected[key].skeleton,
      label + " bind pose",
    );
    const count = triangles(after.index, model);
    assert.equal(
      count,
      triangles(before.index, expected[key]),
      label + " triangles",
    );
    measured.triangles += count;
    measured.batchesBefore += expected[key].surfaces.length;
    measured.batchesAfter += model.surfaces.length;
    measured.models++;
    if (model.skeleton) {
      measured.skeletons++;
    }
    measured.bulbs += model.fixtures?.length ?? 0;
    finishes(after.index, model, sources);
  }
}
console.log("MATERIALS", JSON.stringify(measured, null, 2));
