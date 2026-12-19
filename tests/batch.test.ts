import { expect, test } from "bun:test";
import * as T from "three";
import { combine } from "../src/rooms/batch";

test("Сборка сохраняет вершины, нормали, UV и лицевые стороны отражённых деталей", () => {
  const box = new T.BoxGeometry();
  const sheet = new T.PlaneGeometry(3, 5).toNonIndexed();
  const shapes = [box, sheet, box];
  const parts = shapes.map((geometry, i) => ({
    geometry,
    transform: new T.Matrix4()
      .makeRotationY(0.543 * i)
      .scale(new T.Vector3(i === 0 ? 1 : -2, 0.6, 2.71))
      .setPosition(i, 2, -3),
    tint: new T.Color(0.5, 0.25, i),
  }));
  const merged = combine(parts);
  const indices: number[] = [];
  let base = 0;
  for (const { geometry, transform, tint } of parts) {
    const expected = new T.BufferGeometry()
      .copy(geometry)
      .applyMatrix4(transform);
    for (const [name, attribute] of Object.entries(expected.attributes)) {
      const start = base * attribute.itemSize;
      const data = merged.attributes[name].array;
      expect(data.subarray(start, start + attribute.array.length)).toEqual(
        attribute.array,
      );
    }
    const count = expected.attributes.position.count;
    for (let i = 0; i < count; i++) {
      const color = new T.Color().fromBufferAttribute(
        merged.attributes.color,
        base + i,
      );
      expect(color.equals(tint)).toBe(true);
    }
    const length = expected.index?.count ?? count;
    for (let i = 0; i < length; i += 3) {
      const triangle = transform.determinant() < 0 ? [0, 2, 1] : [0, 1, 2];
      for (const corner of triangle) {
        indices.push(base + (expected.index?.getX(i + corner) ?? i + corner));
      }
    }
    base += count;
  }
  expect(merged.index!.array).toEqual(new Uint16Array(indices));
  expect(box.attributes.color).toBeUndefined();
  expect(sheet.index).toBeNull();
});

test("Индексы не переполняются при объединении больших участков города", () => {
  const grid = new T.PlaneGeometry(1, 1, 190, 190);
  const piece = { geometry: grid, transform: new T.Matrix4() };
  const merged = combine([piece, piece]);
  expect(merged.index!.array).toBeInstanceOf(Uint32Array);
  expect(merged.index!.getX(grid.index!.count)).toBe(
    grid.attributes.position.count,
  );
  expect(merged.index!.array.at(-2)).toBe(merged.attributes.position.count - 1);
});
