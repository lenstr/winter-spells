import * as T from "three";
import { groves } from "./groves";
import { mist } from "../art";
import { gridIndex, smoothNormals } from "../geometry";
import type { Season } from "../calendar";
import { prepare } from "../preparation";
import { townX, type Journey } from "../rail/journey";
import type { Warm } from "../warmup";
import {
  spacing,
  west,
  townDistance,
  terrainColumn,
  terrainVertex,
  groundHeight,
  registerTree,
} from "./countryTerrain";
import { channel, roadAt, farmSites as homesteads, outerBank } from "./road";
import { painting, rng } from "../rooms/workshop";
import { cullStatic, visibleGrove } from "../visibility";
// Keep the road materials ahead of the farm meshes at shared edges.
import { trail } from "./trail";
import { homestead } from "./farms";
import { clearingEdge } from "./farmPlan";

const { smoothstep } = T.MathUtils;
const { sin, cos, abs } = Math;
const tileSize = 180;

const east = west + tileSize * 12;
const columns = tileSize / spacing;
const rows = (2 * outerBank) / spacing;
const vertexCount = (columns + 1) * (rows + 1);

// The twelve tiles share one immutable index buffer.
let terrainIndex: T.BufferAttribute | undefined;

function patchwork() {
  const random = rng(3107);
  const texture = painting(
    512,
    512,
    (ctx) => {
      ctx.fillStyle = "#ecebeb";
      ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 32; i++) {
        const left = random() * 450;
        const top = random() * 445;
        const width = 32 + random() * 74;
        const height = 37 + random() * 109;
        const color = ["#9abe9280", "#ebbe6f5f", "#fcdef462", "#76b09747"][
          i % 4
        ];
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
    },
    "valley-fields",
  );
  return texture;
}

function fieldMaterial() {
  const ground = new T.MeshLambertMaterial({
    vertexColors: true,
    map: patchwork(),
  });
  const detail = painting(
    512,
    512,
    (ctx) => {
      const rand = rng(513);
      const image = ctx.createImageData(512, 512);
      for (let i = 0; i < image.data.length; i += 4) {
        const shade = 155 + (rand() + rand() - 1) * 65;
        image.data.fill(shade, i, i + 3);
        image.data[i + 3] = 255;
      }
      ctx.putImageData(image, 0, 0);
      for (let i = 0; i < 5200; i++) {
        const x = 512 * rand();
        const y = 512 * rand();
        const w = 3 + rand() * 5;
        const h = 2 + rand() * 6;
        ctx.fillStyle = i % 2 ? "#fff3c046" : "#33284150";
        ctx.beginPath();
        ctx.moveTo(x - w, y);
        ctx.lineTo(x - w * 0.3, y - h);
        ctx.lineTo(x, y - 1);
        ctx.lineTo(x + w * 0.4, y - h);
        ctx.lineTo(x + w * 0.37, y);
        ctx.fill();
      }
    },
    "valley-grass",
  );
  // Keep the large fields visible from the air. Fine blades and grit tile
  // independently every six metres and fade naturally in the mip chain.
  ground.onBeforeCompile = (shader) => {
    shader.uniforms.grassMap = { value: detail };
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nuniform sampler2D grassMap;",
      )
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
        diffuseColor.rgb *= 0.66 + texture2D(grassMap, vMapUv * 29.0).rgb;`,
      );
  };
  return ground;
}

function riverMesh() {
  const random = rng(33);
  const ripples = painting(
    512,
    512,
    (ctx) => {
      ctx.fillStyle = "#86c8dd";
      ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 1300; i++) {
        const x = random() * 512;
        const y = random() * 512;
        const radius = 2 + random() ** 2 * 36;
        ctx.fillStyle = i % 3 ? "#10375935" : "#e4ffffbc";
        for (const left of [x, x < 256 ? x + 512 : x - 512]) {
          ctx.beginPath();
          ctx.ellipse(
            left,
            y,
            radius,
            0.42 + random() * 1.08,
            0.21 * (random() - 0.5),
            0,
            Math.PI * 2,
          );
          ctx.fill();
        }
      }
    },
    "valley-ripples",
  );
  const source = 171;
  const steps = (east - source) / spacing;
  const depths = [
    0x99fffa, 0x6ad8c8, 0x2d98ad, 0x276d9e, 0x2d98ad, 0x6ad8c8, 0x99fffa,
  ].map((hex) => new T.Color(hex));
  const sheet = new T.PlaneGeometry(1, 1, steps, depths.length - 1);
  const position = sheet.getAttribute("position");
  const uv = sheet.getAttribute("uv");
  const color = new T.BufferAttribute(new Float32Array(3 * position.count), 3);
  for (let i = 0; i <= steps; i++) {
    const x = source + i * spacing;
    const { low, high, level } = channel(x);
    const bank = Math.min(4.5, (high - low) * 0.28);
    const crossSection = [
      low - 7,
      low,
      low + bank,
      (low + high) / 2,
      high - bank,
      high,
      high + 7,
    ];
    for (const [j, z] of crossSection.entries()) {
      const k = i + j * (steps + 1);
      position.setXYZ(k, x, level, z);
      uv.setXY(k, x / 12, -z / 7);
      const shade = depths[j];
      color.setXYZ(k, shade.r, shade.g, shade.b);
    }
  }
  sheet.setAttribute("color", color);
  sheet.computeVertexNormals();
  const surface = new T.MeshStandardMaterial({
    vertexColors: true,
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
  autumn: [0xc8a153, 0x897d47, 0xe3bd79, 0xffffff, 0xe05d1e, 0xf39728],
  winter: [0xf6f7ff, 0xd1def4, 0xe6e5f7, 0xffffff, 0xb8cfe6, 0xc0e0e9],
  spring: [0x9aca6c, 0x5da05e, 0xf1d596, 0xffffff, 0x7abe37, 0xf1b0db],
  summer: [0x86b54f, 0x528d46, 0xe2c887, 0xffffff, 0x6bb836, 0x308956],
};

type Sapling = { matrix: T.Matrix4; leaf: number; light: number };

// On steep ground a flat shadow would cut through the slope. Project the
// soft footprints of the pass firs onto the same triangles as the walker.
function passShade(firs: Sapling[]) {
  const xyz: number[] = [];
  const uv: number[] = [];
  const faces: number[] = [];
  for (const { matrix } of firs) {
    const centre = new T.Vector3().setFromMatrixPosition(matrix);
    const radius = new T.Vector3().setFromMatrixScale(matrix).x * 0.53;
    for (let i = 0; i <= 6; i++) {
      for (let j = 0; j <= 6; j++) {
        const x = centre.x + ((j - 3) * radius) / 3;
        const z = centre.z + ((i - 3) * radius) / 3;
        const k = xyz.length / 3;
        xyz.push(x, groundHeight(x, z) + 0.023, z);
        uv.push(j / 6, i / 6);
        if (i && j) {
          faces.push(k - 8, k - 1, k - 7, k - 1, k, k - 7);
        }
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(faces);
  return new T.Mesh(
    geo,
    new T.MeshBasicMaterial({
      map: mist,
      transparent: true,
      depthWrite: false,
      color: 0x231832,
      opacity: 0.66,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
}

function* valleyTile(
  start: number,
  ground: T.Material,
  forest: ReturnType<typeof groves>,
) {
  const root = new T.Group();
  const field = new T.BufferGeometry();
  const position = new T.BufferAttribute(new Float32Array(vertexCount * 3), 3);
  const uv = new T.BufferAttribute(new Float32Array(vertexCount * 2), 2);
  field.setIndex((terrainIndex ??= gridIndex(columns, rows)));
  field.setAttribute("position", position);
  field.setAttribute("uv", uv);
  const colors = new T.BufferAttribute(new Float32Array(position.count * 3), 3);
  const banks = new Float32Array(position.count);
  const glades = new Float32Array(position.count);
  const light = new Float32Array(position.count);
  const random = rng(start * 7367);
  const woods: Sapling[][] = [[], []];
  const plant = new T.Object3D();
  // Bring the same firs down to the road on both sides of the pass.
  // Leave the central glade and the doorway to the estate clear.
  if (start === west) {
    const firs = rng(4175);
    for (const side of [-1, 1]) {
      for (let x = 75; x < 198; x += 3.1 + firs() * 4.1) {
        const { z: centre } = roadAt(x);
        const z = centre + side * (7.2 + 5.2 * firs());
        const y = groundHeight(x, z);
        const h = 4.5 + 6.7 * firs();
        const width = 0.82 * h;
        registerTree(x, z, width, h);
        plant.position.set(x, y - 0.18, z);
        plant.rotation.y = firs() * Math.PI * 2;
        plant.scale.set(width, h, width);
        plant.updateMatrix();
        woods[0].push({
          matrix: plant.matrix.clone(),
          leaf: 3,
          light: 0.74 + 0.31 * firs(),
        });
      }
    }
    root.add(passShade(woods[0]));
  }
  for (let col = 0; col <= columns; col++) {
    if (col && col % 16 === 0) {
      yield;
    }
    const x = start + col * spacing;
    const slice = terrainColumn(x);
    const { water, road, farm } = slice;
    for (let row = 0; row <= rows; row++) {
      const index = row * (columns + 1) + col;
      const z = row * spacing - outerBank;
      const edge = farm ? clearingEdge(farm, x, z) : Infinity;
      const bank = Math.max(water.low - z, z - water.high);
      const fromLane = road ? abs(road.z - z) : Infinity;
      const y = terrainVertex(slice, z, edge);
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
      const py = groundHeight(px, pz);
      const height = 3.1 + random() * 7.8;
      if (py + height > 32 || py < 0.24) {
        continue;
      }
      const width = height * (0.78 + random() * 0.49);
      registerTree(px, pz, width, height);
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
  smoothNormals(field);
  const terrain = new T.Mesh(field, ground);
  cullStatic(terrain);
  root.add(terrain);
  const groves = woods.map((plants, kind) => {
    const trees = new T.InstancedMesh(
      forest.shapes[kind],
      forest.materials[kind],
      plants.length,
    );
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
  const ground = fieldMaterial();
  const forest = groves();
  const roadside = trail(scene, warm);
  let season: Season = "autumn";
  let firstFieldReady = false;
  function* field(start: number) {
    const tile = yield* valleyTile(start, ground, forest);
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
    ...parcel(root, homestead(farm, forest), warmFarm),
  }));
  return (
    pos: T.Vector3,
    climate: Season,
    time: number,
    eastbound: boolean,
  ) => {
    season = climate;
    forest.refresh(season);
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
