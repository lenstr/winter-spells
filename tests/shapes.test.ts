import { expect, test } from "bun:test";
import { CatmullRomCurve3, TubeGeometry, Vector3 } from "three";
import { rings } from "../src/character/model";
import { FixedPath } from "../src/fixedPath";

test("Изгибы нитей и поручней совпадают с кривыми Three, включая концы и узлы", () => {
  const start = new Vector3(-2, 0.1, 0);
  const bend = new Vector3(0, -0.3, 0.66);
  const end = new Vector3(2, 1, -0.25);
  const close = bend.clone().addScalar(1e-12);
  for (const points of [
    [start, end],
    [start, bend, end],
    [start, bend, close, end],
    [start, start, bend, end, end],
  ]) {
    const path = new FixedPath(points);
    const original = new CatmullRomCurve3(points);
    for (const divisions of [200, 17, 200]) {
      expect(path.getLengths(divisions)).toEqual(
        original.getLengths(divisions),
      );
    }
    expect(path.getSpacedPoints(23)).toEqual(original.getSpacedPoints(23));
    expect(path.computeFrenetFrames(8, false)).toEqual(
      original.computeFrenetFrames(8, false),
    );
    const tube = new TubeGeometry(path, 19, 0.02, 6);
    const reference = new TubeGeometry(original, 19, 0.02, 6);
    for (const name of ["position", "normal", "uv"]) {
      expect(tube.attributes[name].array).toEqual(
        reference.attributes[name].array,
      );
    }
  }
});

test("Детали с одинаковой сеткой разделяют только индексы и развёртку", () => {
  const cylinder = rings(3, 4, (a, row) => [Math.sin(a), row, Math.cos(a)]);
  const taper = rings(3, 4, (a, row) => [
    (3 - row) * Math.sin(a),
    row,
    (3 - row) * Math.cos(a),
  ]);
  expect(cylinder.index).toBe(taper.index);
  expect(cylinder.attributes.uv).toBe(taper.attributes.uv);
  expect(cylinder.attributes.position).not.toBe(taper.attributes.position);
  expect(cylinder.attributes.normal).not.toBe(taper.attributes.normal);
  const indices = cylinder.index!.array;
  expect(indices).toBeInstanceOf(Uint16Array);
  expect(indices.length).toBe(48);
  expect(Array.from(indices.slice(-6))).toEqual([7, 4, 11, 4, 8, 11]);
  expect(cylinder.attributes.uv.getX(11)).toBe(0.75);
  expect(cylinder.attributes.uv.getY(11)).toBe(1);
  const other = rings(4, 3, (a, row) => [Math.sin(a), row, Math.cos(a)]);
  expect(other.index).not.toBe(cylinder.index);
  const wide = rings(256, 256, (a, row) => [Math.sin(a), row, Math.cos(a)]);
  expect(wide.index!.array).toBeInstanceOf(Uint32Array);
  expect(wide.index!.array.at(-1)).toBe(65535);
});
