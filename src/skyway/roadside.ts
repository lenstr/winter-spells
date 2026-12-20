import * as T from "three";
import type { Season } from "../calendar";
import { flowerBeds } from "../courtyardFlowers";
import { painting, rng, turn } from "../rooms/workshop";
import { cullStatic } from "../visibility";
import { countryHeight } from "./country";
import { groundHeight } from "./countryTerrain";
import { passRocks } from "./pass";
import { channel, farmSites, gates, roadAt } from "./road";

const tuft = new T.PlaneGeometry();
const boulder = new T.IcosahedronGeometry(1, 0);

// Dried stems and snow caps remain above the winter drifts.
function frostedGrass() {
  const rand = rng(105);
  return painting(
    128,
    128,
    (ctx) => {
      for (let i = 0; i < 38; i++) {
        const x = 25 + rand() * 78;
        const tip = x + 44 * rand() - 22;
        const y = 44 + 70 * rand();
        ctx.fillStyle = i % 2 ? "#997778" : "#b99b78";
        ctx.beginPath();
        ctx.moveTo(x - 1.7, 128);
        ctx.quadraticCurveTo(x, y + 9, tip, y);
        ctx.quadraticCurveTo(x + 2, y + 4, x + 1.7, 128);
        ctx.fill();
        if (i % 5 === 0) {
          ctx.fillStyle = "#f3fbff";
          ctx.beginPath();
          ctx.ellipse(tip, y, 3.3, 5, (x - tip) / 30, 0, turn);
          ctx.fill();
        }
      }
    },
    "frosted-grass",
  );
}

const plants = new T.MeshLambertMaterial({
  map: flowerBeds.autumn,
  side: T.DoubleSide,
  alphaTest: 0.41,
});
const stones = new T.MeshLambertMaterial();
const slate = new T.MeshLambertMaterial({ vertexColors: true });

let winterGrass: T.Texture | undefined;
export function dressVerges(season: Season) {
  plants.map =
    season === "winter" ? (winterGrass ??= frostedGrass()) : flowerBeds[season];
  stones.color.setHex(season === "winter" ? 0xeff4ff : 0xb49784);
  slate.color.setHex(season === "winter" ? 0xe7eeff : 0x9d8b93);
}

// Tilt and flatten each facet as it reaches the top of the outcrop,
// giving the layered slate a brighter, weathered upper edge.
export function crags(from: number, to: number) {
  const rocks = passRocks.filter(({ x }) => x >= from && x < to);
  if (!rocks.length) {
    return;
  }
  const shape = new T.DodecahedronGeometry(1, 1);
  const position = shape.getAttribute("position");
  const color = new T.BufferAttribute(new Float32Array(position.count * 3), 3);
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const y = position.getY(i);
    const z = position.getZ(i);
    const flake = 1 + 0.13 * Math.sin(z * 8 + x * 7 + y * 5);
    const top = Math.min(0.87 + x * 0.14, y * 1.15);
    position.setXYZ(i, x * flake, top, z * flake);
    const hue = Math.max(0.14, 0.54 + 0.69 * top + 0.21 * (flake - 1));
    color.setXYZ(i, hue * 0.88, hue, 0.08 + hue);
  }
  shape.setAttribute("color", color);
  shape.computeVertexNormals();
  const rockFace = new T.InstancedMesh(shape, slate, rocks.length);
  const pose = new T.Object3D();
  const random = rng(3004);
  const tint = new T.Color();
  rocks.forEach(({ x, z, height, radius }, index) => {
    pose.position.set(x, groundHeight(x, z), z);
    pose.scale.set(radius, height, radius);
    pose.rotation.y = random() * turn;
    pose.updateMatrix();
    rockFace.setMatrixAt(index, pose.matrix);
    tint.setScalar(0.77 + 0.41 * random());
    rockFace.setColorAt(index, tint);
  });
  rockFace.receiveShadow = true;
  cullStatic(rockFace);
  return rockFace;
}

// Local scatter only. Two batches per section, shared materials, no
// individual plant objects or per-frame updates when the rider moves.
export function roadside(from: number, to: number) {
  const rand = rng(from * 519);
  const pose = new T.Object3D();
  const blades: T.Matrix4[] = [];
  const rocks: T.Matrix4[] = [];
  function flowers(x: number, y: number, z: number, h: number) {
    pose.position.set(x, y + 0.43 * h - 0.018, z);
    pose.scale.set(h * (1.1 + 0.66 * rand()), h, 1);
    const yaw = rand() * turn;
    for (const angle of [yaw, yaw + Math.PI / 2]) {
      pose.rotation.set(0.25 * rand() - 0.125, angle, 0, "YXZ");
      pose.updateMatrix();
      blades.push(pose.matrix.clone());
    }
  }

  function stone(x: number, y: number, z: number, radius: number) {
    pose.position.set(x, y - 0.025 * radius, z);
    pose.scale.set(radius, radius * (0.32 + rand() * 0.34), radius * 0.8);
    pose.rotation.set(rand() * 0.38, turn * rand(), 0, "YXZ");
    pose.updateMatrix();
    rocks.push(pose.matrix.clone());
  }

  // Grow in irregular drifts, following the *local* centre even on sharp
  // bends. Leave front steps, the two town squares and bridge decks clear.
  for (let centre = from; centre < to; centre += 0.85 + rand() * 1.8) {
    const side = rand() < 0.5 ? 1 : -1;
    const farm = farmSites.some((site) => Math.abs(centre - site.x) < 43);
    const offset = farm ? 2.45 : 2.2 + rand() ** 2 * 8;
    const count = 4 + rand() * 7;
    const size = 0.33 + rand() * 0.46;
    for (let i = 0; i < count; i++) {
      const x = centre + rand() * 2.82 - 1.41;
      if (
        x < from ||
        x >= to ||
        (x > gates.west.x - 6 && x < gates.east.x + 6)
      ) {
        continue;
      }
      const road = roadAt(x);
      if (road.bridge) {
        continue;
      }
      const distance = Math.max(
        2.07,
        offset + (rand() - 0.5) * (farm ? 0.8 : 2.4),
      );
      const z = road.z + side * distance;
      const y = farm ? countryHeight(x, z) : groundHeight(x, z);
      if (i === 0 || rand() < 0.18) {
        const radius =
          distance < 3 ? 0.11 + 0.18 * rand() : 0.18 + 0.55 * rand();
        stone(x, y, z, radius);
      } else {
        flowers(x, y, z, size * (0.54 + 0.66 * rand()));
      }
    }
  }

  // Eroded river edges continue underneath the trestles. Keep stones at
  // the actual waterline rather than on the rectangular water mesh.
  for (let x = Math.max(from, 197); x < to - 2; x += 2.5 + 2 * rand()) {
    const river = channel(x);
    const sign = rand() < 0.5 ? -1 : 1;
    const shore = sign < 0 ? river.low : river.high;
    if (Math.abs(shore) > 160) {
      continue;
    }
    const z = shore + sign * (rand() * 3);
    const h = groundHeight(x, z);
    if (
      h < river.level - 0.24 ||
      h > river.level + 1.8 ||
      Math.abs(roadAt(x).z - z) < 4
    ) {
      continue;
    }
    stone(x, h, z, 0.52 + rand() * 0.62);
    for (let i = 0; i < 5; i++) {
      const px = x + rand() * 2;
      const pz = z + sign * rand();
      const ground = groundHeight(px, pz);
      if (ground > river.level - 0.15) {
        flowers(px, ground, pz, 0.49 + 0.52 * rand());
      }
    }
  }
  for (const cliff of passRocks) {
    if (cliff.x < from || cliff.x >= to) {
      continue;
    }
    const side = Math.sign(cliff.z - roadAt(cliff.x).z);
    for (let i = 0; i < 10; i++) {
      const px = cliff.x + rand() * 6 - 3;
      const pz = cliff.z - side * (cliff.radius + 3 * rand());
      const py = groundHeight(px, pz);
      if (i < 4) {
        stone(px, py, pz, 0.27 + 0.66 * rand());
      } else {
        flowers(px, py, pz, 0.47 + 0.64 * rand());
      }
    }
  }
  const verge = new T.Group();
  function batch(
    geometry: T.BufferGeometry,
    material: T.Material,
    matrices: T.Matrix4[],
  ) {
    const pieces = new T.InstancedMesh(geometry, material, matrices.length);
    matrices.forEach((value, i) => pieces.setMatrixAt(i, value));
    pieces.receiveShadow = true;
    cullStatic(pieces);
    verge.add(pieces);
    return pieces;
  }
  batch(tuft, plants, blades);
  const piles = batch(boulder, stones, rocks);
  const tone = new T.Color();
  for (let i = 0; i < rocks.length; i++) {
    const brightness = 0.51 + 0.66 * rand();
    tone.setRGB(
      brightness * 0.91,
      brightness,
      brightness * (0.98 + rand() * 0.41),
    );
    piles.setColorAt(i, tone);
  }
  return verge;
}
