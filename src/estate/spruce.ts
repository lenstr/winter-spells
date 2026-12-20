import * as T from "three";
import { paint, randomSequence, tau } from "../art";
import type { Season } from "../calendar";
import { elevation, trees } from "./layout";

const snowCovered = new WeakSet<T.Texture>();
const winterMaps = new WeakMap<T.Material, T.Texture>();

// Shape and shade individual sprays on top of a curved branch. Alpha testing
// preserves the lacy silhouette without sorting hundreds of transparent meshes.
export function boughs(coverage = 0.9) {
  const rand = randomSequence(312187);
  const [light, middle, shadow] =
    coverage > 0
      ? ["#638687", "#1e4944", "#0e2930"]
      : ["#83ad66", "#3d7853", "#18423e"];
  const texture = paint(512, (ctx) => {
    ctx.lineCap = "round";
    function stroke(
      x: number,
      y: number,
      u: number,
      v: number,
      tint: string,
      w: number,
    ) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(u, v);
      ctx.strokeStyle = tint;
      ctx.lineWidth = w;
      ctx.stroke();
    }
    stroke(256, 0, 256, 498, "#453332", 17);
    for (let i = 0; i < 54; i++) {
      const sign = i % 2 ? 1 : -1;
      const t = 1 - i / 54;
      const y = t * 411;
      const width = (1 - t * t * 0.91) * (134 + rand() * 65);
      const h = 65 + rand() * 54;
      const x = 256 + sign * width;
      stroke(256, y, x, y + h, "#334138", 7);
      for (let j = 0; j < 82; j++) {
        const f = rand();
        const q = 256 + (x - 256) * f;
        const v = y + f * h;
        const a = rand() * 2.2 - 0.8;
        const size = 12 + rand() * 36;
        const shade = rand();
        const tint = shade > 0.85 ? light : shade > 0.48 ? middle : shadow;
        stroke(
          q,
          v,
          q + sign * size * Math.cos(a),
          v + size * Math.sin(a),
          tint,
          2 + rand() * 4,
        );
      }
    }
    for (let i = 0; i < 15; i++) {
      const t = i / 15;
      const y = 30 + 397 * t;
      for (const sign of [-1, 1]) {
        const end = (136 + rand() * 48) * (1.07 - 0.84 * t * t);
        const length = 32 + rand() * 42;
        const y0 = y + rand() * 38;
        const radius = 14 + rand() * 15;
        if (rand() < 1 - coverage) {
          continue;
        }
        for (let j = 0; j < 12; j++) {
          const u = j / 11;
          const cx = 256 + sign * u * end;
          const cy = y0 + u * length;
          const r = radius * (1 - 0.32 * u) * (0.85 + rand() * 0.32);
          const gradient = ctx.createLinearGradient(cx, cy - r, cx, cy + r);
          gradient.addColorStop(0, "#ffffff");
          gradient.addColorStop(0.5, "#e7f2ff");
          gradient.addColorStop(1, "#a1aacf");
          ctx.fillStyle = gradient;
          ctx.beginPath();
          ctx.ellipse(cx, cy, r * 1.27, r, 0, 0, tau);
          ctx.fill();
        }
      }
    }
  });
  texture.flipY = false;
  texture.anisotropy = 4;
  if (coverage > 0) {
    snowCovered.add(texture);
  }
  return texture;
}

function tree(seed: number) {
  const rand = randomSequence(seed);
  const positions: number[] = [];
  const uv: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const levels = 8;
  const starboard = 2;
  const rows = 3;
  for (let tier = 0; tier < levels; tier++) {
    const taper = tier / levels;
    const spread = 0.235 * (1 - 0.95 * taper);
    const count = Math.floor(12 - 6 * taper);
    const rise = 0.215 + 0.867 * taper;
    for (let j = 0; j < count; j++) {
      const origin = positions.length / 3;
      const azimuth = tau * ((j + rand() * 0.39) / count) + 1.4 * tier;
      const cosine = Math.cos(azimuth);
      const sine = Math.sin(azimuth);
      const width = spread * (0.78 + 0.43 * rand());
      const base = rise + 0.047 * rand();
      const depth = (0.115 + rand() * 0.042) * (1.0 - 0.42 * taper);
      const tint = 0.84 + rand() * 0.16;
      const roll = (rand() - 0.5) * 0.43;
      for (let k = 0; k <= rows; k++) {
        const u = k / rows;
        for (let n = 0; n <= starboard; n++) {
          const v = (n / starboard) * 2 - 1;
          const side = v * (0.83 + 0.64 * taper) * width * (0.53 + u * 0.42);
          const r = width * (u * 1.05 + 0.06);
          const y =
            base -
            depth * (1 - (1 - u) ** 1.85 + 0.43 * Math.abs(v)) +
            side * roll;
          positions.push(r * sine + side * cosine, y, r * cosine - side * sine);
          uv.push(n / starboard, u);
          const exposure = (0.81 + 0.19 * u) * tint;
          colors.push(exposure * 0.95, exposure, exposure);
          if (k && n) {
            const q = origin + k * (starboard + 1) + n;
            const prev = q - starboard - 1;
            indices.push(prev - 1, q - 1, q, prev - 1, q, prev);
          }
        }
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export const needleMap = boughs();
export const bareNeedles = boughs(0);

// Courtyard trees, wreaths and the hillside forest use different amounts of
// powder. Restore the exact original map on each material after the thaw.
export function setSpruceSeason(root: T.Object3D, season: Season) {
  root.traverse((node) => {
    if (!(node instanceof T.Mesh)) {
      return;
    }
    const material = node.material;
    if (snowCovered.has(material.map)) {
      winterMaps.set(material, material.map);
    }
    const original = winterMaps.get(material);
    if (original) {
      material.map = season === "winter" ? original : bareNeedles;
    }
  });
}

export function nearbyTrees(root: T.Group, forest = trees) {
  const foliage = new T.MeshStandardMaterial({
    map: needleMap,
    alphaTest: 0.31,
    side: T.DoubleSide,
    vertexColors: true,
    roughness: 0.94,
  });
  const matrix = new T.Object3D();
  const rand = randomSequence(2991);
  const bark = new T.MeshStandardMaterial({ color: 0x5c3940 });
  const trunks = new T.InstancedMesh(
    new T.CylinderGeometry(0.015, 0.036, 1, 7),
    bark,
    forest.length,
  );
  const needles = [tree(77), tree(349), tree(902)];
  const groves = new Map<number, T.Matrix4[]>();
  for (const [i, [x, z, h]] of forest.entries()) {
    const y = elevation(x, z);
    matrix.position.set(x, y + 0.46 * h, z);
    matrix.rotation.y = tau * rand();
    matrix.scale.set(h, 0.95 * h, h);
    matrix.updateMatrix();
    trunks.setMatrixAt(i, matrix.matrix);
    matrix.position.y = y;
    const width = h * (0.91 + rand() * 0.22);
    matrix.scale.set(width, h, width);
    matrix.updateMatrix();
    const section = Math.floor((z + 52) / 34) * 8 + Math.floor((x + 68) / 34);
    const batch = groves.get(section) ?? [];
    batch.push(matrix.matrix.clone());
    groves.set(section, batch);
  }
  trunks.castShadow = trunks.receiveShadow = true;
  root.add(trunks);
  for (const [id, batch] of groves) {
    const mesh = new T.InstancedMesh(
      needles[id % needles.length],
      foliage,
      batch.length,
    );
    batch.forEach((value, i) => mesh.setMatrixAt(i, value));
    mesh.receiveShadow = mesh.castShadow = true;
    root.add(mesh);
  }
}
