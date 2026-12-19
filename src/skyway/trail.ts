import * as T from "three";
import { mist } from "../art";
import type { Season } from "../calendar";
import type { Warm } from "../warmup";
import {
  bake,
  bar,
  block,
  cylinder,
  group,
  mesh,
  painting,
  panel,
  rng,
  type Point,
} from "../rooms/workshop";
import { farmSites, gates, roadAt } from "./road";

const timber = new T.MeshLambertMaterial({ color: 0x71372a });
const amber = new T.MeshLambertMaterial({ color: 0xcf8844 });
const iron = new T.MeshLambertMaterial({ color: 0x244058 });
const gravel = new T.MeshLambertMaterial({ color: 0xb6825c });
const rocks = new T.IcosahedronGeometry(1, 0);
const flame = new T.MeshBasicMaterial({ color: new T.Color(4.2, 2.45, 0.81) });

function earth() {
  const rand = rng(7318);
  const map = painting(384, 768, (ctx) => {
    const gradient = ctx.createLinearGradient(0, 0, 384, 0);
    for (const [offset, color] of [
      [0, "#a7784d"],
      [0.11, "#dead73"],
      [0.25, "#efc88b"],
      [0.49, "#d69d64"],
      [0.72, "#f1c48b"],
      [0.91, "#dead78"],
      [1, "#a6754d"],
    ] as const) {
      gradient.addColorStop(offset, color);
    }
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 384, 768);
    for (let i = 0; i < 12000; i++) {
      const x = 384 * rand();
      const y = 768 * rand();
      ctx.fillStyle = i % 2 ? "#a7643c32" : "#fff7c853";
      ctx.fillRect(x, y, 0.64 + rand() * 2.57, 0.84 + rand() * 4.79);
    }
    for (let i = 0; i < 334; i++) {
      const x =
        i % 3 === 0 ? 384 * rand() : i % 2 ? 384 - 44 * rand() : 44 * rand();
      const y = 768 * rand();
      const r = 1.2 + rand() ** 3 * 6.4;
      ctx.fillStyle = "#803d2f66";
      ctx.beginPath();
      ctx.ellipse(x, y + 0.74, r, r * 0.68, 0, 0, 2 * Math.PI);
      ctx.fill();
      ctx.fillStyle = i % 2 ? "#c68d64" : "#ffdea0";
      ctx.beginPath();
      ctx.ellipse(x, y - 0.7, r * 0.88, r * 0.48, 0, 0, 2 * Math.PI);
      ctx.fill();
    }
  });
  return new T.MeshLambertMaterial({
    map,
    polygonOffset: true,
    polygonOffsetUnits: -2,
    polygonOffsetFactor: -1,
  });
}

function planks() {
  const rand = rng(273);
  const map = painting(512, 512, (ctx) => {
    ctx.fillStyle = "#492625";
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 64) {
      ctx.fillStyle = ["#bf703d", "#a95938", "#bb6239", "#ca7f46"][
        Math.floor(rand() * 4)
      ];
      ctx.fillRect(0, y, 512, 61);
      ctx.fillStyle = "#efb15d";
      ctx.fillRect(0, y, 512, 2);
      for (let i = 0; i < 80; i++) {
        ctx.fillStyle = i % 2 ? "#ffc25a42" : "#62211b40";
        ctx.fillRect(
          512 * rand(),
          y + 3 + rand() * 55,
          7 + rand() ** 2 * 141,
          0.5 + rand() * 1.7,
        );
      }
      for (const x of [49, 463]) {
        ctx.fillStyle = "#522721";
        ctx.beginPath();
        ctx.arc(x, y + 32, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffcc77";
        ctx.fillRect(x - 2, y + 29, 4, 3);
      }
    }
  });
  return new T.MeshLambertMaterial({ map });
}

function signFace(left: string, right: string) {
  const map = painting(768, 320, (ctx) => {
    ctx.fillStyle = "#14344d";
    ctx.fillRect(0, 0, 768, 320);
    ctx.strokeStyle = "#f1b558";
    ctx.lineWidth = 7;
    ctx.strokeRect(7, 7, 754, 306);
    ctx.fillStyle = "#ecb355";
    ctx.fillRect(16, 157, 736, 5);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "bold 91px Georgia, serif";
    ctx.fillStyle = "#fff6d8";
    ctx.fillText(right, 328, 84, 571);
    ctx.fillText(left, 439, 241, 575);
    for (const [x, y, side] of [
      [684, 80, 1],
      [84, 240, -1],
    ]) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(side, 1);
      ctx.fillStyle = "#ffd571";
      ctx.fillRect(-53, -8, 75, 16);
      ctx.beginPath();
      ctx.moveTo(6, -35);
      ctx.lineTo(53, 0);
      ctx.lineTo(6, 35);
      ctx.fill();
      ctx.restore();
    }
  });
  return new T.MeshBasicMaterial({ map });
}

function trailSigns() {
  const towns = ["Замок", "Цветогорье", "Лунная Гавань"];
  return [0, 1].map((i) => [
    signFace(towns[i], towns[i + 1]),
    signFace(towns[i + 1], towns[i]),
  ]);
}

function trailPalette(signs = trailSigns()) {
  const glow = new T.PointsMaterial({
    map: mist,
    color: 0xffb643,
    size: 4.65,
    blending: T.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });
  return { dirt: earth(), deck: planks(), signs, glow };
}

type Palette = ReturnType<typeof trailPalette>;

function sample(x: number) {
  return { x, ...roadAt(x) };
}
type Sample = ReturnType<typeof sample>;

// Keep both edges at fixed Z offsets from the walking centre. Rotating
// rectangular planes around bends would open gaps on the steep crossings.
function surface(root: T.Group, p: Palette, row: Sample[], bridge: boolean) {
  const pavement: number[] = [];
  const sides: number[] = [];
  const uv: number[] = [];
  const tread: number[] = [];
  const edge: number[] = [];
  let length = 0;
  row.forEach(({ x, y, z }, i) => {
    if (i > 0) {
      const last = row[i - 1];
      length += Math.hypot(x - last.x, z - last.z);
      const n = 2 * i;
      tread.push(n - 2, n - 1, n, n, n - 1, n + 1);
      for (const side of [0, 2]) {
        const v = 4 * i + side;
        edge.push(v - 4, v - 3, v, v, v - 3, v + 1);
      }
    }
    pavement.push(x, y, z - 2, x, y, z + 2);
    uv.push(0, length / (bridge ? 3.44 : 8), 1, length / (bridge ? 3.44 : 8));
    const base = y - (bridge ? 0.34 : 1.04);
    const skirt = bridge ? 2 : 2.55;
    sides.push(
      x,
      base,
      z - skirt,
      x,
      y,
      z - 2,
      x,
      y,
      z + 2,
      x,
      base,
      z + skirt,
    );
  });

  function geometry(vertices: number[], indices: number[]) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    return g;
  }
  const top = geometry(pavement, tread);
  top.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  mesh(root, top, bridge ? p.deck : p.dirt, 0, 0, 0);
  const bank = geometry(sides, edge);
  bank.setAttribute(
    "uv",
    new T.BufferAttribute(new Float32Array((sides.length / 3) * 2), 2),
  );
  mesh(root, bank, bridge ? timber : gravel, 0, 0, 0);
}

function lantern(
  root: T.Group,
  lights: number[],
  x: number,
  y: number,
  z: number,
) {
  cylinder(root, iron, x, y + 0.09, z, 0.25, 0.15, 0.18, 6);
  cylinder(root, flame, x, y + 0.398, z, 0.204, 0.173, 0.45, 6);
  cylinder(root, iron, x, y + 0.751, z, 0.037, 0.32, 0.268, 6);
  cylinder(root, amber, x, y + 0.896, z, 0.04, 0.088, 0.121, 6);
  lights.push(x, y + 0.39, z);
}

function bridgeRails(root: T.Group, lights: number[], row: Sample[]) {
  const supports = [row[0]];
  let gap = 0;
  for (let i = 1; i < row.length; i++) {
    const a = row[i - 1];
    const b = row[i];
    gap += Math.hypot(b.x - a.x, b.z - a.z);
    const last = i === row.length - 1;
    if (gap >= 2.95 || last) {
      if (last && gap < 1.42 && supports.length > 1) {
        supports.pop();
      }
      supports.push(b);
      gap = 0;
    }
  }
  for (const side of [-1, 1]) {
    const offset = side * 1.94;
    const point = (s: Sample, y: number): Point => [s.x, s.y + y, s.z + offset];
    supports.forEach((current, i) => {
      const { x, y } = current;
      const z = current.z + offset;
      const high = i % 4 === 0 || i === supports.length - 1;
      const height = high ? 1.57 : 1.05;
      const top = y + height;
      block(root, timber, x, (top - 1) / 2, z, 0.21, top + 1, 0.21);
      block(root, amber, x, top, z, 0.27, 0.112, 0.27);
      block(root, iron, x, y + 0.13, z, 0.244, 0.16, 0.244);
      if (high) {
        lantern(root, lights, x, top, z);
      }
      if (i === 0) {
        return;
      }
      const previous = supports[i - 1];
      bar(root, amber, point(previous, 0.91), point(current, 0.91), 0.083);
      bar(root, timber, point(previous, 0.37), point(current, 0.37), 0.05);
      bar(root, timber, point(previous, -0.26), point(current, -0.26), 0.127);
      if (Math.min(y, previous.y) > 1.35) {
        bar(root, amber, point(previous, -0.34), point(current, -1.69), 0.092);
        bar(root, amber, point(previous, -1.69), point(current, -0.34), 0.092);
      }
    });
  }
}

function waymark(
  root: T.Group,
  lights: number[],
  p: Palette,
  x: number,
  side: number,
) {
  const { y, z } = roadAt(x);
  const post = group(root, x, y, z + side * 3.93);
  post.rotation.y = side * 0.97;
  block(post, timber, 0, 1.12, 0, 0.22, 4.59, 0.245);
  block(post, amber, 0, 3.33, 0, 0.33, 0.15, 0.33);
  block(post, timber, 0, 2.24, 0, 3.84, 1.68, 0.3);
  const labels = p.signs[x < gates.west.x ? 0 : 1];
  panel(post, labels[0], 0, 2.24, 0.156, 3.68, 1.54);
  panel(post, labels[1], 0, 2.24, -0.156, 3.68, 1.54).rotation.y = Math.PI;
  lantern(root, lights, x, y + 3.4, post.position.z);
}

function section(root: T.Group, from: number, to: number, p: Palette) {
  const lights: number[] = [];
  const rand = rng(from);
  let row: Sample[] = [sample(from)];
  const step = 0.5;
  for (let x = from; x < to; x += step) {
    const bridge = roadAt(x + step * 0.5).bridge;
    const end = sample(x + step);
    row.push(end);
    if (!bridge && rand() < 0.37) {
      const side = rand() < 0.5 ? -1 : 1;
      const size = 0.07 + rand() * 0.16;
      const stone = mesh(
        root,
        rocks,
        gravel,
        end.x,
        end.y,
        end.z + side * (1.68 + rand() * 0.34),
      );
      stone.scale.set(size, 0.38 * size, size * 0.68);
    }
    if (x + step === to || bridge !== roadAt(x + step * 1.5).bridge) {
      surface(root, p, row, bridge);
      if (bridge) {
        bridgeRails(root, lights, row);
      }
      row = [end];
    }
  }
  for (const [i, x] of [
    68, 188, 419, 612, 762, 936, 1068, 1136, 1263, 1404, 1622,
  ].entries()) {
    if (
      x < from ||
      x >= to ||
      roadAt(x).bridge ||
      farmSites.some((site) => Math.abs(site.x - x) < 41)
    ) {
      continue;
    }
    waymark(root, lights, p, x, i % 2 === 0 ? -1 : 1);
  }
  bake(root);
  if (lights.length > 0) {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.Float32BufferAttribute(lights, 3));
    root.add(new T.Points(geometry, p.glow));
  }
}

export function trail(scene: T.Scene, warm: Warm) {
  const root = new T.Group();
  root.name = "Тропа через фермы";
  root.visible = false;
  scene.add(root);
  const chunks: { from: number; to: number; model?: T.Group }[] = [];
  for (const [start, end] of [
    [48, gates.west.x],
    [gates.east.x, gates.harbour.x],
  ]) {
    let from = start;
    while (from < end) {
      let to = Math.min(end, from + 160);
      // A crossing has a single set of railings, even at a tile boundary.
      while (to < end && roadAt(to).bridge) {
        to++;
      }
      chunks.push({ from, to });
      from = to;
    }
  }
  let palette: Palette | undefined;
  function* approach(x: number): Generator<"building" | void> {
    if (!palette) {
      // Font rasterisation and the twelve thousand flecks on the path
      // would otherwise coincide with the start of the takeoff animation.
      const signs = trailSigns();
      yield "building";
      palette = trailPalette(signs);
    }
    for (const chunk of chunks) {
      if (!chunk.model && chunk.from - x < 385 && x - chunk.to < 385) {
        yield "building";
        chunk.model = group(root);
        section(chunk.model, chunk.from, chunk.to, palette);
      }
    }
    yield "building";
    // Enumerating the road geometry and linking its first programs costs
    // a full step. Later uploads can share a frame with the first field.
    const uploads = warm(root);
    if (!uploads.next().done) {
      yield "building";
      yield* uploads;
    }
  }
  let preparing: ReturnType<typeof approach> | undefined;
  let entry: number | undefined;
  return (
    x: number | undefined,
    season: Season,
    time: number,
    next?: number,
  ) => {
    if (x === undefined || x <= 10) {
      root.visible = false;
      if (next === undefined) {
        return false;
      }
      if (entry !== next) {
        entry = next;
        preparing = approach(next);
      }
      const step = preparing?.next();
      if (step?.done) {
        preparing = undefined;
      }
      // Uploads can overlap with construction of the nearby terrain.
      return step?.value === "building";
    }
    // A train can also drop the player at the far end of the road.
    // Only the sections in view are required for an instant arrival.
    root.visible = true;
    preparing = undefined;
    palette ??= trailPalette();
    palette.dirt.color.setHex(season === "winter" ? 0xe0efff : 0xffffff);
    palette.glow.opacity = 0.75 + 0.09 * Math.sin(time * 2.35);
    for (const chunk of chunks) {
      const visible = chunk.from - x < 385 && x - chunk.to < 385;
      if (visible && !chunk.model) {
        chunk.model = group(root);
        section(chunk.model, chunk.from, chunk.to, palette);
      }
      if (chunk.model) {
        chunk.model.visible = visible;
      }
    }
    return false;
  };
}
