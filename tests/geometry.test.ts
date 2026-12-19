import { expect, test } from "bun:test";
import { Mesh, MeshStandardMaterial, PlaneGeometry } from "three";
import { Mason, paint } from "../src/castle/stonework";
import { gridIndex, smoothNormals } from "../src/geometry";

test("Оба берега сохраняют диагонали сетки и точные нормали Three", () => {
  for (const [columns, rows] of [
    [5, 3],
    [257, 256],
  ]) {
    const shape = new PlaneGeometry(314, 569, columns, rows);
    const triangles = gridIndex(columns, rows);
    expect(triangles.array).toEqual(shape.index!.array);
    const points = shape.attributes.position;
    for (let i = 0; i < points.count; i++) {
      points.setZ(i, Math.sin(i * 19) * (i % 5));
    }
    // Include a collapsed triangle along the boundary.
    points.setXYZ(0, points.getX(1), points.getY(1), points.getZ(1));
    shape.computeVertexNormals();
    const expected = shape.attributes.normal.array;
    shape.deleteAttribute("normal");
    smoothNormals(shape);
    expect(shape.attributes.normal.array).toEqual(expected);
  }
});

test("Каменная кладка сохраняет вершины, оттенки и индексы при росте буфера", () => {
  const mason = new Mason();
  const finish = paint(new MeshStandardMaterial(), 0xffffff, 2);
  for (let i = 0; i < 16384; i++) {
    mason.face(finish, [0, 0, i], [1, 0, i], [1, 2, i], [0, 2, i], 1, 2);
  }
  mason.local(3, 5, 20, Math.PI / 2, () => {
    mason.triangle(finish, [0, 0, 0], [1, 0, 0], [0, 1, 0], 4, 2, 0.5);
  });
  const first = mason.finish("Стена").children[0] as Mesh;
  const { position, color, uv } = first.geometry.attributes;
  expect(position.count).toBe(65539);
  expect(Array.from(position.array.slice(-9))).toEqual([
    3, 5, 20, 3, 5, 19, 3, 6, 20,
  ]);
  expect(Array.from(color.array.slice(-3))).toEqual([0.5, 0.5, 0.5]);
  expect(Array.from(uv.array.slice(-6))).toEqual([0, 0, 2, 0, 1, 1]);
  const indices = first.geometry.index!;
  expect(indices.array).toBeInstanceOf(Uint32Array);
  expect(Array.from(indices.array.slice(-3))).toEqual([65536, 65537, 65538]);
  mason.triangle(finish, [0, 0, 0], [1, 0, 0], [0, 1, 0]);
  const second = mason.finish("Арка").children[0] as Mesh;
  expect(second.geometry.index!.array).toEqual(new Uint16Array([0, 1, 2]));
});
