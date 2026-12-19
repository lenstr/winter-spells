import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

import { cube, plane as unitPlane, up } from "../art";
import { cullStatic } from "../visibility";
export { lit, randomSequence as rng, tau as turn } from "../art";
export type Point = [number, number, number];
type Surface = T.Material;

export function painting(
  width: number,
  height: number,
  paint: (ctx: CanvasRenderingContext2D) => void,
) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext("2d")!);
  const texture = new T.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function surface(color: number, metalness = 0, roughness = 0.6) {
  return new T.MeshStandardMaterial({ color, metalness, roughness });
}

export function radial(color: number, opacity: number, shadow = false) {
  const map = painting(128, 128, (ctx) => {
    const glow = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    glow.addColorStop(0, "#fff");
    glow.addColorStop(0.42, shadow ? "#ffffffa0" : "#ffffff54");
    glow.addColorStop(1, "#ffffff00");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 128, 128);
  });
  return new T.MeshBasicMaterial({
    map,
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
  return mesh(
    parent,
    new T.CylinderGeometry(top, bottom, h, segments),
    mat,
    x,
    y,
    z,
  );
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
  const obj = mesh(
    parent,
    new T.TorusGeometry(
      radius,
      thickness,
      thickness < 0.043 ? 5 : 8,
      radius < 0.22 ? Math.min(segments, 16) : segments,
    ),
    mat,
    x,
    y,
    z,
  );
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
  const path = new T.CatmullRomCurve3(
    points.map((point) => new T.Vector3(...point)),
  );
  return mesh(
    parent,
    new T.TubeGeometry(path, segments, radius, 6),
    mat,
    0,
    0,
    0,
  );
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
  const obj = mesh(
    parent,
    new T.ExtrudeGeometry(shape, {
      bevelSegments: 1,
      bevelThickness: 0.065,
      bevelSize: 0.04,
      depth: 0.03,
    }),
    mat,
    x,
    y,
    z,
  );
  obj.scale.setScalar(radius);
  return obj;
}

// Collapse the static hierarchy while retaining a separate mesh for each material.
export function bake(root: T.Group, exterior?: T.Group) {
  root.updateWorldMatrix(true, true);
  const inverse = root.matrixWorld.clone().invert();
  const byMaterial = new Map<T.Material, T.BufferGeometry[]>();
  const size = new T.Vector3();
  root.traverse((child) => {
    if (!(child instanceof T.Mesh)) {
      return;
    }
    const geo = child.geometry.clone() as T.BufferGeometry;
    const transform = new T.Matrix4().multiplyMatrices(
      inverse,
      child.matrixWorld,
    );
    geo.applyMatrix4(transform);
    // Merging a reflected staircase removes the object's negative scale.
    // Restore the front faces that the renderer would otherwise reverse.
    if (transform.determinant() < 0) {
      const count = geo.index?.count ?? geo.getAttribute("position").count;
      const winding = Array.from(
        { length: count },
        (_, i) => geo.index?.getX(i) ?? i,
      );
      for (let i = 0; i < count; i += 3) {
        [winding[i + 1], winding[i + 2]] = [winding[i + 2], winding[i + 1]];
      }
      geo.setIndex(winding);
    }
    const list = byMaterial.get(child.material) ?? [];
    list.push(geo);
    byMaterial.set(child.material, list);
  });
  root.clear();
  for (const [mat, parts] of byMaterial) {
    // Extrusions are unindexed. Give them a trivial index instead of
    // expanding every cylinder, arch, ring and box that shares their material.
    for (const part of parts) {
      if (part.index === null) {
        const count = part.attributes.position.count;
        const indices =
          count > 65535 ? new Uint32Array(count) : new Uint16Array(count);
        for (let i = 0; i < count; i++) {
          indices[i] = i;
        }
        part.setIndex(new T.BufferAttribute(indices, 1));
      }
    }
    // From across the lake, keep the same arches, windows, main lights and
    // shelves. Individual needles, chains and books no longer cover a pixel.
    if (exterior) {
      const large = parts.filter((part) => {
        part.computeBoundingBox();
        part.boundingBox!.getSize(size);
        const area = size.x * size.y + size.y * size.z + size.z * size.x;
        const emissive = mat instanceof T.MeshBasicMaterial && !mat.transparent;
        return size.lengthSq() > 1.17 || area > (emissive ? 0.094 : 0.673);
      });
      if (large.length) {
        const shell = mesh(exterior, mergeGeometries(large), mat, 0, 0, 0);
        shell.receiveShadow = !mat.transparent;
        cullStatic(shell);
      }
    }
    const geometry = parts.length === 1 ? parts[0] : mergeGeometries(parts);
    const combined = mesh(root, geometry, mat, 0, 0, 0);
    combined.receiveShadow = !mat.transparent;
    if (mat.onBeforeCompile === T.Material.prototype.onBeforeCompile) {
      cullStatic(combined);
    }
  }
}
