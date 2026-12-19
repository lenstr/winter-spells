import { expect, test } from "bun:test";
import * as T from "three";
import { doorway } from "../src/academic/doorway";
import { terrainStrip } from "../src/estate/terrainStrip";
import {
  batchSunShadows,
  cullStatic,
  separateFaces,
  sunLayer,
  visibleGrove,
} from "../src/visibility";

test("Тени вагонов сохраняют исходные матрицы и пропускают сменный снег", () => {
  const car = new T.Group();
  const box = new T.BoxGeometry();
  function part(x: number) {
    const material = new T.MeshStandardMaterial();
    const mesh = new T.InstancedMesh(box, material, 2);
    mesh.setMatrixAt(0, new T.Matrix4().makeTranslation(x, 2, -1));
    mesh.count = 1;
    mesh.castShadow = true;
    car.add(mesh);
    return mesh;
  }
  const roof = part(0.1);
  const rail = part(-0.4);
  const snow = part(0.6);
  snow.material.userData.snowCover = true;
  const door = part(0.9);
  door.position.x = 2;
  const window = part(1.2);
  window.material.alphaTest = 0.3;
  batchSunShadows(car);
  const cast = car.children.at(-1) as T.InstancedMesh;
  expect(cast.geometry).toBe(box);
  expect(cast.count).toBe(2);
  expect(cast.instanceMatrix.array).toEqual(
    new Float32Array([
      ...roof.instanceMatrix.array.slice(0, 16),
      ...rail.instanceMatrix.array.slice(0, 16),
    ]),
  );
  expect(
    [roof, rail, snow, door, window, cast].map((m) => m.castShadow),
  ).toEqual([false, false, true, true, true, true]);
  const eye = new T.Layers();
  eye.enable(1);
  expect(cast.layers.test(eye)).toBe(false);
  eye.enable(sunLayer);
  expect(cast.layers.test(eye)).toBe(true);
});

test("Обе стороны прозрачного следа следуют одной геометрии и одной позе", () => {
  const arc = new T.Mesh(
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({ transparent: true, opacity: 0.75 }),
  );
  arc.frustumCulled = false;
  const material = separateFaces(arc);
  const front = arc.children[0] as T.Mesh;
  arc.position.z = 3;
  arc.rotation.x = 0.12;
  arc.updateMatrixWorld();
  expect(arc.material.side).toBe(T.BackSide);
  expect(front.material).toBe(material);
  expect(material.side).toBe(T.FrontSide);
  expect(material.opacity).toBe(0.75);
  expect(front.geometry).toBe(arc.geometry);
  expect(front.frustumCulled).toBe(false);
  expect(front.matrixWorld.equals(arc.matrixWorld)).toBe(true);
});

function lens(x: number) {
  const camera = new T.OrthographicCamera(-2, 2, 2, -2, 0.1, 50);
  camera.position.set(x, 0, 10);
  camera.updateMatrixWorld();
  const projection = new T.Matrix4().multiplyMatrices(
    camera.projectionMatrix,
    camera.matrixWorldInverse,
  );
  return new T.Frustum().setFromProjectionMatrix(projection);
}

test("Открытый проход в зал работает в обе стороны и сохраняет тени", () => {
  const scene = new T.Group();
  const edge = new T.Mesh(new T.BoxGeometry(0.6, 0.6, 0.6));
  const centre = edge.clone();
  const side = edge.clone();
  scene.add(centre, edge, side);
  cullStatic(edge);
  const projection = new T.Matrix4().makeOrthographic(
    -20,
    20,
    20,
    -20,
    -50,
    50,
  );
  const light = new T.Frustum().setFromProjectionMatrix(projection);
  const lens = light.clone();
  const aperture = doorway([scene], light);
  for (const sign of [-1, 1]) {
    const eye = new T.Vector3(1, 6, 10 * sign);
    centre.position.set(-1, 6, -10 * sign);
    edge.position.set(2.8, 6, -10 * sign);
    side.position.set(5, 6, -10 * sign);
    scene.updateMatrixWorld();
    aperture(eye, 0);
    expect(centre.intersectsFrustum(lens)).toBe(true);
    expect(edge.intersectsFrustum(lens)).toBe(true);
    expect(side.intersectsFrustum(lens)).toBe(false);
    expect(side.intersectsFrustum(light)).toBe(true);
    aperture(eye);
    expect(side.intersectsFrustum(lens)).toBe(true);
  }
});

test("Длинные объекты за границей кадра по-прежнему отбрасывают тени", () => {
  const bridge = new T.Mesh(new T.BoxGeometry(1, 1, 30));
  bridge.position.x = 8;
  bridge.updateMatrixWorld();
  const camera = lens(0);
  const light = lens(8);
  expect(camera.intersectsObject(bridge)).toBe(true);
  cullStatic(bridge);
  expect(bridge.intersectsFrustum(camera)).toBe(false);
  expect(bridge.intersectsFrustum(light)).toBe(true);
  bridge.position.x = 2.5;
  bridge.updateMatrixWorld();
  expect(bridge.intersectsFrustum(camera)).toBe(true);
  expect(bridge.intersectsFrustum(light)).toBe(false);
});

test("При прогреве до смены сезона уже известен формат цветов кроны", () => {
  const trees = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshBasicMaterial(),
    2,
  );
  expect(visibleGrove(trees).instanceColor).toBeNull();
  const grove = visibleGrove(trees, true);
  expect(grove.instanceColor?.count).toBe(2);
  trees.setColorAt(0, new T.Color(0.25, 1, 0.5));
  trees.setColorAt(1, new T.Color(0.5, 0.25, 1));
  trees.instanceColor!.needsUpdate = true;
  expect(grove.intersectsFrustum(lens(0))).toBe(true);
  expect(grove.instanceColor?.array).toEqual(trees.instanceColor?.array);
});

test("У каждой камеры свой набор деревьев, даже на стыках и после смены сезона", () => {
  const trees = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshBasicMaterial(),
    5,
  );
  const xs = [-3, -2.5, 0, 1, 6];
  const matrix = new T.Matrix4();
  const tint = new T.Color();
  xs.forEach((x, i) => {
    trees.setMatrixAt(i, matrix.makeTranslation(x, 0, 0));
    trees.setColorAt(i, tint.setScalar(i));
  });
  const grove = visibleGrove(trees);
  function draw(x: number, expected: number[]) {
    const hit = grove.intersectsFrustum(lens(x));
    expect(hit).toBe(expected.length > 0);
    if (!hit) {
      return;
    }
    expect(grove.count).toBe(expected.length);
    expected.forEach((original, i) => {
      grove.getMatrixAt(i, matrix);
      grove.getColorAt(i, tint);
      expect(matrix.elements[12]).toBe(xs[original]);
      expect(tint.r).toBe(trees.instanceColor!.getX(original));
    });
  }
  draw(0, [1, 2, 3]);
  const version = grove.instanceMatrix.version;
  draw(0, [1, 2, 3]);
  expect(grove.instanceMatrix.version).toBe(version);
  draw(6, [4]);
  draw(20, []);
  trees.setColorAt(3, tint.setScalar(12));
  trees.instanceColor!.needsUpdate = true;
  draw(6, [4]);
  draw(0, [1, 2, 3]);
  draw(-4, [0, 1]);
  grove.position.x = 10;
  grove.updateMatrixWorld();
  draw(6, [0, 1]);
});

test("Рельеф меняет диапазон для каждой камеры без перезаписи буфера", () => {
  const field = new T.PlaneGeometry(31, 1, 31, 1);
  const strip = terrainStrip(field, new T.MeshBasicMaterial(), 31, 0, 1);
  const { geometry } = strip;
  expect(geometry.attributes.normal).toBe(field.attributes.normal);
  expect(strip.intersectsFrustum(lens(-12))).toBe(true);
  expect(geometry.drawRange).toEqual({ start: 0, count: 14 * 6 });
  expect(strip.intersectsFrustum(lens(15))).toBe(true);
  expect(geometry.drawRange).toEqual({ start: 28 * 6, count: 3 * 6 });
  expect(strip.intersectsFrustum(lens(30))).toBe(false);
  expect(strip.intersectsFrustum(lens(-1))).toBe(true);
  expect(geometry.drawRange).toEqual({ start: 0, count: 28 * 6 });
  strip.position.x = 35;
  strip.updateMatrixWorld();
  expect(strip.intersectsFrustum(lens(35))).toBe(true);
  expect(geometry.drawRange).toEqual({ start: 0, count: 31 * 6 });
  expect(geometry.index!.version).toBe(0);
});

test("Последняя полоса большого поля сохраняет все треугольники и их обход", () => {
  const field = new T.PlaneGeometry(31, 256, 257, 256);
  const strip = terrainStrip(field, new T.MeshBasicMaterial(), 257, 254, 2);
  const index = strip.geometry.index!;
  expect(index.array).toBeInstanceOf(Uint32Array);
  const triangles = (indices: ArrayLike<number>) => {
    const result = [];
    for (let i = 0; i < indices.length; i += 3) {
      result.push([indices[i], indices[i + 1], indices[i + 2]]);
    }
    return result.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  };
  expect(triangles(index.array)).toEqual(
    triangles(field.index!.array.slice(254 * 257 * 6)),
  );
});
