import * as THREE from "three";

export type Point = [number, number, number];
export type Surface = {
  material: THREE.Material;
  color: THREE.Color;
  tile: number;
};

type Batch = {
  vertices: number[];
  colors: number[];
  uv: number[];
  indices: number[];
};

type Frame = {
  x: number;
  y: number;
  z: number;
  c: number;
  s: number;
};

export const circle = 2 * Math.PI;
const up = new THREE.Vector3(0, 1, 0);

// Work in local façade coordinates. Emit the static masonry in batches, so even
// the small stone mouldings need only one draw call per surface material.
export class Mason {
  private frame: Frame = { x: 0, y: 0, z: 0, c: 1, s: 0 };
  private batches = new Map<THREE.Material, Batch>();
  private seed = 1933;

  random() {
    this.seed = (this.seed * 16807) % 2147483647;
    return this.seed / 2147483647;
  }

  local(x: number, y: number, z: number, yaw: number, build: () => void) {
    const parent = this.frame;
    const [wx, wy, wz] = this.world([x, y, z]);
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    this.frame = {
      x: wx,
      y: wy,
      z: wz,
      c: parent.c * c - parent.s * s,
      s: parent.s * c + parent.c * s,
    };
    build();
    this.frame = parent;
  }

  private world([x, y, z]: Point): Point {
    const frame = this.frame;
    return [
      frame.x + frame.c * x + frame.s * z,
      frame.y + y,
      frame.z - frame.s * x + frame.c * z,
    ];
  }

  private batch(surface: Surface) {
    const existing = this.batches.get(surface.material);
    if (existing) {
      return existing;
    }
    const batch: Batch = { vertices: [], colors: [], uv: [], indices: [] };
    this.batches.set(surface.material, batch);
    return batch;
  }

  private vertex(
    batch: Batch,
    surface: Surface,
    point: Point,
    u: number,
    v: number,
    intensity: number,
  ) {
    const { r, g, b } = surface.color;
    const [x, y, z] = this.world(point);
    batch.vertices.push(x, y, z);
    batch.colors.push(r * intensity, g * intensity, b * intensity);
    batch.uv.push(u / surface.tile, v / surface.tile);
  }

  face(
    surface: Surface,
    a: Point,
    b: Point,
    c: Point,
    d: Point,
    width = 1,
    height = 1,
    shade = 1,
    topShade = shade,
    u = 0,
    v = 0,
  ) {
    const batch = this.batch(surface);
    const base = batch.vertices.length / 3;
    this.vertex(batch, surface, a, u, v, shade);
    this.vertex(batch, surface, b, u + width, v, shade);
    this.vertex(batch, surface, c, u + width, v + height, topShade);
    this.vertex(batch, surface, d, u, v + height, topShade);
    batch.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  triangle(
    surface: Surface,
    a: Point,
    b: Point,
    c: Point,
    width = 1,
    height = 1,
    shade = 1,
  ) {
    const batch = this.batch(surface);
    const base = batch.vertices.length / 3;
    this.vertex(batch, surface, a, 0, 0, shade);
    this.vertex(batch, surface, b, width, 0, shade);
    this.vertex(batch, surface, c, width / 2, height, shade);
    batch.indices.push(base, base + 1, base + 2);
  }

  block(
    surface: Surface,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    shade = 1,
    topShade = shade,
  ) {
    const l = x - w / 2,
      r = x + w / 2;
    const bottom = y - h / 2,
      top = y + h / 2;
    const front = z + d / 2,
      back = z - d / 2;
    this.face(
      surface,
      [l, bottom, front],
      [r, bottom, front],
      [r, top, front],
      [l, top, front],
      w,
      h,
      shade,
      topShade,
    );
    this.face(
      surface,
      [r, bottom, back],
      [l, bottom, back],
      [l, top, back],
      [r, top, back],
      w,
      h,
      shade,
      topShade,
    );
    this.face(
      surface,
      [r, bottom, front],
      [r, bottom, back],
      [r, top, back],
      [r, top, front],
      d,
      h,
      shade,
      topShade,
    );
    this.face(
      surface,
      [l, bottom, back],
      [l, bottom, front],
      [l, top, front],
      [l, top, back],
      d,
      h,
      shade,
      topShade,
    );
    this.face(
      surface,
      [l, top, front],
      [r, top, front],
      [r, top, back],
      [l, top, back],
      w,
      d,
      topShade,
    );
    this.face(
      surface,
      [l, bottom, back],
      [r, bottom, back],
      [r, bottom, front],
      [l, bottom, front],
      w,
      d,
      shade * 0.68,
    );
  }

  // Vertical ring with a flat face oriented toward +Z.
  taper(
    surface: Surface,
    y0: number,
    y1: number,
    r0: number,
    r1: number,
    sides: number,
    shade = 1,
    topShade = shade,
    cap = false,
  ) {
    const step = circle / sides;
    const width = Math.max(r0, r1) * step;
    for (let i = 0; i < sides; i++) {
      const t = (i - 0.5) * step;
      const ax = Math.sin(t),
        az = Math.cos(t);
      const bx = Math.sin(t + step),
        bz = Math.cos(t + step);
      const a: Point = [r0 * ax, y0, r0 * az];
      const b: Point = [r0 * bx, y0, r0 * bz];
      const c: Point = [r1 * bx, y1, r1 * bz];
      const d: Point = [r1 * ax, y1, r1 * az];
      this.face(
        surface,
        a,
        b,
        c,
        d,
        width,
        y1 - y0,
        shade,
        topShade,
        i * width,
        y0,
      );
      if (cap && r1 > 0) {
        this.triangle(surface, d, c, [0, y1, 0], width, r1, topShade);
      }
    }
  }

  beam(surface: Surface, a: Point, b: Point, width: number, depth = width) {
    const start = new THREE.Vector3(...a);
    const end = new THREE.Vector3(...b);
    const length = start.distanceTo(end);
    const axis = end.clone().sub(start).normalize();
    const right = new THREE.Vector3().crossVectors(
      axis,
      Math.abs(axis.y) > 0.99 ? new THREE.Vector3(0, 0, 1) : up,
    );
    right.normalize();
    const front = new THREE.Vector3()
      .crossVectors(right, axis)
      .normalize()
      .multiplyScalar(depth / 2);
    right.multiplyScalar(width / 2);
    const corner = (p: THREE.Vector3, side: number, face: number): Point =>
      p
        .clone()
        .addScaledVector(right, side)
        .addScaledVector(front, face)
        .toArray();
    for (const sign of [-1, 1]) {
      this.face(
        surface,
        corner(start, -sign, sign),
        corner(start, sign, sign),
        corner(end, sign, sign),
        corner(end, -sign, sign),
        width,
        length,
      );
      this.face(
        surface,
        corner(start, sign, sign),
        corner(start, sign, -sign),
        corner(end, sign, -sign),
        corner(end, sign, sign),
        depth,
        length,
      );
    }
  }

  finish(name: string, castShadows = false) {
    const group = new THREE.Group();
    group.name = name;
    for (const [material, batch] of this.batches) {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute(
        "position",
        new THREE.Float32BufferAttribute(batch.vertices, 3),
      );
      geometry.setAttribute(
        "color",
        new THREE.Float32BufferAttribute(batch.colors, 3),
      );
      geometry.setAttribute(
        "uv",
        new THREE.Float32BufferAttribute(batch.uv, 2),
      );
      geometry.setIndex(batch.indices);
      if (!(material instanceof THREE.MeshBasicMaterial)) {
        geometry.computeVertexNormals();
      }
      const mesh = new THREE.Mesh(geometry, material);
      mesh.castShadow =
        castShadows && material instanceof THREE.MeshStandardMaterial;
      mesh.receiveShadow = material instanceof THREE.MeshStandardMaterial;
      group.add(mesh);
    }
    this.batches.clear();
    return group;
  }
}

export function paint(
  material: THREE.Material,
  color: number,
  tile = 1,
  brightness = 1,
): Surface {
  return {
    material,
    color: new THREE.Color(color).multiplyScalar(brightness),
    tile,
  };
}
