import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Season } from "../calendar";
import { prepare } from "../preparation";
import { townX, type Journey } from "../rail/journey";
import type { Warm } from "../warmup";
import { elevation } from "../estate/layout";
import {
  channel,
  countryLane,
  roadAt,
  farmSites as homesteads,
  meadowTown,
  port,
  outerBank,
} from "./road";
import { painting, rng } from "../rooms/workshop";
import { cullStatic, visibleGrove } from "../visibility";
// Keep the road materials ahead of the farm meshes at shared edges.
import { trail } from "./trail";
import { clearingEdge, homestead } from "./farms";

const { smoothstep, lerp } = T.MathUtils;
const { sin, cos, abs } = Math;
const west = 96;
const tileSize = 180;

const spacing = 3;
const east = west + tileSize * 12;
const columns = tileSize / spacing;
const rows = (2 * outerBank) / spacing;
const vertexCount = (columns + 1) * (rows + 1);

// Every tile has the same topology. Share the index buffer and write the
// actual terrain straight into its attributes, keeping PlaneGeometry's
// diagonal and winding so the normals on the ridges do not change.
function gridIndex() {
  const index =
    vertexCount > 65535
      ? new Uint32Array(6 * columns * rows)
      : new Uint16Array(6 * columns * rows);
  let at = 0;
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const top = row * (columns + 1) + column;
      const bottom = top + columns + 1;
      index[at++] = top;
      index[at++] = bottom;
      index[at++] = top + 1;
      index[at++] = bottom;
      index[at++] = bottom + 1;
      index[at++] = top + 1;
    }
  }
  return new T.BufferAttribute(index, 1);
}

let terrainIndex: T.BufferAttribute | undefined;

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

function* valleyTile(
  start: number,
  ground: T.Material,
  shapes: T.BufferGeometry[],
  canopy: T.Material,
) {
  const root = new T.Group();
  const field = new T.BufferGeometry();
  const position = new T.BufferAttribute(new Float32Array(vertexCount * 3), 3);
  const uv = new T.BufferAttribute(new Float32Array(vertexCount * 2), 2);
  field.setIndex((terrainIndex ??= gridIndex()));
  field.setAttribute("position", position);
  field.setAttribute("uv", uv);
  const colors = new T.BufferAttribute(new Float32Array(position.count * 3), 3);
  const banks = new Float32Array(position.count);
  const glades = new Float32Array(position.count);
  const light = new Float32Array(position.count);
  const random = rng(start * 7367);
  const woods: Sapling[][] = [[], []];
  const plant = new T.Object3D();
  for (let col = 0; col <= columns; col++) {
    if (col && col % 16 === 0) {
      yield;
    }
    const x = start + col * spacing;
    const water = channel(x);
    const road = countryLane(x) ? roadAt(x) : undefined;
    const farm = homesteads.find((f) => abs(f.x - x) < 61);
    for (let row = 0; row <= rows; row++) {
      const index = row * (columns + 1) + col;
      const z = row * spacing - outerBank;
      const edge = farm ? clearingEdge(farm, x, z) : Infinity;
      const natural = basin(x, z, water);
      const bank = Math.max(water.low - z, z - water.high);
      const cultivated = (1 - smoothstep(edge, 0, 20)) * smoothstep(bank, 0, 4);
      // Include a full grid cell beyond the last foot of every building.
      const fieldHeight = farm ? lerp(natural, farm.y, cultivated) : natural;
      const fromLane = road ? abs(road.z - z) : Infinity;
      const shoulder = 1 - smoothstep(fromLane, 10, 19);
      // Carve only the passing trail through each ridge. At the river
      // retain the channel below the bridge and taper the embankments.
      const level = road ? road.y - 0.085 : 0;
      const roadbed =
        road?.bridge && bank < 3 ? Math.min(fieldHeight, level) : level;
      const y = lerp(
        fieldHeight,
        roadbed,
        shoulder * (1 - smoothstep(x, 1742, 1748)),
      );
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
        fromLane < 10 ||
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
  yield;
  field.setAttribute("color", colors);
  field.computeVertexNormals();
  const terrain = new T.Mesh(field, ground);
  cullStatic(terrain);
  root.add(terrain);
  const groves = woods.map((plants, kind) => {
    const trees = new T.InstancedMesh(shapes[kind], canopy, plants.length);
    const paletteIndex = new Uint8Array(plants.length);
    const brightness = new Float64Array(plants.length);
    plants.forEach(({ matrix, leaf, light }, i) => {
      trees.setMatrixAt(i, matrix);
      paletteIndex[i] = leaf;
      brightness[i] = light;
    });
    root.add(visibleGrove(trees, true));
    // Seasonal changes need just the tints. Release the temporary matrices.
    return { trees, paletteIndex, brightness };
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
    for (const { trees, paletteIndex, brightness } of groves) {
      for (let i = 0; i < trees.count; i++) {
        tone.copy(shades[paletteIndex[i]]).multiplyScalar(brightness[i]);
        trees.setColorAt(i, tone);
      }
      if (trees.instanceColor) {
        trees.instanceColor.needsUpdate = true;
      }
    }
  }
  return { root, refresh };
}

// Prepare a narrow strip beyond the visible valley. Keep a parcel off
// the scene until its first appearance, including on direct arrival.
function parcel<T extends { root: T.Group }>(
  parent: T.Group,
  build: Generator<void, T>,
  warm: Warm,
) {
  const task = prepare(build, (model) => warm(model.root));
  let model: T | undefined;
  function show(visible: boolean) {
    if (visible && !model) {
      model = task.finish();
      parent.add(model.root);
    }
    if (model) {
      model.root.visible = visible;
    }
    return visible ? model : undefined;
  }
  return { show, advance: task.advance };
}

// Tiles share their materials and textures. Warm whichever one is built
// first, whether the player walked, flew or took a train to the coast.
function warmFirst(warm: Warm): Warm {
  let started = false;
  return function* (root) {
    if (!started) {
      started = true;
      yield* warm(root);
    }
  };
}

export function airLandscape(scene: T.Scene, warm: Warm, journey: Journey) {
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
  const roadside = trail(scene, warm);
  let season: Season = "autumn";
  let firstFieldReady = false;
  function* field(start: number) {
    const tile = yield* valleyTile(start, ground, trees, canopy);
    yield;
    tile.refresh(season);
    firstFieldReady = true;
    return tile;
  }
  const warmTile = warmFirst(warm);
  const warmFarm = warmFirst(warm);
  const tiles = Array.from({ length: (east - west) / tileSize }, (_, i) => {
    const start = west + tileSize * i;
    return {
      center: start + tileSize / 2,
      ...parcel(root, field(start), warmTile),
    };
  });
  const villages = homesteads.map((farm) => ({
    center: farm.x,
    ...parcel(root, homestead(farm), warmFarm),
  }));
  return (
    pos: T.Vector3,
    climate: Season,
    time: number,
    eastbound: boolean,
  ) => {
    season = climate;
    // The coach is a separate interior. Prepare the next station instead
    // of the land beneath the coach's arbitrary world position.
    const x = journey.zone === "coach" ? undefined : pos.x;
    const stop = journey.to ?? journey.town;
    const station = x === undefined && stop >= 0 ? townX(stop) : undefined;
    const approaching = x !== undefined && (eastbound || x > 4);
    const busyOnRoad = roadside(x, season, time, approaching ? 10 : station);
    root.visible = x !== undefined && x > 45;
    const focus = station ?? x;
    if (focus === undefined || (!eastbound && focus <= 14)) {
      return;
    }
    // The first river tile and the first herd are the two costliest jobs
    // at takeoff. Start the herd on the next frame, during texture uploads.
    const overlap = eastbound && !root.visible && firstFieldReady;
    let buildingField = busyOnRoad;
    for (const tile of tiles) {
      const gap = abs(tile.center - focus) - (385 + tileSize / 2);
      const visible = root.visible && gap < 0;
      const model = tile.show(visible);
      if (model) {
        model.refresh(season);
      } else if (gap < 45 && !buildingField) {
        buildingField = tile.advance();
      }
    }
    let buildingVillage = overlap ? busyOnRoad : buildingField;
    for (const farm of villages) {
      const gap = abs(farm.center - focus) - 318;
      const visible = x !== undefined && x > 80 && gap < 0;
      const model = farm.show(visible);
      if (model) {
        model.animate(time, season);
      } else if (gap < 45 && !buildingVillage) {
        buildingVillage = farm.advance();
      }
    }
    if (!root.visible) {
      return;
    }
    river.material.map!.offset.set(time * 0.026, time * 0.005);
    river.material.color.setHex(season === "winter" ? 0xc0eaff : 0xffffff);
  };
}
