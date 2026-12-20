import { expect, test } from "bun:test";
import * as T from "three";
import { Lanterns, lanternGlow, lanternInstance } from "../src/lanterns";
import { combine } from "../src/rooms/batch";

test("Два экрана, одна лодка. Свет следует за фонарём и не гасит соседний", () => {
  const state = { revision: 0, dark: new Map<string, T.Vector3>() };
  const left = new Lanterns(() => 0, state);
  const right = new Lanterns(() => 0, state);
  const shape = new T.BoxGeometry();
  const tint = new T.Color(0.75, 0.5, 0.25);
  const center = new T.Vector3(1, 2, 0);
  const piece = combine([
    {
      geometry: shape,
      tint,
      transform: new T.Matrix4().makeTranslation(1, 2, 0),
      lamp: { center, glow: false },
    },
  ]);
  const rail = combine(
    [0, 3].map((z) => ({
      geometry: piece,
      transform: new T.Matrix4().makeTranslation(0, 0, z),
    })),
  );
  function boat(x: number) {
    const root = new T.Group();
    root.userData.lanternAnchor = "boat";
    root.position.x = x;
    const glass = new T.Mesh(
      rail,
      new T.MeshBasicMaterial({ vertexColors: true }),
    );
    const glow = new T.Sprite();
    glow.position.copy(center);
    lanternGlow(glow);
    root.add(glass, glow);
    root.updateMatrixWorld();
    return { root, glass, glow };
  }
  const a = boat(10);
  const b = boat(15);
  const lamp = {
    key: "boat100/200/0",
    position: a.glow.getWorldPosition(new T.Vector3()),
    radius: 0.5,
  };
  left.toggle(lamp);
  left.visit(a.glass);
  left.visit(a.glow);
  right.visit(b.glass);
  right.visit(b.glow);
  for (const { glass, glow } of [a, b]) {
    const colors = glass.geometry.attributes.color;
    expect(colors.getX(0)).toBeLessThan(0.02);
    expect(colors.getX(shape.attributes.position.count)).toBe(tint.r);
    expect(glow.layers.mask).toBe(0);
  }
  expect(rail.attributes.color.getX(0)).toBe(tint.r);
  right.toggle(lamp);
  a.root.position.x = 20;
  a.root.updateMatrixWorld();
  left.visit(a.glass);
  left.visit(a.glow);
  expect(a.glass.geometry.attributes.color.getX(0)).toBe(tint.r);
  expect(a.glow.layers.mask).toBe(1);
});

test("Сброс возвращает свет на дороге и восстанавливает стекло", () => {
  const lamps = new Lanterns(() => 0, { revision: 0, dark: new Map() });
  const mesh = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshBasicMaterial(),
    2,
  );
  const position = new T.Vector3(5, 2, 8);
  lanternInstance(mesh, 0, position, false);
  lamps.toggle({ key: "500/200/800", position, radius: 0.5 });
  lamps.visit(mesh);
  expect(lamps.darkNear(5, 8, 0.2)).toBe(true);
  expect(mesh.instanceColor!.getX(0)).toBeLessThan(0.02);
  expect(mesh.instanceColor!.getX(1)).toBe(1);
  lamps.reset();
  lamps.visit(mesh);
  expect(lamps.darkNear(5, 8, 0.2)).toBe(false);
  expect(mesh.instanceColor!.getX(0)).toBe(1);
});
