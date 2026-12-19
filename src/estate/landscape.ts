import * as T from "three";
import { nearbyTrees, needleMap } from "./spruce";
import { distantRange } from "./ridges";
import { paint, randomSequence, tau } from "../art";
import {
  border,
  crystals,
  elevation,
  lamps,
  roads,
  stones,
  trees,
} from "./layout";

const mapWidth = 172;
const terrainWidth = 314;
const mapPixels = 2048;

function powderMap() {
  const rand = randomSequence(49713);
  const texture = paint(mapPixels, (ctx) => {
    ctx.fillStyle = "#e3eaff";
    ctx.fillRect(0, 0, mapPixels, mapPixels);
    ctx.scale(mapPixels / mapWidth, mapPixels / mapWidth);
    ctx.translate(mapWidth / 2, mapWidth / 2 - 11);
    function wash(x: number, z: number, r: number, d: number, tint: string) {
      ctx.save();
      ctx.translate(x, z);
      ctx.scale(r, d);
      const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      gradient.addColorStop(0, tint);
      gradient.addColorStop(1, tint.slice(0, 7) + "00");
      ctx.fillStyle = gradient;
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();
    }
    for (let i = 0; i < 1650; i++) {
      const x = rand() * 154 - 77;
      const z = rand() * 154 - 66;
      wash(
        x,
        z,
        rand() * 5 + 2,
        rand() * 3 + 0.6,
        i % 2 ? "#8075c027" : "#ffffffbc",
      );
    }
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    for (const route of roads) {
      ctx.beginPath();
      for (const point of route) {
        ctx.lineTo(point.x, point.z);
      }
      for (const [width, shade] of [
        [4, "#aca8d22b"],
        [3.4, "#bdb7e2ae"],
        [2.78, "#8c90c88c"],
        [2.54, "#d5d4eb"],
      ] as const) {
        ctx.lineWidth = width;
        ctx.strokeStyle = shade;
        ctx.stroke();
      }

      // Partially buried flagstones follow the tangent of each path.
      for (let i = 1; i < route.length; i++) {
        const a = route[i - 1];
        const b = route[i];
        ctx.save();
        ctx.translate(a.x, a.z);
        ctx.rotate(Math.atan2(a.x - b.x, b.z - a.z));
        for (let j = -2; j <= 2; j++) {
          const x = j * 0.54 + rand() * 0.16 - 0.08;
          const z = rand() * 0.15;
          const w = 0.26 + rand() * 0.23;
          ctx.beginPath();
          ctx.roundRect(x - w / 2, z, w, 0.48 - rand() * 0.13, 0.095);
          ctx.fillStyle = rand() < 0.58 ? "#7f79af43" : "#fbf6ff8c";
          ctx.fill();
        }
        for (const side of [-1, 1]) {
          wash(side * (1.55 + rand() * 0.4), rand(), 0.46, 0.67, "#ffffffd0");
        }
        ctx.restore();
      }
    }

    for (const [x, z, height] of trees) {
      wash(x, z, height * 0.49, height * 0.43, "#414275df");
      wash(x, z, height * 0.25, height * 0.21, "#373570bb");
    }
    for (const [x, z] of lamps) {
      wash(x, z, 3.4, 3.4, "#ffad67be");
      wash(x, z, 0.87, 0.83, "#392e69db");
    }
    wash(-24, 42, 9.5, 9.5, "#303369e0");
    wash(-19.9, 42, 4.3, 6, "#ffa962cb");
    wash(53, -25, 8.2, 8.2, "#343366e6");
    wash(53, -21.6, 3.3, 3, "#ffb26ebe");
    for (const [x, z, r] of stones) {
      wash(x, z, 2.8 * r, 2.8 * r, "#403477de");
    }
    for (const [x, z, r] of crystals) {
      wash(x, z, 4 * r, 4 * r, "#5c64cfc6");
      wash(x, z, 2 * r, 2 * r, "#61ffffce");
    }
  });
  const repeat = terrainWidth / mapWidth;
  texture.repeat.set(repeat, repeat);
  texture.offset.setScalar((1 - repeat) / 2);
  return texture;
}

function frost() {
  const rand = randomSequence(728512);
  const detail = paint(256, (ctx) => {
    const pixels = ctx.createImageData(256, 256);
    for (let i = 0; i < pixels.data.length; i += 4) {
      const value = 135 + (rand() + rand() - 1) * 112;
      pixels.data.fill(value, i, i + 3);
      pixels.data[i + 3] = 255;
    }
    ctx.putImageData(pixels, 0, 0);
  });
  detail.wrapS = detail.wrapT = T.RepeatWrapping;
  detail.repeat.setScalar(terrainWidth / 5.2);
  detail.colorSpace = T.NoColorSpace;
  return detail;
}

export function terrain() {
  const resolution = 258;
  const field = new T.PlaneGeometry(
    terrainWidth,
    terrainWidth,
    resolution,
    resolution,
  );
  field.rotateX(-Math.PI / 2);
  field.translate(0, 0, 11);
  const positions = field.getAttribute("position");
  const colors = new T.BufferAttribute(
    new Float32Array(positions.count * 3),
    3,
  );
  const rock = new T.Color(0x514d8b);
  const tint = new T.Color();
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i);
    const z = positions.getZ(i);
    const y = elevation(x, z);
    positions.setY(i, y);
    const slope = Math.hypot(elevation(x + 1, z) - y, elevation(x, z + 1) - y);
    const snowLine = T.MathUtils.smoothstep(y, 14, 28);
    const face =
      T.MathUtils.smoothstep(slope, 0.45, 1.95) * (1 - 0.46 * snowLine);
    tint.setHex(0xffffff).lerp(rock, face);
    tint.multiplyScalar(
      1 - 0.53 * T.MathUtils.smoothstep(y, 2, 15) + 0.39 * snowLine,
    );
    colors.setXYZ(i, tint.r, tint.g, tint.b);
  }
  field.setAttribute("color", colors);
  field.computeVertexNormals();
  const surface = new T.MeshStandardMaterial({
    map: powderMap(),
    vertexColors: true,
    bumpMap: frost(),
    bumpScale: 0.022,
    roughness: 0.76,
  });
  surface.userData.snowField = true;
  // Share the vertex data and normals at tile seams. Separate index ranges
  // allow both the main view and the water pass to skip invisible mountains.
  const chunks = new T.Group();
  const step = resolution / 6;
  const point = new T.Vector3();
  for (let row = 0; row < resolution; row += step) {
    for (let column = 0; column < resolution; column += step) {
      const shape = new T.BufferGeometry();
      for (const [name, attribute] of Object.entries(field.attributes)) {
        shape.setAttribute(name, attribute);
      }
      const faces: number[] = [];
      const bounds = new T.Box3();
      for (let j = 0; j <= step; j++) {
        for (let i = 0; i <= step; i++) {
          const index = (row + j) * (resolution + 1) + column + i;
          bounds.expandByPoint(point.fromBufferAttribute(positions, index));
          if (i < step && j < step) {
            const next = index + resolution + 1;
            faces.push(index, next, index + 1, next, next + 1, index + 1);
          }
        }
      }
      shape.setIndex(faces);
      shape.boundingBox = bounds;
      shape.boundingSphere = bounds.getBoundingSphere(new T.Sphere());
      const tile = new T.Mesh(shape, surface);
      tile.receiveShadow = true;
      chunks.add(tile);
    }
  }
  return chunks;
}

// The outer forest is visible from the saddle. Use two triangles per
// half-branch and the same cutout sprays as the high-detail courtyard trees.
function distantSpruce() {
  const rand = randomSequence(512);
  const pos: number[] = [];
  const uv: number[] = [];
  const colors: number[] = [];
  const faces: number[] = [];
  const levels = 7;
  for (let tier = 0; tier < levels; tier++) {
    const progress = tier / levels;
    const spread = 0.246 * (1 - 0.912 * progress);
    const count = Math.floor(8.7 - progress * 3.6);
    for (let side = 0; side < count; side++) {
      const angle = ((side + rand() * 0.32) * tau) / count + tier * 1.24;
      const sine = Math.sin(angle);
      const cosine = Math.cos(angle);
      const radius = spread * (0.84 + rand() * 0.24);
      const width = radius * 0.69;
      const y = 0.098 + progress * 0.827 + rand() * 0.021;
      const depth = 0.217 - progress * 0.04;
      const first = pos.length / 3;
      for (const row of [0, 1]) {
        for (const lateral of [-1, 0, 1]) {
          const x = lateral * width * (row === 0 ? 0.36 : 1.04);
          const z = radius * row;
          const h = y + depth * (1 - row) - Math.abs(lateral) * 0.032;
          pos.push(sine * z + cosine * x, h, cosine * z - sine * x);
          uv.push(0.5 + 0.5 * lateral, row);
          const tint = (row === 0 ? 0.33 : 0.87) + 0.11 * progress;
          colors.push(tint, tint, tint * 1.06);
        }
      }
      faces.push(
        first,
        first + 3,
        first + 1,
        first + 1,
        first + 3,
        first + 4,
        first + 1,
        first + 4,
        first + 2,
        first + 2,
        first + 4,
        first + 5,
      );
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  return geometry;
}

export function woodland(root: T.Group) {
  const rand = randomSequence(32819);
  const distant: number[][] = [];
  for (let i = 0; i < 1350; i++) {
    const x = (rand() - 0.5) * 218;
    const z = (rand() - 0.5) * 214 + 11;
    const d = border(x, z);
    const underSpires = Math.abs(x) < 58 && z < -52 && z > -66;
    if (d > 1 && d < 41 && !underSpires) {
      const height = 3.7 + rand() * 10.1;
      if (Math.abs(Math.hypot(x, z + 106) - 210) > 6) {
        distant.push([x, z, height]);
      }
    }
  }
  const material = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    map: needleMap,
    alphaTest: 0.28,
  });
  root.add(distantRange());
  nearbyTrees(root);
  const tree = distantSpruce();
  const sectors = new Map<number, { matrix: T.Matrix4; tint: T.Color }[]>();
  const transform = new T.Object3D();
  const color = new T.Color();
  distant.forEach(([x, z, h]) => {
    const base = elevation(x, z);
    const y = base - 0.22 * h;
    transform.position.set(x, y, z);
    transform.rotation.y = rand() * tau;
    const width = h * (0.81 + rand() * 0.42);
    transform.scale.set(width, h, width);
    transform.updateMatrix();
    color.setHSL(0.6 + rand() * 0.11, 0.41, 0.86 + rand() * 0.14);
    const cell = Math.floor((x + 120) / 54) + 8 * Math.floor((z + 120) / 54);
    const batch = sectors.get(cell) ?? [];
    batch.push({ matrix: transform.matrix.clone(), tint: color.clone() });
    sectors.set(cell, batch);
  });
  for (const entries of sectors.values()) {
    const mesh = new T.InstancedMesh(tree, material, entries.length);
    for (const [i, { matrix, tint }] of entries.entries()) {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, tint);
    }
    root.add(mesh);
  }
}
