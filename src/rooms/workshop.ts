import * as T from "three";
import { combine, type Piece } from "./batch";
import { lanternSource } from "../lanterns";

import { cube, plane as unitPlane, up } from "../art";
import { cullStatic } from "../visibility";
import { drawCanvas, sheet } from "../canvas";
import { FixedPath } from "../fixedPath";
export { lit, randomSequence as rng, tau as turn } from "../art";
export type Point = [number, number, number];
type Surface = T.Material;

function finishPainting(canvas: HTMLCanvasElement) {
  const texture = new T.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function painting(
  width: number,
  height: number,
  paint: (ctx: CanvasRenderingContext2D) => void,
  sharedKey?: string,
) {
  return finishPainting(drawCanvas(width, height, paint, sharedKey));
}

// Keep the same strokes, order and random stream when painting a large
// texture over several frames. Only hand out the completed canvas.
export function* stagedPainting(
  width: number,
  height: number,
  paint: (ctx: CanvasRenderingContext2D) => Generator<void>,
) {
  const canvas = sheet(width, height);
  yield* paint(canvas.getContext("2d")!);
  return finishPainting(canvas);
}

export function surface(color: number, metalness = 0, roughness = 0.6) {
  return new T.MeshStandardMaterial({ color, metalness, roughness });
}

function radialMap(shadow: boolean) {
  return painting(128, 128, (ctx) => {
    const glow = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    glow.addColorStop(0, "#fff");
    glow.addColorStop(0.42, shadow ? "#ffffffa0" : "#ffffff54");
    glow.addColorStop(1, "#ffffff00");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 128, 128);
  });
}

// Colour and opacity belong to the material. The falloff is identical
// for every lantern, spell and platform that uses the same kind of glow.
const lightMap = radialMap(false);
const shadowMap = radialMap(true);

export function radial(color: number, opacity: number, shadow = false) {
  return new T.MeshBasicMaterial({
    map: shadow ? shadowMap : lightMap,
    color,
    opacity,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    blending: shadow ? T.NormalBlending : T.AdditiveBlending,
  });
}

export function group(parent: T.Object3D, x = 0, y = 0, z = 0) {
  const object = new T.Group();
  object.position.set(x, y, z);
  parent.add(object);
  return object;
}

export function mesh(
  parent: T.Object3D,
  geo: T.BufferGeometry,
  mat: Surface,
  x: number,
  y: number,
  z: number,
) {
  const result = new T.Mesh(geo, mat);
  result.position.set(x, y, z);
  parent.add(result);
  return result;
}

const smallBead = new T.SphereGeometry(1, 6, 4);
const bead = new T.SphereGeometry(1, 10, 7);
const tube = new T.CylinderGeometry(1, 1, 1, 8);

// A single room or street often repeats hundreds of identical ornaments.
// Share only the local shape. Each placement keeps its own transform,
// material and lifetime. bake() releases these temporary references.
const shapes = new Map<string, T.BufferGeometry>();

function shapeFor(key: string, create: () => T.BufferGeometry) {
  let geometry = shapes.get(key);
  if (!geometry) {
    geometry = create();
    shapes.set(key, geometry);
  }
  return geometry;
}

export function block(
  parent: T.Object3D,
  mat: Surface,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) {
  const obj = mesh(parent, cube, mat, x, y, z);
  obj.scale.set(w, h, d);
  return obj;
}

export function panel(
  parent: T.Object3D,
  mat: Surface,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
) {
  const obj = mesh(parent, unitPlane, mat, x, y, z);
  obj.scale.set(w, h, 1);
  return obj;
}

export function ball(
  parent: T.Object3D,
  mat: Surface,
  x: number,
  y: number,
  z: number,
  radius: number,
  ry = radius,
  rz = radius,
) {
  const obj = mesh(
    parent,
    Math.max(radius, ry, rz) < 0.21 ? smallBead : bead,
    mat,
    x,
    y,
    z,
  );
  obj.scale.set(radius, ry, rz);
  return obj;
}

export function cylinder(
  parent: T.Object3D,
  mat: Surface,
  x: number,
  y: number,
  z: number,
  top: number,
  bottom: number,
  h: number,
  segments = 16,
) {
  const shape = shapeFor(
    `cylinder:${top},${bottom},${h},${segments}`,
    () => new T.CylinderGeometry(top, bottom, h, segments),
  );
  return mesh(parent, shape, mat, x, y, z);
}

export function lathe(
  parent: T.Object3D,
  mat: Surface,
  profile: number[][],
  segments = 48,
) {
  const curve = profile.map(([r, y]) => new T.Vector2(r, y));
  return mesh(parent, new T.LatheGeometry(curve, segments), mat, 0, 0, 0);
}

export function ring(
  parent: T.Object3D,
  mat: Surface,
  x: number,
  y: number,
  z: number,
  radius: number,
  thickness: number,
  flat = false,
  segments = 48,
) {
  const sides = thickness < 0.043 ? 5 : 8;
  const steps = radius < 0.22 ? Math.min(segments, 16) : segments;
  const shape = shapeFor(
    `ring:${radius},${thickness},${steps}`,
    () => new T.TorusGeometry(radius, thickness, sides, steps),
  );
  const obj = mesh(parent, shape, mat, x, y, z);
  if (flat) {
    obj.rotation.x = Math.PI / 2;
  }
  return obj;
}

export function bar(
  parent: T.Object3D,
  mat: Surface,
  a: Point,
  b: Point,
  radius: number,
) {
  const start = new T.Vector3(...a);
  const end = new T.Vector3(...b);
  const midpoint = start.clone().lerp(end, 0.5);
  const obj = mesh(parent, tube, mat, midpoint.x, midpoint.y, midpoint.z);
  obj.scale.set(radius, start.distanceTo(end), radius);
  obj.quaternion.setFromUnitVectors(up, end.sub(start).normalize());
  return obj;
}

export function curve(
  parent: T.Object3D,
  mat: Surface,
  points: Point[],
  radius: number,
  segments = 20,
) {
  const key = `curve:${segments},${radius},${points.join(",")}`;
  const shape = shapeFor(key, () => {
    const path = new FixedPath(points.map((point) => new T.Vector3(...point)));
    return new T.TubeGeometry(path, segments, radius, 6);
  });
  return mesh(parent, shape, mat, 0, 0, 0);
}

function starGeometry(n: number) {
  const shape = new T.Shape();
  for (let i = 0; i < 2 * n; i++) {
    const angle = (Math.PI * i) / n;
    const r = i % 2 === 1 ? 0.34 : i % 4 === 0 || n === 4 ? 1 : 0.71;
    const px = r * Math.sin(angle);
    const py = r * Math.cos(angle);
    if (i === 0) {
      shape.moveTo(px, py);
    } else {
      shape.lineTo(px, py);
    }
  }
  shape.closePath();
  return new T.ExtrudeGeometry(shape, {
    bevelSegments: 1,
    bevelThickness: 0.065,
    bevelSize: 0.04,
    depth: 0.03,
  });
}

export function star(
  parent: T.Object3D,
  mat: Surface,
  x: number,
  y: number,
  z: number,
  radius: number,
  n = 8,
) {
  const shape = shapeFor(`star:${n}`, () => starGeometry(n));
  const obj = mesh(parent, shape, mat, x, y, z);
  obj.scale.setScalar(radius);
  return obj;
}

type Finish = (material: T.MeshStandardMaterial) => {
  material: T.Material;
  tint?: T.Color;
};

// Collapse the static hierarchy while retaining a separate mesh for each material.
export function bake(root: T.Group, exterior?: T.Group, finish?: Finish) {
  shapes.clear();
  root.updateWorldMatrix(true, true);
  const inverse = root.matrixWorld.clone().invert();
  const byMaterial = new Map<T.Material, Piece[]>();
  root.traverse((child) => {
    if (!(child instanceof T.Mesh)) {
      return;
    }
    const surface = finish?.(child.material);
    const material = surface?.material ?? child.material;
    const list = byMaterial.get(material) ?? [];
    const transform = new T.Matrix4().multiplyMatrices(
      inverse,
      child.matrixWorld,
    );
    list.push({
      geometry: child.geometry,
      transform,
      tint: surface?.tint,
      lamp: lanternSource(child, inverse),
    });
    byMaterial.set(material, list);
  });
  root.clear();
  const size = new T.Vector3();
  const bounds = new T.Box3();
  for (const [mat, parts] of byMaterial) {
    const geometry = combine(parts);
    // Keep the original tower silhouette selection. Test the actual
    // transformed vertices, including oblique arches, in the final buffer.
    if (exterior) {
      let offset = 0;
      const positions = geometry.attributes.position.array;
      const large = parts.filter((part) => {
        const end = offset + 3 * part.geometry.attributes.position.count;
        bounds.setFromArray(positions.subarray(offset, end)).getSize(size);
        offset = end;
        const area = size.x * size.y + size.y * size.z + size.z * size.x;
        const emissive = mat instanceof T.MeshBasicMaterial && !mat.transparent;
        return size.lengthSq() > 1.17 || area > (emissive ? 0.094 : 0.673);
      });
      if (large.length) {
        const shell = mesh(exterior, combine(large), mat, 0, 0, 0);
        shell.receiveShadow = !mat.transparent;
        cullStatic(shell);
      }
    }
    const combined = mesh(root, geometry, mat, 0, 0, 0);
    combined.receiveShadow = !mat.transparent;
    if (mat.onBeforeCompile === T.Material.prototype.onBeforeCompile) {
      cullStatic(combined);
    }
  }
}
