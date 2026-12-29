import { beforeAll, expect, test } from "bun:test";
import { MeshoptSimplifier } from "meshoptimizer";
import { restoreDetails } from "./geometry";

beforeAll(async () => {
  await MeshoptSimplifier.ready;
});

test("keep the thin ring while still reducing the surrounding floor", () => {
  const vertices = [-4, 0, -4, 4, 0, -4, 4, 0, 4, -4, 0, 4, 0, 0, 0];
  const floor = [0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4];
  const reducedFloor = [0, 1, 2, 2, 3, 0];
  const ring: number[] = [];
  const polygon: number[] = [];
  const sides = 48;
  for (let i = 0; i < sides; i++) {
    const angle = (2 * Math.PI * i) / sides;
    for (const radius of [1.146, 1.19]) {
      vertices.push(radius * Math.cos(angle), 0.04, radius * Math.sin(angle));
    }
    const a = 5 + 2 * i;
    const b = 5 + 2 * ((i + 1) % sides);
    ring.push(a, b, a + 1, a + 1, b, b + 1);
    if (i % 4 === 0) {
      const next = 5 + 2 * ((i + 4) % sides);
      polygon.push(a, next, a + 1, a + 1, next, next + 1);
    }
  }
  const original = new Uint32Array([...floor, ...ring]);
  for (const broken of [[], polygon, ring.slice(6)]) {
    const candidate = new Uint32Array([...reducedFloor, ...broken]);
    const repaired = restoreDetails(
      new Float32Array(vertices),
      original,
      candidate,
      "floor",
    );
    expect(Array.from(repaired)).toEqual([...reducedFloor, ...ring]);
  }
});

test("restore a broken strip even when its area and bounds barely change", () => {
  const vertices: number[] = [];
  const strip: number[] = [];
  for (let i = 0; i <= 24; i++) {
    vertices.push(i, 0, 0, i, 0, 0.2);
    if (i === 24) break;
    const a = 2 * i;
    strip.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
  }
  const broken = [...strip.slice(0, 60), ...strip.slice(66)];
  const repaired = restoreDetails(
    new Float32Array(vertices),
    new Uint32Array(strip),
    new Uint32Array(broken),
    "strip",
  );
  // Every section across the strip must intersect some retained face.
  for (let x = 0.5; x < 24; x++) {
    let covered = false;
    for (let i = 0; i < repaired.length; i += 3) {
      const corners = Array.from(
        repaired.slice(i, i + 3),
        (index) => vertices[3 * index],
      );
      if (Math.min(...corners) <= x && Math.max(...corners) >= x) {
        covered = true;
        break;
      }
    }
    expect(covered).toBe(true);
  }
});

test("weld coincident positions across a UV seam for analysis only", () => {
  const vertices = new Float32Array([
    0, 0, 0, 1, 0, 0, 1, 1, 0, 1, 1, 0, 0, 1, 0, 0, 0, 0,
  ]);
  const source = new Uint32Array([0, 1, 2, 3, 4, 5]);
  const candidate = new Uint32Array([0, 1, 2, 2, 4, 0]);
  expect(restoreDetails(vertices, source, candidate, "panel")).toBe(candidate);
});
