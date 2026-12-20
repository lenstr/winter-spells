import * as T from "three";
import { Parts, rings, tau, type Point } from "../character/model";
import { Puppet } from "../people/rig";

export const ink = 0x17142e;
export const ivory = 0xfff8dd;
export const sides = [-1, 1];

// A single skin keeps every moving piece in the same draw. Three's raycaster
// tests the triangles after skinning, including the fingers and the tail.
export function creature(rig: Puppet, radius: number) {
  const mesh = rig.finish(rig.geometry());
  mesh.boundingSphere = new T.Sphere(new T.Vector3(), radius);
  mesh.castShadow = false;
  const root = new T.Group();
  root.add(mesh);
  return { root, mesh };
}

export function eye(
  rig: Puppet,
  parent: T.Bone,
  at: Point,
  side: number,
  size: number,
  iris: number,
) {
  const socket = rig.joint(parent, at);
  const parts = new Parts();
  parts.oval([0, 0, -0.146], [0.965, 1.074, 0.857], ink, "satin", 0, 18);
  parts.oval([0, 0, 0], [0.9, 1, 0.88], ivory, "gloss", 0, 18);
  const x = -side * 0.116;
  parts.oval([x, -0.046, 0.624], [0.664, 0.785, 0.369], ink, "satin", 0, 16);
  parts.oval([x, -0.082, 0.682], [0.611, 0.721, 0.354], iris, "gloss", 0, 16);
  parts.oval([x, -0.023, 0.811], [0.49, 0.599, 0.274], ink, "gloss", 0, 16);
  parts.oval(
    [x - 0.18, 0.235, 1.068],
    [0.164, 0.17, 0.045],
    0xffffff,
    "satin",
    0,
    10,
  );
  parts.oval(
    [x + 0.217, -0.246, 1.054],
    [0.071, 0.075, 0.041],
    0xfffdda,
    "satin",
    0,
    8,
  );
  parts.cord(
    [
      [-side * 0.85, 0.46, 0.56],
      [-side * 0.37, 0.787, 0.617],
      [side * 0.187, 0.969, 0.422],
      [side * 0.639, 0.993, 0.226],
      [side * 0.973, 0.834, 0.111],
    ],
    [0.063, 0.147, 0.16, 0.121, 0.004],
    ink,
    "satin",
    8,
    15,
  );
  rig.dress(socket, parts);
  return (blink: number, anger: number, yaw: number) => {
    socket.scale.set(size, size * blink, size * (0.6 + 0.4 * blink));
    socket.position.z = at[2] + size * 0.571 * (1 - blink);
    socket.rotation.set(0, yaw * side, side * (0.092 + 0.21 * anger));
  };
}

const back = new T.Color(0x244583);
const surf = new T.Color(0x31a5c1);
const white = new T.Color(0xf8f8e6);
const tide = new T.Color(0x83ffed);
const { smoothstep } = T.MathUtils;

// Elliptical sections from the narrow tail stock into the rounded nose.
// The face and its markings use the same surface as the hull.
const shoulder = 0.86;
const radius = 0.846;
const height = 0.715;
const nose = 1.214;

function girth(z: number) {
  return 0.148 + 0.852 * smoothstep(z, -2.16, shoulder);
}

function muzzle(x: number, y: number) {
  return (
    shoulder +
    nose * Math.sqrt(Math.max(0, 1 - (x / radius) ** 2 - (y / height) ** 2))
  );
}

export function sharkHide(parts: Parts) {
  const body = parts.add(
    rings(58, 72, (a, row) => {
      const angle = (Math.max(0, row - 34) * Math.PI) / 46;
      const z =
        row <= 34
          ? -2.175 + ((shoulder + 2.175) * row) / 34
          : shoulder + nose * Math.sin(angle);
      const r = row === 0 ? 0.001 : girth(z) * Math.cos(angle);
      return [radius * r * Math.sin(a), -height * r * Math.cos(a), z];
    }),
    0xffffff,
  );
  const { color, position } = body.attributes;
  const tint = new T.Color();
  for (let i = 0; i < color.count; i++) {
    const z = position.getZ(i);
    const y = position.getY(i) / (height * girth(z));
    const band = Math.cos(8.43 * z + 1.25 * y);
    const stripe =
      smoothstep(band, 0.22, 0.96) *
      smoothstep(y, 0.04, 0.64) *
      (1 - smoothstep(z, 0.18, 0.96));
    const belly =
      1 - smoothstep(y + 0.062 * Math.sin(z * 4.73), -0.265, -0.119);
    tint
      .copy(surf)
      .lerp(back, smoothstep(y, -0.11, 0.99))
      .multiplyScalar(1 - 0.33 * stripe);
    tint.lerp(white, belly);
    color.setXYZ(i, tint.r, tint.g, tint.b);
  }
  for (const s of sides) {
    parts.oval(
      [s * 0.201, 0.036, muzzle(0.201, 0.036)],
      [0.052, 0.024, 0.022],
      0x143057,
      "satin",
      s * 0.164,
      10,
    );
    for (let i = 0; i < 3; i++) {
      const path: Point[] = [];
      for (let j = 0; j <= 5; j++) {
        const t = j / 5;
        const z = 0.793 - 0.145 * i - 0.114 * Math.sin(Math.PI * t);
        const y = 0.226 - 0.371 * t - i * 0.014;
        const x = radius * Math.sqrt(girth(z) ** 2 - (y / height) ** 2);
        path.push([s * x, y, z]);
      }
      parts.cord(
        path,
        [0.004, 0.026, 0.032, 0.016, 0.002],
        0x16385f,
        "satin",
        7,
        10,
      );
    }
    for (let i = 0; i < 17; i++) {
      const z = 0.314 - i * 0.129;
      const r = girth(z);
      const y = 0.11 + 0.136 * Math.cos(i * 2.381);
      const x = Math.sqrt(1 - y * y) * radius;
      const spot = (i % 3 === 0 ? 0.043 : 0.023) * r;
      parts.oval(
        [s * x * r, y * r * height, z],
        [spot * 0.47, spot, spot * 1.67],
        0x71ffe4,
        "gloss",
        0,
        8,
      );
    }
  }
}

function grin(u: number) {
  return -0.317 + 0.217 * u * u;
}
function gap(u: number) {
  return 0.172 * Math.sqrt(Math.max(0, 1 - u * u));
}

export function sharkSmile(parts: Parts) {
  const mouth = parts.add(
    rings(12, 64, (a, row) => {
      const r = 1 - row / 11;
      const u = r * Math.cos(a);
      const x = 0.661 * u;
      const y = grin(u) + 0.172 * r * Math.sin(a);
      return [x, y, muzzle(x, y) + 0.018];
    }),
    ink,
  );
  const { position, color } = mouth.attributes;
  const dark = new T.Color(ink);
  const wine = new T.Color(0xa73459);
  const tint = new T.Color();
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i);
    tint.copy(wine).lerp(dark, smoothstep(y, -0.46, -0.31));
    color.setXYZ(i, tint.r, tint.g, tint.b);
  }
  for (const jaw of sides) {
    const count = jaw === 1 ? 9 : 8;
    for (let j = 0; j < count; j++) {
      const mid = (j - (count - 1) / 2) * 0.206;
      const length = jaw === 1 ? 0.123 + (j % 3) * 0.014 : 0.095;
      parts.add(
        rings(6, 12, (a, row) => {
          const t = jaw === 1 ? 1 - row / 5 : row / 5;
          const u = mid + Math.sin(a) * 0.104 * (1 - t * t) ** 0.78;
          const x = 0.661 * u;
          const y =
            grin(u) + jaw * (gap(u) - length * t * Math.sqrt(1 - u * u));
          return [x, y, muzzle(x, y) + 0.028 + 0.023 * Math.cos(a) * (1 - t)];
        }),
        ivory,
      );
    }
  }
}

// A foil is swept backwards, with a round leading edge, a sharp trailing
// edge and a bright tip. Negative directions reverse the ring winding.
export function foil(
  parts: Parts,
  axis: "x" | "y",
  direction: number,
  length: number,
  chord: number,
  sweep: number,
) {
  const fin = parts.add(
    rings(16, 22, (a, row) => {
      const t = row / 15;
      const width = chord * (1 - t ** 0.9) * 0.5;
      const thickness =
        Math.sin(a) * Math.sqrt(1 + 0.47 * Math.cos(a)) * width * 0.238;
      const z = -sweep * t + Math.cos(a) * width;
      if (axis === "x") {
        return [
          direction * length * t,
          -direction * thickness - 0.266 * t ** 0.72 + 0.058 * t * t,
          z,
        ];
      }
      return [direction * thickness, direction * length * t, z];
    }),
    0xffffff,
  );
  const { color, uv } = fin.attributes;
  const tint = new T.Color();
  for (let i = 0; i < color.count; i++) {
    const t = uv.getY(i);
    const band = uv.getX(i) * tau;
    const base = axis === "x" && Math.sin(band) * direction > 0 ? white : surf;
    tint
      .copy(base)
      .lerp(back, 0.29 + 0.57 * t)
      .lerp(tide, smoothstep(t, 0.72, 0.84));
    if (t > 0.905) {
      tint.lerp(white, 0.85);
    }
    color.setXYZ(i, tint.r, tint.g, tint.b);
  }
  return fin;
}
