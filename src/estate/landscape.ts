import * as T from "three";
import {
  beyondRail,
  flightLimit,
  ravineStart,
  shoreline,
  trackOffset,
  valleyHalfWidth,
} from "../land";
import { nearbyTrees, needleMap } from "./spruce";
import { distantRange } from "./ridges";
import { ravine } from "./ravine";
import { paint, randomSequence, tau } from "../art";
import type { Season } from "../calendar";
import { plantGrove } from "../courtyardTrees";
import { gridIndex, smoothNormals } from "../geometry";
import { terrainStrip } from "./terrainStrip";
import { bridgeStart, houseGalleries } from "../castle/wingPlan";
import {
  border,
  crystals,
  elevation,
  lamps,
  meadowRoads,
  roads,
  stones,
  trees,
} from "./layout";

import {
  columns,
  rows,
  terrainWidth,
  terrainDepth,
  tile,
  northBank,
  southBank,
} from "./terrainGrid";

const splitRow =
  Math.round(((113 - northBank) * rows) / terrainDepth / tile) * tile;
const splitZ = northBank + (splitRow / rows) * terrainDepth;

// Keep the fine paving at the castle's original texel density. A separate
// meadow atlas covers the wider valley. Both include the shared border.
const castle = { width: 172, north: -75, south: splitZ + 10, pixels: 2048 };
const highlands = {
  width: 2 * (flightLimit.east + 22),
  north: splitZ - 10,
  south: flightLimit.south + 22,
  pixels: 1536,
};

const fieldPalette = {
  autumn: {
    grass: "#b29650",
    shade: "#536c32aa",
    light: "#ffba5591",
    edge: "#c892409e",
    scatter: ["#de6a2e", "#ffa634", "#efd455", "#a73f29"],
  },
  winter: {
    grass: "#e3eaff",
    shade: "#8075c027",
    light: "#ffffffbc",
    edge: "#ffffffd0",
    scatter: [],
  },
  spring: {
    grass: "#8bb65a",
    shade: "#286b50a9",
    light: "#e4ee7a90",
    edge: "#a6bf5da3",
    scatter: ["#f3d9d4", "#feaeca", "#bdea75", "#ffc9be"],
  },
  summer: {
    grass: "#6d953e",
    shade: "#1d5945a5",
    light: "#d1d7649a",
    edge: "#aab15398",
    scatter: ["#98bb48", "#cec44f", "#84a647", "#b1d364"],
  },
};

// Paint broken tufts into the ground itself. They remain visible as the
// individual grass meshes recede, and blend into wind-blown snow in winter.
function stipple(ctx: CanvasRenderingContext2D, season: Season) {
  const rand = randomSequence(38141);
  const palette = fieldPalette[season];
  const colors = [palette.light, palette.shade, ...palette.scatter];
  const start = splitZ + 3;
  const end = highlands.south + 3;
  const count = ((end - start) * highlands.width) / 18;
  for (let i = 0; i < count; i++) {
    const x = (rand() - 0.5) * highlands.width;
    const z = start + rand() * (end - start);
    const spread = 0.8 + rand() * 3.4;
    ctx.fillStyle = colors[i % colors.length];
    ctx.globalAlpha =
      T.MathUtils.smoothstep(z, splitZ + 3, splitZ + 32) *
      (season === "winter" ? 0.36 : 0.48);
    for (let j = 0; j < 17; j++) {
      const along = (rand() - 0.5) * spread * 1.8;
      const across = (rand() - 0.5) * spread + along * 0.28;
      const width = 0.105 + rand() * 0.32;
      ctx.fillRect(x + along, z + across, width, width * 0.61);
    }
  }
  ctx.globalAlpha = 1;
}

function groundMap(season: Season, atlas: typeof castle) {
  const { width, north, south, pixels } = atlas;
  const depth = south - north;
  const rand = randomSequence(49713);
  const winter = season === "winter";
  const palette = fieldPalette[season];
  const draw = (ctx: CanvasRenderingContext2D) => {
    ctx.canvas.height = Math.round((pixels * depth) / width);
    ctx.fillStyle = palette.grass;
    ctx.fillRect(0, 0, pixels, ctx.canvas.height);
    ctx.scale(pixels / width, ctx.canvas.height / depth);
    ctx.translate(width / 2, -north);
    function wash(x: number, z: number, r: number, d: number, tint: string) {
      if (z + d < north || z - d > south) {
        return;
      }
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
        i % 2 ? palette.shade : palette.light,
      );
    }
    // Use the same seed and world coordinates in both atlases: even
    // individual patches of light continue across the tile boundary.
    const extra = randomSequence(57294);
    const length = highlands.south - 88;
    const count = (length * highlands.width) / 14;
    for (let i = 0; i < count; i++) {
      const x = (extra() - 0.5) * highlands.width;
      const z = 88 + extra() * length;
      // Beyond the width of the castle map the edge colour is clamped.
      // Fade to plain grass on both sides of that part of the seam.
      const fringe = T.MathUtils.smoothstep(
        Math.abs(x),
        73,
        castle.width / 2 - 8,
      );
      const widen = T.MathUtils.smoothstep(z, splitZ + 5, splitZ + 20);
      ctx.globalAlpha = 1 - fringe * (1 - widen);
      wash(
        x,
        z,
        2 + extra() * 6,
        0.6 + extra() * 4,
        i % 2 ? palette.shade : palette.light,
      );
    }
    ctx.globalAlpha = 1;
    if (atlas === highlands) {
      stipple(ctx, season);
    }
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    function pave(route: T.Vector3[], rand: () => number) {
      ctx.beginPath();
      for (const point of route) {
        ctx.lineTo(point.x, point.z);
      }
      for (const [width, shade] of [
        [4, winter ? "#aca8d22b" : "#7d432b39"],
        [3.4, winter ? "#bdb7e2ae" : "#bd8d5fa8"],
        [2.78, winter ? "#8c90c88c" : "#74482da4"],
        [2.54, winter ? "#d5d4eb" : "#bc8e65"],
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
          const dark = winter ? "#7f79af43" : "#6e393f66";
          const light = winter ? "#fbf6ff8c" : "#ffddb7a8";
          ctx.fillStyle = rand() < 0.58 ? dark : light;
          ctx.fill();
        }
        for (const side of [-1, 1]) {
          wash(side * (1.55 + rand() * 0.4), rand(), 0.46, 0.67, palette.edge);
        }
        ctx.restore();
      }
    }
    if (atlas === castle) {
      for (const route of roads) {
        pave(route, rand);
      }
    }
    // Both sides of the atlas seam need the same stones under the arch.
    const meadowRandom = randomSequence(54127);
    for (const route of meadowRoads) {
      pave(route, meadowRandom);
    }
    if (atlas === highlands) {
      return;
    }

    if (!winter) {
      for (let i = 0; i < 160; i++) {
        const [x, z] = shoreline((i * tau) / 160);
        wash(30 + x, 42 - z, 1.8, 1.8, "#4e493867");
        wash(30 + x, 42 - z, 0.8, 0.7, "#d4aa79ac");
      }
    }

    for (const [x, z, height] of trees) {
      wash(
        x,
        z,
        height * 0.49,
        height * 0.43,
        winter ? "#414275df" : "#5635238e",
      );
      wash(
        x,
        z,
        height * 0.25,
        height * 0.21,
        winter ? "#373570bb" : "#412636bf",
      );
      if (!winter) {
        for (let i = 0; i < 125; i++) {
          const angle = rand() * tau;
          const distance = (0.09 + 0.45 * rand()) * height;
          const size = 0.065 + rand() * 0.13;
          ctx.fillStyle = palette.scatter[i % palette.scatter.length];
          ctx.fillRect(
            x + Math.sin(angle) * distance,
            z + Math.cos(angle) * distance,
            size,
            size * 0.63,
          );
        }
      }
    }
    for (const [x, z] of lamps) {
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
  };
  const texture = paint(pixels, draw, `terrain-${pixels}-${season}`);
  // PlaneGeometry stores the south edge at V=0. Translate each texture
  // from that shared origin to keep the lanes directly under the gates.
  if (atlas === highlands) {
    texture.wrapS = texture.wrapT = T.MirroredRepeatWrapping;
  }
  texture.repeat.set(terrainWidth / width, terrainDepth / depth);
  texture.offset.set((1 - texture.repeat.x) / 2, (south - southBank) / depth);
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
  detail.repeat.set(terrainWidth / 5.2, terrainDepth / 5.2);
  detail.colorSpace = T.NoColorSpace;
  return detail;
}

function groundPlane() {
  const vertices = (columns + 1) * (rows + 1);
  const position = new T.BufferAttribute(new Float32Array(vertices * 3), 3);
  const uv = new T.BufferAttribute(new Float32Array(vertices * 2), 2);
  const stepX = terrainWidth / columns;
  const stepZ = terrainDepth / rows;
  const centre = 11 + beyondRail / 2;
  for (let row = 0; row <= rows; row++) {
    // PlaneGeometry rounds the local vertex to Float32 before the world
    // translation. Preserve that rounding at the mountain and road seams.
    const z = Math.fround(row * stepZ - terrainDepth / 2) + centre;
    for (let column = 0; column <= columns; column++) {
      const vertex = row * (columns + 1) + column;
      position.setXYZ(vertex, column * stepX - terrainWidth / 2, 0, z);
      uv.setXY(vertex, column / columns, 1 - row / rows);
    }
  }
  const field = new T.BufferGeometry();
  field.setAttribute("position", position);
  field.setAttribute("uv", uv);
  field.setIndex(gridIndex(columns, rows));
  return field;
}

export function terrain() {
  const field = groundPlane();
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
    if (z > 89) {
      // Low hills pick up patches of sun and shadow beyond the tracks.
      const turn = Math.sin(z * 0.11) * 1.5 + Math.cos(x * 0.065);
      const wash = Math.sin(x * 0.18 + z * 0.09 + turn);
      const shade = Math.cos(z * 0.25 + turn + wash * 1.5);
      const grain = Math.sin(x * 1.07 + z * 0.45) * Math.cos(z * 1.13);
      const strength = T.MathUtils.smoothstep(z, 89, 119);
      const bank = Math.max(
        Math.abs(x) - valleyHalfWidth(z),
        z - flightLimit.south,
      );
      const ledge = T.MathUtils.smoothstep(bank, 5, 23) * strength;
      tint.lerp(rock, ledge * 0.37);
      tint.multiplyScalar(
        1 + strength * (0.13 * wash + 0.09 * shade + 0.065 * grain),
      );
    }
    colors.setXYZ(i, tint.r, tint.g, tint.b);
  }
  field.setAttribute("color", colors);
  smoothNormals(field);
  const bumpMap = frost();
  const surfaces = [castle, highlands].map((atlas) => {
    const material = new T.MeshStandardMaterial({
      vertexColors: true,
      bumpMap,
      bumpScale: 0.022,
      roughness: 0.76,
    });
    material.userData.snowField = true;
    return { material, atlas };
  });
  const chunks = new T.Group();
  for (let row = 0; row < rows; row += tile) {
    const surface = surfaces[row < splitRow ? 0 : 1].material;
    const strip = terrainStrip(field, surface, columns, row, tile);
    strip.receiveShadow = true;
    chunks.add(strip);
  }
  // The save may open in any season. Install its atlases before the
  // first draw instead of painting a temporary autumn landscape.
  let current: Season | undefined;
  function setSeason(season: Season) {
    if (season !== current) {
      for (const { material, atlas } of surfaces) {
        const previous = material.map;
        material.map = groundMap(season, atlas);
        previous?.dispose();
      }
      current = season;
    }
  }
  return { chunks, setSeason };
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
  smoothNormals(geometry);
  return geometry;
}

// Group the upper forest in irregular stands separated by exposed rock.
// The nearest branches stay beyond the longest trailing camera arm, even
// while landing at the wide end of the valley in split screen.
function hillsideTrees() {
  const rand = randomSequence(763081);
  const forest: number[][] = [];
  const start = 112;
  const edge = flightLimit.south;
  const span = flightLimit.east + 34;
  function stand(x: number, z: number) {
    const count = 4 + Math.floor(7 * rand());
    for (let i = 0; i < count; i++) {
      const angle = rand() * tau;
      const radius = Math.sqrt(rand()) * 10.5;
      const px = x + radius * Math.cos(angle);
      const pz = z + radius * Math.sin(angle);
      const height = 5.2 + 9.8 * rand();
      const outside = Math.max(Math.abs(px) - valleyHalfWidth(pz), pz - edge);
      if (outside < 19 + height * 0.41 || Math.abs(px) > terrainWidth / 2 - 4) {
        continue;
      }
      forest.push([px, pz, height]);
    }
  }
  for (const side of [-1, 1]) {
    for (let z = start; z < edge + 27; z += 8 + rand() * 8) {
      stand(side * (valleyHalfWidth(z) + 22 + rand() * 13), z);
    }
  }
  for (let x = -span; x < span; x += 8 + rand() * 8) {
    stand(x, edge + 22 + rand() * 16);
  }
  return forest;
}

export function woodland(root: T.Group) {
  const rand = randomSequence(32819);
  const distant: number[][] = [];
  for (let i = 0; i < 1350; i++) {
    const x = (rand() - 0.5) * 218;
    const z = (rand() - 0.5) * 214 + 11;
    const d = border(x, z);
    const underSpires = Math.abs(x) < 43 && z < -52 && z > -105;
    if (d > 1 && d < 41 && !underSpires) {
      const height = 3.7 + rand() * 10.1;
      const besideMeadow =
        z > ravineStart - 4 && Math.abs(x) < valleyHalfWidth(z) + 5;
      const inPass = x > 64 && Math.abs(z - 20) < 14;
      if (!inPass && !besideMeadow && Math.abs(trackOffset(x, z)) > 6) {
        distant.push([x, z, height]);
      }
    }
  }
  distant.push(...hillsideTrees());
  const material = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    map: needleMap,
    alphaTest: 0.28,
  });
  root.add(distantRange());
  ravine(root);
  const winter = new T.Group();
  const crowns = new T.Group();
  root.add(winter, crowns);
  const choose = randomSequence(5774);
  const broadleaf = new Set(trees.filter(() => choose() < 0.61));
  nearbyTrees(
    root,
    trees.filter((tree) => !broadleaf.has(tree)),
  );
  nearbyTrees(winter, Array.from(broadleaf));
  const copses = new Map<number, number[][]>();
  function plant(x: number, z: number, height: number, y: number) {
    const cell = Math.floor((x + 107) / 72) + 6 * Math.floor((z + 96) / 72);
    const batch = copses.get(cell) ?? [];
    batch.push([x, z, height, y]);
    copses.set(cell, batch);
  }
  for (const [x, z, height] of broadleaf) {
    plant(x, z, height, elevation(x, z));
  }
  const tree = distantSpruce();
  const sectors = new Map<
    number,
    { matrix: T.Matrix4; tint: T.Color; winterOnly: boolean }[]
  >();
  const transform = new T.Object3D();
  const color = new T.Color();
  distant.forEach(([x, z, h]) => {
    if (x > 65 && Math.abs(z - 20) < 11) {
      return;
    }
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
    const deciduousLine = z > 118 ? 20 : 7;
    const winterOnly = base < deciduousLine && choose() < 0.19;
    // Leave the canopy around the new bridges intact. Reserve just
    // the space inside the buildings and behind their open arches.
    if (
      houseGalleries.some(({ via }) => {
        const outward = via.side * x;
        return (
          outward > bridgeStart - 1 && outward < 81 && Math.abs(z - via.z) < 6.6
        );
      })
    ) {
      return;
    }
    if (winterOnly) {
      plant(x, z, h, base - h * 0.1);
    }
    batch.push({
      matrix: transform.matrix.clone(),
      tint: color.clone(),
      winterOnly,
    });
    sectors.set(cell, batch);
  });
  const forest: { mesh: T.InstancedMesh; evergreens: number; total: number }[] =
    [];
  for (const entries of sectors.values()) {
    // Keep an evergreen prefix so the same buffer can draw either forest.
    entries.sort((a, b) => Number(a.winterOnly) - Number(b.winterOnly));
    const mesh = new T.InstancedMesh(tree, material, entries.length);
    for (const [i, { matrix, tint }] of entries.entries()) {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, tint);
    }
    mesh.computeBoundingSphere();
    root.add(mesh);
    const evergreens = entries.filter((entry) => !entry.winterOnly).length;
    forest.push({ mesh, evergreens, total: entries.length });
  }
  const paintCrowns = Array.from(copses.values(), (grove) =>
    plantGrove(crowns, grove, false),
  );
  return (season: Season) => {
    winter.visible = season === "winter";
    crowns.visible = !winter.visible;
    for (const { mesh, evergreens, total } of forest) {
      mesh.count = winter.visible ? total : evergreens;
    }
    if (season !== "winter") {
      for (const change of paintCrowns) {
        change(season);
      }
    }
  };
}
