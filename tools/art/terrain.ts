import * as T from "three";
import { Pack } from "./pack";
import { terrain } from "ref/estate/landscape";
import { seasons } from "ref/calendar";

// Terrain strips in the reference share a full-sized source buffer. Upload
// only the referenced patch so each strip can be culled by its own bounds.
function strip(geometry: T.BufferGeometry) {
  const index = geometry.index!;
  const used = Array.from(new Set(index.array)).sort((a, b) => a - b);
  const inverse = new Map(used.map((id, i) => [id, i]));
  const copy = new T.BufferGeometry();
  copy.setIndex(Array.from(index.array, (id) => inverse.get(id)!));
  for (const [key, buffer] of Object.entries(geometry.attributes)) {
    const n = buffer.itemSize;
    const values = new Float32Array(used.length * n);
    for (const [i, id] of used.entries()) {
      for (let j = 0; j < n; j++) {
        values[i * n + j] = buffer.getComponent(id, j);
      }
    }
    copy.setAttribute(key, new T.BufferAttribute(values, n));
  }
  return copy;
}

export async function landscape() {
  const pack = new Pack();
  Object.assign(globalThis, { editablePaving: true });
  const field = terrain();
  const strips = field.chunks.children as T.Mesh[];
  for (const tile of strips) {
    tile.geometry = strip(tile.geometry);
  }
  for (const season of seasons) {
    field.setSeason(season);
    for (const [i, tile] of strips.entries()) {
      await pack.model("tile" + i + "_" + season, tile);
    }
  }
  await pack.write("terrain");
  delete globalThis.editablePaving;
}
