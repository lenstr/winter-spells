import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Season } from "../calendar";
import { elevation } from "../estate/layout";
import { townX, coachX } from "../rail/journey";
import { painting, rng } from "../rooms/workshop";
import { homesteads, clearingEdge, homestead } from "./farms";

const { smoothstep, lerp } = T.MathUtils;
const { sin, cos, abs } = Math;
const meadowTown = townX(0);
const port = townX(1);
const west = 96;
const tileSize = 180;
const outerBank = 390;
const spacing = 3;
const east = west + tileSize * 12;

// Feed the river from the eastern pass, bend round the flower town
// and join the harbour upstream of the stone quay. The alpine lake
// stands just above the town's existing large, flat foundation.
function channel(x: number) {
  const turn = smoothstep(x, 1350, 1570);
  const bay = smoothstep(x, 1530, 1660);
  const bend = 44 * sin(x * 0.021) + 10 * cos(x * 0.053);
  const detour = 1 - smoothstep(abs(x - meadowTown), 86, 225);
  const river = lerp(bend, 81 + bend * 0.34, detour);
  const centre = lerp(river, -86 + 16 * sin(x * 0.041), turn);
  const width = 8.8 + 2.8 * cos(x * 0.046) + 12 * sin(x * 0.012) ** 8;
  const shore = -48 + 12 * sin(x * 0.054) + 8 * sin(x * 0.127);
  const dock = 1 - smoothstep(abs(x - port), 54, 89);
  const low = lerp(centre - width, -outerBank, bay);
  const high = lerp(centre + width, lerp(shore, -13, dock), bay);
  // Keep the entire estuary above the old harbour water (-0.47) and
  // below the quay (-0.16), including the approach from the west.
  return { low, high, level: lerp(0.23, -0.42, turn) };
}

function townDistance(x: number, z: number) {
  const alpine = Math.max(abs(x - meadowTown) - 65, abs(z + 32) - 56);
  const quay = Math.max(abs(x - port) - 56, abs(z + 6.5) - 22);
  return Math.min(alpine, quay);
}

function basin(x: number, z: number, water: ReturnType<typeof channel>) {
  const bank = Math.max(water.low - z, z - water.high);
  const shore = smoothstep(bank, -5, 6);
  const valley = smoothstep(bank, 5, 72);
  const peaks = smoothstep(abs(z - 4), 96, 228);
  const folds = sin(x * 0.04 + z * 0.018) * cos(z * 0.047 - x * 0.015);
  const rib = 1 - abs(sin(x * 0.031 + z * 0.016 + folds));
  const rough = cos(x * 0.19 - z * 0.08) * sin(z * 0.171 + x * 0.093);
  const hills = 8 + folds * 6 + rib ** 3 * 8 + rough * 1.8;
  const mountains = peaks * (17 + 27 * rib ** 2 + 5.2 * rough);
  const land = water.level + 1.15 + valley * (hills + mountains) + rough * 0.35;
  const riverbed = lerp(water.level - 1.33, land, shore);
  const skirt = smoothstep(townDistance(x, z), 0, 21);
  const y = lerp(-0.77, riverbed, skirt);
  if (x >= 201) {
    return y;
  }
  // Overlap the last strip of the estate, then descend on its east side.
  // Never raise the walkable portion of the southern meadow.
  const edge = elevation(Math.min(x, 157), z);
  const overlap = edge - 7 * (1 - smoothstep(x, 151, 158));
  return lerp(overlap, y, smoothstep(x, 159, 201));
}

function patchwork() {
  const random = rng(3107);
  const texture = painting(512, 512, (ctx) => {
    ctx.fillStyle = "#ecebeb";
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 32; i++) {
      const left = random() * 450;
      const top = random() * 445;
      const width = 32 + random() * 74;
      const height = 37 + random() * 109;
      const color = ["#9abe9280", "#ebbe6f5f", "#fcdef462", "#76b09747"][i % 4];
      for (const x of [left, left - 512]) {
        for (const y of [top, top - 512]) {
          ctx.fillStyle = color;
          ctx.fillRect(x, y, width, height);
          ctx.fillStyle = "#3921441b";
          for (let offset = 2; offset < height; offset += 3.8) {
            ctx.fillRect(x, y + offset, width, 0.89);
          }
        }
      }
    }
    for (let i = 0; i < 26000; i++) {
      ctx.fillStyle = i % 2 ? "#faffbe41" : "#43476b28";
      ctx.fillRect(512 * random(), 512 * random(), 0.55 + random() * 1.7, 1);
    }
  });
  return texture;
}

function riverMesh() {
  const random = rng(33);
  const ripples = painting(256, 256, (ctx) => {
    ctx.fillStyle = "#146683";
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 410; i++) {
      ctx.fillStyle = random() < 0.5 ? "#0b325d7c" : "#a1f3ef89";
      ctx.fillRect(
        random() * 256,
        random() * 256,
        random() ** 3 * 38 + 1,
        random() * 1.5 + 0.3,
      );
    }
  });
  const source = 171;
  const steps = (east - source) / spacing;
  const sheet = new T.PlaneGeometry(1, 1, steps, 1);
  const position = sheet.getAttribute("position");
  const uv = sheet.getAttribute("uv");
  for (let i = 0; i <= steps; i++) {
    const x = source + i * spacing;
    const { low, high, level } = channel(x);
    for (let side = 0; side <= 1; side++) {
      const k = i + side * (steps + 1);
      const z = side === 0 ? low - 7 : high + 7;
      position.setXYZ(k, x, level, z);
      uv.setXY(k, x / 21, -z / 8);
    }
  }
  sheet.computeVertexNormals();
  const surface = new T.MeshStandardMaterial({
    map: ripples,
    bumpMap: ripples,
    bumpScale: 0.31,
    roughness: 0.31,
    metalness: 0.16,
  });
  return new T.Mesh(sheet, surface);
}

// Meadow, undergrowth, river sand, spruce, maple, flowering tree.
const palette: Record<Season, number[]> = {
  autumn: [0xc8a153, 0x897d47, 0xe3bd79, 0x245d57, 0xe05d1e, 0xf39728],
  winter: [0xf6f7ff, 0xd1def4, 0xe6e5f7, 0x527481, 0xb8cfe6, 0xc0e0e9],
  spring: [0x9aca6c, 0x5da05e, 0xf1d596, 0x1c6960, 0x7abe37, 0xf1b0db],
  summer: [0x86b54f, 0x528d46, 0xe2c887, 0x105749, 0x6bb836, 0x308956],
};

function treeShape(broad: boolean) {
  const trunk = new T.CylinderGeometry(
    0.038,
    0.043,
    0.62,
    5,
    1,
    true,
  ).translate(0, 0.12, 0);
  const tiers = broad
    ? [
        trunk,
        new T.SphereGeometry(0.32, 7, 5)
          .scale(1, 1.22, 0.94)
          .translate(0, 0.586, 0),
        new T.SphereGeometry(0.21, 6, 3).translate(0.19, 0.473, 0),
      ]
    : [
        trunk,
        new T.ConeGeometry(0.285, 0.48, 7, 1, true).translate(0, 0.41, 0),
        new T.ConeGeometry(0.239, 0.49, 7, 1, true).translate(0, 0.605, 0),
        new T.ConeGeometry(0.16, 0.43, 7, 1, true).translate(0, 0.785, 0),
      ];
  for (const [i, tier] of tiers.entries()) {
    const points = tier.getAttribute("position");
    const color = new T.BufferAttribute(new Float32Array(points.count * 3), 3);
    for (let k = 0; k < points.count; k++) {
      const light = i === 0 ? 0.24 : 0.28 + points.getY(k) * 1.17;
      color.setXYZ(k, light, light, light);
    }
    tier.setAttribute("color", color);
  }
  return mergeGeometries(tiers);
}

type Sapling = { matrix: T.Matrix4; leaf: number; light: number };

function valleyTile(
  start: number,
  ground: T.Material,
  shapes: T.BufferGeometry[],
  canopy: T.Material,
) {
  const root = new T.Group();
  const columns = tileSize / spacing;
  const rows = (2 * outerBank) / spacing;
  const field = new T.PlaneGeometry(1, 1, columns, rows);
  const position = field.getAttribute("position");
  const uv = field.getAttribute("uv");
  const colors = new T.BufferAttribute(new Float32Array(position.count * 3), 3);
  const banks = new Float32Array(position.count);
  const glades = new Float32Array(position.count);
  const light = new Float32Array(position.count);
  const random = rng(start * 7367);
  const woods: Sapling[][] = [[], []];
  const plant = new T.Object3D();
  for (let col = 0; col <= columns; col++) {
    const x = start + col * spacing;
    const water = channel(x);
    const farm = homesteads.find((f) => abs(f.x - x) < 61);
    for (let row = 0; row <= rows; row++) {
      const index = row * (columns + 1) + col;
      const z = row * spacing - outerBank;
      const edge = farm ? clearingEdge(farm, x, z) : Infinity;
      const natural = basin(x, z, water);
      const bank = Math.max(water.low - z, z - water.high);
      const cultivated = (1 - smoothstep(edge, 0, 20)) * smoothstep(bank, 0, 4);
      // Include a full grid cell beyond the last foot of every building.
      const y = farm ? lerp(natural, farm.y, cultivated) : natural;
      position.setXYZ(index, x, y, z);
      // Avoid stretching the fields vertically across the pass.
      uv.setXY(
        index,
        (x * 0.94 + z * 0.34 - y * 0.58) / 175,
        (x * 0.34 - z * 0.94) / 175,
      );
      banks[index] = 1 - smoothstep(bank, 1, 7);
      const grove =
        sin(x * 0.092 + z * 0.057) * cos(z * 0.137) +
        0.58 * sin(z * 0.069 - x * 0.058);
      glades[index] = smoothstep(grove, -0.74, 0.65);
      light[index] =
        0.94 +
        0.07 * cos(x * 0.24 + z * 0.13) +
        0.049 * sin(x * 0.84 - z * 1.76);
      if (
        edge < 11 ||
        col === columns ||
        x < 202 ||
        abs(z) > 245 ||
        y > 21 ||
        bank < 4 ||
        townDistance(x, z) < 13
      ) {
        continue;
      }
      const odds = glades[index] ** 3 * 0.41 + (bank < 13 ? 0.16 : 0.002);
      if (random() >= odds) {
        continue;
      }
      const px = x + (random() - 0.5) * spacing;
      const pz = z + (random() - 0.5) * spacing;
      const py = farm
        ? lerp(basin(px, pz, channel(px)), farm.y, cultivated)
        : basin(px, pz, channel(px));
      const height = 3.1 + random() * 7.8;
      if (py + height > 32 || py < 0.24) {
        continue;
      }
      const width = height * (0.78 + random() * 0.49);
      plant.position.set(px, py - 0.42, pz);
      plant.rotation.y = random() * 6.28;
      plant.scale.set(width, height, width);
      plant.updateMatrix();
      if (col > 0) {
        light[index] *= 0.56;
      }
      const accent = sin(px * 0.054 + pz * 0.108) + random() > 0.93;
      woods[accent ? 1 : 0].push({
        matrix: plant.matrix.clone(),
        leaf: accent ? (random() < 0.68 ? 4 : 5) : 3,
        light: 0.68 + 0.49 * random(),
      });
    }
  }
  field.setAttribute("color", colors);
  field.computeVertexNormals();
  root.add(new T.Mesh(field, ground));
  const groves = woods.map((plants, kind) => {
    const trees = new T.InstancedMesh(shapes[kind], canopy, plants.length);
    plants.forEach(({ matrix }, i) => trees.setMatrixAt(i, matrix));
    root.add(trees);
    return { trees, plants };
  });
  const tone = new T.Color();
  const shale = new T.Color(0x736582);
  const snow = new T.Color(0xffeeff);
  let current: Season | undefined;
  function refresh(season: Season) {
    if (current === season) {
      return;
    }
    current = season;
    const shades = palette[season].map((hex) => new T.Color(hex));
    for (let i = 0; i < position.count; i++) {
      const altitude = position.getY(i);
      tone.copy(shades[0]).lerp(shades[1], glades[i]).lerp(shades[2], banks[i]);
      const pass = 1 - smoothstep(position.getX(i), 168, 218);
      tone.lerp(shale, smoothstep(altitude, 15 - 10 * pass, 28 - 15 * pass));
      tone.lerp(
        snow,
        smoothstep(
          altitude,
          season === "winter" ? 17 : 33 - 14 * pass,
          season === "winter" ? 27 : 52 - 20 * pass,
        ),
      );
      tone.multiplyScalar(light[i]);
      colors.setXYZ(i, tone.r, tone.g, tone.b);
    }
    colors.needsUpdate = true;
    for (const { trees, plants } of groves) {
      plants.forEach(({ leaf, light }, i) =>
        trees.setColorAt(i, tone.copy(shades[leaf]).multiplyScalar(light)),
      );
      if (trees.instanceColor) {
        trees.instanceColor.needsUpdate = true;
      }
    }
  }
  return { root, refresh };
}

export function airLandscape(scene: T.Scene) {
  const root = new T.Group();
  root.name = "Речная долина";
  root.visible = false;
  scene.add(root);
  const river = riverMesh();
  root.add(river);
  const ground = new T.MeshLambertMaterial({
    vertexColors: true,
    map: patchwork(),
  });
  const trees = [treeShape(false), treeShape(true)];
  const canopy = new T.MeshLambertMaterial({
    vertexColors: true,
    flatShading: true,
  });
  const tiles = new Map<number, ReturnType<typeof valleyTile>>();
  const villages = new Map<
    number,
    { root: T.Group; animate: ReturnType<typeof homestead> }
  >();
  return (pos: T.Vector3, season: Season, time: number) => {
    const coach = abs(pos.x - coachX) < 20 && pos.y < 25;
    root.visible = pos.x > 45 && !coach;
    if (!root.visible) {
      return;
    }
    // A tile is generated only when it first enters the far plane.
    // Reuse it for the return trip and the second split-screen viewport.
    for (let x = west; x < east; x += tileSize) {
      const inRange = abs(x + tileSize / 2 - pos.x) < 385 + tileSize / 2;
      let tile = tiles.get(x);
      if (inRange && !tile) {
        tile = valleyTile(x, ground, trees, canopy);
        root.add(tile.root);
        tiles.set(x, tile);
      }
      if (tile) {
        tile.root.visible = inRange;
        if (inRange) {
          tile.refresh(season);
        }
      }
    }
    for (const farm of homesteads) {
      const inRange = abs(farm.x - pos.x) < 318 && pos.x > 80;
      let village = villages.get(farm.x);
      if (!village && inRange) {
        const parcel = new T.Group();
        root.add(parcel);
        village = { root: parcel, animate: homestead(parcel, farm) };
        villages.set(farm.x, village);
      }
      if (village) {
        village.root.visible = inRange;
        if (inRange) {
          village.animate(time, season);
        }
      }
    }
    river.material.map!.offset.set(time * 0.026, time * 0.005);
    river.material.color.setHex(season === "winter" ? 0xc0eaff : 0xffffff);
  };
}
