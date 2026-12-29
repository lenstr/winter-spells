import { MeshoptSimplifier as simplify } from "meshoptimizer";

// A surface batches many independent pieces by material. Weld coincident
// positions for the analysis only, so a normal or UV seam isn't a crack.
function components(vertices: Float32Array, indices: Uint32Array) {
  const parent = simplify.generatePositionRemap(vertices, 3);
  function root(i: number) {
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]];
      i = parent[i];
    }
    return i;
  }
  for (let i = 0; i < indices.length; i += 3) {
    const a = root(indices[i]);
    parent[root(indices[i + 1])] = a;
    parent[root(indices[i + 2])] = a;
  }
  for (let i = 0; i < parent.length; i++) parent[i] = root(i);
  return parent;
}

class Measure {
  count = 0;
  area = 0;
  min = [Infinity, Infinity, Infinity];
  max = [-Infinity, -Infinity, -Infinity];

  add(v: Float32Array, a: number, b: number, c: number) {
    this.count++;
    const ux = v[b] - v[a];
    const uy = v[b + 1] - v[a + 1];
    const uz = v[b + 2] - v[a + 2];
    const vx = v[c] - v[a];
    const vy = v[c + 1] - v[a + 1];
    const vz = v[c + 2] - v[a + 2];
    this.area +=
      Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) * 0.5;
    for (let j = 0; j < 3; j++) {
      this.min[j] = Math.min(this.min[j], v[a + j], v[b + j], v[c + j]);
      this.max[j] = Math.max(this.max[j], v[a + j], v[b + j], v[c + j]);
    }
  }

  span(axis: number) {
    return this.max[axis] - this.min[axis];
  }

  get size() {
    return Math.max(this.span(0), this.span(1), this.span(2));
  }
}

class Part {
  source = new Measure();
  phone = new Measure();
  // A torus, a circular band and the rim of a coin have positions
  // concentrated around a common radius, even if the ring is tilted.
  inner = Infinity;
  outer = 0;
  islands = new Set<number>();

  radius(v: Float32Array, offset: number) {
    const { min, max } = this.source;
    const x = v[offset] - (min[0] + max[0]) * 0.5;
    const y = v[offset + 1] - (min[1] + max[1]) * 0.5;
    const z = v[offset + 2] - (min[2] + max[2]) * 0.5;
    const squared = x * x + y * y + z * z;
    // Ignore centre vertices of triangle fans.
    if (squared < 0.0004 * this.source.size ** 2) return;
    this.inner = Math.min(this.inner, squared);
    this.outer = Math.max(this.outer, squared);
  }

  issue(): string | undefined {
    const { source, phone } = this;
    const size = source.size;
    if (source.area < 1e-8 || size < 0.08) return;
    if (!phone.count) return "lost";
    if (this.islands.size > 1) return "split";
    if (phone.area < source.area * 0.7 || phone.area > source.area * 1.3) {
      return "area";
    }
    for (let axis = 0; axis < 3; axis++) {
      const tolerance = Math.max(0.012, source.span(axis) * 0.24);
      if (source.span(axis) - phone.span(axis) > tolerance) return "extent";
    }
    if (
      size >= 0.18 &&
      source.count >= 24 &&
      phone.count < source.count &&
      this.outer > 0 &&
      this.inner >= this.outer * 0.63 &&
      source.area < size * size * 1.8
    ) {
      return "round";
    }
  }
}

function inspect(
  vertices: Float32Array,
  source: Uint32Array,
  phone: Uint32Array,
) {
  const ids = components(vertices, source);
  const reduced = components(vertices, phone);
  const parts = new Map<number, Part>();
  for (let i = 0; i < source.length; i += 3) {
    const id = ids[source[i]];
    let part = parts.get(id);
    if (!part) {
      part = new Part();
      parts.set(id, part);
    }
    part.source.add(
      vertices,
      source[i] * 3,
      source[i + 1] * 3,
      source[i + 2] * 3,
    );
  }
  for (let i = 0; i < phone.length; i += 3) {
    const a = phone[i];
    const b = phone[i + 1];
    const c = phone[i + 2];
    const part = parts.get(ids[a])!;
    if (ids[a] !== ids[b] || ids[a] !== ids[c]) {
      throw new Error("Reduction joined disconnected parts");
    }
    part.phone.add(vertices, a * 3, b * 3, c * 3);
    part.islands.add(reduced[a]);
  }
  for (let i = 0; i < ids.length; i++) {
    const part = parts.get(ids[i]);
    if (part && part.source.count >= 24 && part.source.size >= 0.18) {
      part.radius(vertices, i * 3);
    }
  }
  return { ids, parts };
}

function selectFaces(
  indices: Uint32Array,
  ids: Uint32Array,
  keep: Set<number>,
) {
  const result: number[] = [];
  for (let i = 0; i < indices.length; i += 3) {
    if (keep.has(ids[indices[i]])) {
      result.push(indices[i], indices[i + 1], indices[i + 2]);
    }
  }
  return new Uint32Array(result);
}

// Retry only the damaged pieces with a tolerance measured in metres.
// Keep exact contours where even a small error can tear a narrow band.
export function restoreDetails(
  vertices: Float32Array,
  source: Uint32Array,
  phone: Uint32Array,
  label: string,
  audit = false,
) {
  const reasons: Record<string, number> = {};
  const streams: Uint32Array[] = [];
  let pending = source;
  let candidate = phone;
  for (const tolerance of [0.012, 0.003, 0]) {
    const { ids, parts } = inspect(vertices, pending, candidate);
    const keep = new Set<number>();
    const retry = new Set<number>();
    const exact = new Set<number>();
    for (const [id, part] of parts) {
      const reason = part.issue();
      if (!reason) {
        keep.add(id);
        continue;
      }
      if (pending === source) reasons[reason] = (reasons[reason] ?? 0) + 1;
      if (reason === "round" || tolerance === 0 || part.source.count <= 12) {
        exact.add(id);
      } else {
        retry.add(id);
      }
    }
    if (!exact.size && !retry.size) {
      streams.push(candidate);
      break;
    }
    streams.push(selectFaces(candidate, ids, keep));
    if (exact.size) streams.push(selectFaces(pending, ids, exact));
    if (!retry.size) break;
    pending = selectFaces(pending, ids, retry);
    [candidate] = simplify.simplify(pending, vertices, 3, 0, tolerance, [
      "Sparse",
      "ErrorAbsolute",
      "Permissive",
    ]);
  }
  if (streams.length === 1) return streams[0];
  const result = new Uint32Array(
    streams.reduce((sum, stream) => sum + stream.length, 0),
  );
  let offset = 0;
  for (const stream of streams) {
    result.set(stream, offset);
    offset += stream.length;
  }
  if (audit) {
    for (const part of inspect(vertices, source, result).parts.values()) {
      const problem = part.issue();
      if (problem) {
        throw new Error(label + ": unresolved " + problem);
      }
    }
    console.log(
      "REPAIR",
      label,
      source.length / 3,
      phone.length / 3,
      result.length / 3,
      JSON.stringify(reasons),
    );
  }
  return result;
}
