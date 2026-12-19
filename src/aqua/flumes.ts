import * as T from "three";
import { inscription } from "../academic/gallery";
import {
  ball,
  bar,
  block,
  cylinder,
  group,
  mesh,
  painting,
  panel,
  ring,
  star,
  turn,
  type Point,
} from "../rooms/workshop";
import { slides, supports, type Slide } from "./plan";
import type { Enamel } from "./park";

// Cross-sections stay upright through the helix. Frenet frames can flip at
// inflection points and unexpectedly turn an open flume upside down.
function trough(parent: T.Group, slide: Slide, p: Enamel, foam: T.Material) {
  const { curve, color } = slide;
  const length = curve.getLength();
  const segments = Math.ceil(length * 3.4);
  const stripes = painting(256, 256, (pen) => {
    pen.fillStyle = new T.Color(color).getStyle();
    pen.fillRect(0, 0, 256, 256);
    pen.fillStyle = "#ffefd7";
    pen.fillRect(0, 6, 256, 13);
    pen.fillRect(0, 25, 256, 4);
    for (const x of [18, 232]) {
      pen.fillRect(x, 0, 6, 256);
    }
    pen.fillStyle = "#ffffff55";
    pen.fillRect(36, 0, 9, 256);
    pen.fillRect(211, 0, 9, 256);
  });
  const enamel = new T.MeshStandardMaterial({
    map: stripes,
    side: T.DoubleSide,
    roughness: 0.19,
    metalness: 0.13,
  });
  const axis = curve.getSpacedPoints(segments);
  const railLines = [-1, 1].map(() => [] as T.Vector3[]);
  const frames = axis.map((centre, i) => {
    const tangent = curve.getTangentAt(i / segments);
    const outward = new T.Vector3(-tangent.z, 0, tangent.x).normalize();
    const dip = T.MathUtils.smoothstep(centre.y, 0.12, 0.84);
    function profile(angle: number, lift: number) {
      const point = centre.clone().addScaledVector(outward, Math.sin(angle));
      point.y += 0.5 - Math.cos(angle) + lift - 0.8 * (1 - dip);
      return point;
    }
    railLines[0].push(profile(-1.63, 0));
    railLines[1].push(profile(1.63, 0));
    return profile;
  });
  function skin(width: number, lift: number, count: number, mat: T.Material) {
    const pos: number[] = [];
    const uv: number[] = [];
    const faces: number[] = [];
    for (const [i, profile] of frames.entries()) {
      for (let j = 0; j <= count; j++) {
        const angle = (j / count - 0.5) * 2 * width;
        const point = profile(angle, lift);
        pos.push(point.x, point.y, point.z);
        uv.push(j / count, (length * i) / (segments * 4.4));
        if (i > 0 && j > 0) {
          const d = i * (count + 1) + j;
          const b = d - count - 1;
          faces.push(b - 1, b, d, d, d - 1, b - 1);
        }
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    geo.setIndex(faces);
    geo.computeVertexNormals();
    mesh(parent, geo, mat, 0, 0, 0);
  }
  skin(1.63, 0, 16, enamel);
  skin(0.61, 0.041, 6, foam);
  for (const path of railLines) {
    mesh(
      parent,
      new T.TubeGeometry(
        new T.CatmullRomCurve3(path),
        segments,
        0.073,
        6,
        false,
      ),
      p.white,
      0,
      0,
      0,
    );
  }
}

function staircase(parent: T.Group, slide: Slide, p: Enamel) {
  const { height, landing, entry, curve, title } = slide;
  const run = landing - entry.z;
  const top = curve.points[0];
  const count = Math.ceil(height / 0.255);
  const rise = height / count;
  const step = run / count;
  const stair = group(parent, entry.x, 0, entry.z);
  panel(stair, p.shadow, 0, 0.019, run / 2, 4.6, run * 1.41).rotation.x =
    -turn / 4;
  for (const fraction of [0.39, 0.76]) {
    const support = height * fraction;
    bar(
      stair,
      p.navy,
      [0, 0, run * fraction],
      [0, support - 0.18, run * fraction],
      0.171,
    );
    for (const side of [-1, 1]) {
      bar(
        stair,
        p.navy,
        [0, support - 1.42, run * fraction],
        [1.04 * side, support - 0.11, run * fraction],
        0.099,
      );
    }
    cylinder(stair, p.gold, 0, 0.13, run * fraction, 0.3, 0.32, 0.26, 8);
  }
  const trim = new T.MeshStandardMaterial({
    color: slide.color,
    roughness: 0.39,
  });
  for (let i = 0; i < count; i++) {
    block(
      stair,
      p.white,
      0,
      (i + 0.5) * rise,
      (i + 0.5) * step,
      2.1,
      rise,
      step + 0.025,
    );
    block(
      stair,
      trim,
      0,
      (i + 1) * rise - 0.027,
      i * step - 0.012,
      2.14,
      0.053,
      0.059,
    );
  }
  for (const side of [-1, 1]) {
    const edge = side * 1.065;
    for (const lift of [-0.11, 0.57, 1.08]) {
      bar(
        stair,
        lift === 1.08 ? p.gold : p.navy,
        [edge, lift, 0],
        [edge, height + lift, run],
        lift < 0 ? 0.158 : 0.049,
      );
    }
    for (let i = 0; i < count; i += 4) {
      cylinder(
        stair,
        p.navy,
        edge,
        rise * i + 0.43,
        i * step,
        0.043,
        0.055,
        1.27,
        6,
      );
    }
    cylinder(stair, trim, edge, 2.96, 0.41, 0.08, 0.09, 5.94, 8);
    ball(stair, p.bulb, edge, 6.03, 0.41, 0.123);
  }
  const sign = inscription(title);
  block(stair, trim, 0, 5.63, 0.41, 3.74, 0.74, 0.14);
  panel(stair, sign, 0, 5.63, 0.324, 3.62, 0.63).rotation.y = Math.PI;
  panel(stair, sign, 0, 5.63, 0.495, 3.62, 0.63);
  const left = Math.min(entry.x, top.x) - 1.12;
  const right = Math.max(entry.x, top.x) + 1.12;
  const width = right - left;
  const landingX = (left + right) / 2;
  const lipX = landingX + Math.sign(top.x - entry.x) * 1.12;
  for (const [x, z, w, d] of [
    [landingX, landing + 1.24, width, 2.48],
    [lipX, landing - 0.65, width - 2.24, 1.3],
  ]) {
    block(parent, trim, x, height - 0.23, z, w, 0.4, d);
    block(parent, p.white, x, height - 0.04, z, w, 0.08, d);
  }
  const deck = group(parent, 0, height, landing);
  const back = 2.45;
  function rail(a: Point, b: Point) {
    const n = Math.ceil(Math.hypot(a[0] - b[0], a[2] - b[2]) / 0.89);
    for (let i = 0; i <= n; i++) {
      const x = T.MathUtils.lerp(a[0], b[0], i / n);
      const z = T.MathUtils.lerp(a[2], b[2], i / n);
      cylinder(deck, p.navy, x, 0.54, z, 0.045, 0.045, 1.08, 6);
    }
    for (const y of [0.52, 1.08]) {
      bar(
        deck,
        y > 1 ? p.gold : p.navy,
        [a[0], y, a[2]],
        [b[0], y, b[2]],
        0.064,
      );
    }
  }
  rail([left, 0, back], [right, 0, back]);
  rail([left, 0, top.x < entry.x ? -1.26 : 0], [left, 0, back]);
  rail([right, 0, top.x > entry.x ? -1.26 : 0], [right, 0, back]);
  const gap = top.x < entry.x ? 1 : -1;
  rail([top.x + gap * 1.06, 0, -1.26], [entry.x - gap * 1.05, 0, -1.26]);
}

export function flumes(parent: T.Group, p: Enamel) {
  const foamMap = painting(128, 256, (ctx) => {
    ctx.fillStyle = "#3cd9ff";
    ctx.fillRect(0, 0, 128, 256);
    for (let i = 0; i < 36; i++) {
      ctx.fillStyle = i % 3 ? "#d8ffff92" : "#ffffffeb";
      ctx.fillRect(
        (i * 33) % 126,
        (i * 67) % 232,
        1.7 + (i % 3),
        9 + (i % 7) * 4.5,
      );
    }
  });
  const foam = new T.MeshBasicMaterial({ map: foamMap, side: T.DoubleSide });
  for (const slide of slides) {
    trough(parent, slide, p, foam);
    staircase(parent, slide, p);
  }
  for (const { x, z, height } of supports) {
    panel(parent, p.shadow, x, 0.019, z, 2.46, 2.46).rotation.x = -turn / 4;
    cylinder(parent, p.navy, x, height / 2, z, 0.059, 0.27, height, 10);
    for (const y of [0.17, height - 0.92]) {
      cylinder(parent, p.gold, x, y, z, 0.37, 0.4, 0.37, 10);
    }
  }
  const centre = group(parent, 0, 0, 8.3);
  for (const [i, h] of [5.97, 10.87].entries()) {
    ring(centre, p.gold, 0, h, 0, 0.38, 0.098, true, 12);
    for (let j = 0; j < 4; j++) {
      const t = 0.082 + j * 0.25 + i * 0.014;
      const end = slides[1].curve.getPointAt(t * 0.35 + (1 - i) * 0.38);
      bar(
        centre,
        p.navy,
        [0, h - 1.6, 0],
        [end.x, end.y - 0.59, end.z - 8.3],
        0.112,
      );
    }
  }
  ball(centre, p.gold, 0, 16.01, 0, 0.4);
  for (const yaw of [0, turn / 4]) {
    star(centre, p.bulb, 0, 17.13, 0, 1.03).rotation.y = yaw;
  }
  return (time: number) => {
    foamMap.offset.y = -time * 1.2;
  };
}
