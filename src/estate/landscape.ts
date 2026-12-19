import * as T from "three";
import {
  beyondRail,
  shoreline,
  southMeadow,
  trackOffset,
  valleyHalfWidth,
} from "../land";
import { nearbyTrees, needleMap } from "./spruce";
import { distantRange } from "./ridges";
import { paint, randomSequence, tau } from "../art";
import type { Season } from "../calendar";
import { plantGrove } from "../courtyardTrees";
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
const terrainDepth = terrainWidth + beyondRail;
const mapPixels = 2048;
const mapDepth = mapWidth + beyondRail;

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

function groundMap(season: Season) {
  const rand = randomSequence(49713);
  const winter = season === "winter";
  const palette = fieldPalette[season];
  const texture = paint(mapPixels, (ctx) => {
    ctx.canvas.height = Math.round((mapPixels * mapDepth) / mapWidth);
    ctx.fillStyle = palette.grass;
    ctx.fillRect(0, 0, mapPixels, ctx.canvas.height);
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
        i % 2 ? palette.shade : palette.light,
      );
    }
    // Continue the meadow under the arches without moving any of the roads.
    const extra = randomSequence(57294);
    for (let i = 0; i < 1450; i++) {
      const x = extra() * mapWidth - mapWidth / 2;
      const z = 88 + extra() * (beyondRail + 9);
      wash(
        x,
        z,
        2 + extra() * 6,
        0.6 + extra() * 4,
        i % 2 ? palette.shade : palette.light,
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
  // The added terrain is entirely south of the painted roads. Anchor the
  // northern edge of the map so the paths still meet the castle gates.
  texture.repeat.set(terrainWidth / mapWidth, terrainDepth / mapDepth);
  texture.offset.set(
    (1 - texture.repeat.x) / 2,
    (mapWidth - terrainWidth) / (2 * mapDepth),
  );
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

export function terrain() {
  const step = 43;
  const columns = 6 * step;
  const rows = 8 * step;
  const field = new T.PlaneGeometry(terrainWidth, terrainDepth, columns, rows);
  field.rotateX(-Math.PI / 2);
  field.translate(0, 0, 11 + beyondRail / 2);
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
      tint.multiplyScalar(
        1 + strength * (0.13 * wash + 0.09 * shade + 0.065 * grain),
      );
    }
    colors.setXYZ(i, tint.r, tint.g, tint.b);
  }
  field.setAttribute("color", colors);
  field.computeVertexNormals();
  const surface = new T.MeshStandardMaterial({
    map: groundMap("autumn"),
    vertexColors: true,
    bumpMap: frost(),
    bumpScale: 0.022,
    roughness: 0.76,
  });
  surface.userData.snowField = true;
  // Share the vertex data and normals at tile seams. Separate index ranges
  // allow both the main view and the water pass to skip invisible mountains.
  const chunks = new T.Group();
  const point = new T.Vector3();
  for (let row = 0; row < rows; row += step) {
    for (let column = 0; column < columns; column += step) {
      const shape = new T.BufferGeometry();
      for (const [name, attribute] of Object.entries(field.attributes)) {
        shape.setAttribute(name, attribute);
      }
      const faces: number[] = [];
      const bounds = new T.Box3();
      for (let j = 0; j <= step; j++) {
        for (let i = 0; i <= step; i++) {
          const index = (row + j) * (columns + 1) + column + i;
          bounds.expandByPoint(point.fromBufferAttribute(positions, index));
          if (i < step && j < step) {
            const next = index + columns + 1;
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
  let current: Season = "autumn";
  function setSeason(season: Season) {
    if (season !== current) {
      const previous = surface.map;
      surface.map = groundMap(season);
      previous?.dispose();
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
      const besideMeadow =
        z > southMeadow - 4 && Math.abs(x) < valleyHalfWidth(z) + 5;
      if (!besideMeadow && Math.abs(trackOffset(x, z)) > 6) {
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
    const cell = Math.floor((x + 107) / 72) + 4 * Math.floor((z + 96) / 72);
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
    const winterOnly = base < 7 && choose() < 0.19;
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
