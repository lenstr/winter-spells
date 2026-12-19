import * as T from "three";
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
  const field = new T.PlaneGeometry(terrainWidth, terrainWidth, 258, 258);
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
  const mesh = new T.Mesh(field, surface);
  mesh.receiveShadow = true;
  return mesh;
}

// One mesh per tree species. Layered, irregular skirts have a white crest,
// a dark fringe and a hollow underside shading the trunk.
function spruce(close: boolean) {
  const random = randomSequence(close ? 8526 : 512);
  const pos: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const sides = close ? 14 : 8;
  const levels = close ? 6 : 4;
  const color = new T.Color();
  let previousRadius = 0;
  function course(
    radius: number,
    y: number,
    tint: number,
    droop: number,
    offset: number,
    join = true,
  ) {
    const start = pos.length / 3;
    for (let j = 0; j < sides; j++) {
      const a = (tau * j) / sides + offset;
      const r = radius * (j % 2 ? 0.8 : 1) * (0.95 + random() * 0.1);
      const h = y + droop * ((j % 2) * 0.75 + random() * 0.42);
      pos.push(r * Math.sin(a), h, r * Math.cos(a));
      color.setHex(tint).multiplyScalar(0.83 + random() * 0.17);
      colors.push(color.r, color.g, color.b);
      if (join) {
        const current = start + j;
        const next = start + ((j + 1) % sides);
        indices.push(current - sides, current, next);
        // No second triangle at the apex of a branch cluster.
        if (previousRadius > 0) {
          indices.push(current - sides, next, next - sides);
        }
      }
    }
    previousRadius = radius;
  }
  if (close) {
    course(0.02, 0.49, 0x452633, 0, 0, false);
    course(0.034, -0.02, 0x6a4341, 0, 0);
  }
  for (let tier = 0; tier < levels; tier++) {
    const t = tier / levels;
    const r = (0.225 - t * 0.18) * (0.96 + random() * 0.09);
    const y = 0.104 + t * 0.79;
    const a = tier * 1.77;
    const top = tier === levels - 1 ? 1 : y + 0.23;
    course(0, top, 0xf2f9ff, 0, a, false);
    if (close) {
      course(r * 0.67, y + 0.087, 0xd9e8ff, 0.034, a);
    }
    course(r * 0.902, y + 0.05, 0xe9f9ff, 0.047, a);
    course(r, y + 0.009, 0x205249, 0.046, a);
    if (close) {
      course(0.012, y + 0.02, 0x0b3433, 0, a);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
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
      distant.push([x, z, 3.7 + rand() * 10.1]);
    }
  }
  const material = new T.MeshStandardMaterial({ vertexColors: true });
  for (const forest of [trees, distant]) {
    const mesh = new T.InstancedMesh(
      spruce(forest === trees),
      material,
      forest.length,
    );
    const transform = new T.Object3D();
    const color = new T.Color();
    forest.forEach(([x, z, h], i) => {
      const base = elevation(x, z);
      const y = forest === trees ? base : base - 0.22 * h;
      transform.position.set(x, y, z);
      transform.rotation.y = rand() * tau;
      const width = h * (0.81 + rand() * 0.42);
      transform.scale.set(width, h, width);
      transform.updateMatrix();
      mesh.setMatrixAt(i, transform.matrix);
      mesh.setColorAt(
        i,
        color.setHSL(0.6 + rand() * 0.11, 0.41, 0.86 + rand() * 0.14),
      );
    });
    root.add(mesh);
  }
}
