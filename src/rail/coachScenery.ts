import * as T from "three";
import { tintWindow } from "../art";
import type { Season } from "../calendar";
import {
  bake,
  bar,
  block,
  cylinder,
  group,
  lit,
  mesh,
  painting,
  panel,
  rng,
  turn,
} from "../rooms/workshop";

// The mountains form one repeating panorama. The closer tree line and
// railway fence have real depth, so the view shifts as you walk past a window.
function mountainPass() {
  const rand = rng(153);
  const texture = painting(2048, 768, (ctx) => {
    const sky = ctx.createLinearGradient(0, 136, 0, 440);
    sky.addColorStop(0, "#282768");
    sky.addColorStop(0.39, "#9266bf");
    sky.addColorStop(0.68, "#ff94a0");
    sky.addColorStop(1, "#ffce85");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 2048, 768);
    for (let i = 0; i < 520; i++) {
      const size = rand() ** 3 * 2.7;
      ctx.fillStyle = i % 3 ? "#fffae3" : "#ffe983";
      ctx.fillRect(rand() * 2048, rand() * 300, size, size);
    }
    ctx.save();
    ctx.fillStyle = "#fff6bb";
    ctx.beginPath();
    ctx.arc(1013, 277, 49, 0, turn);
    ctx.shadowColor = "#ffdc8a";
    ctx.shadowBlur = 40;
    ctx.fill();
    ctx.restore();

    for (let layer = 0; layer < 3; layer++) {
      const peaks = 9 + layer * 6;
      for (let peak = 0; peak < peaks; peak++) {
        const x = (2048 * (peak + rand() * 0.5)) / peaks;
        const y = 228 + layer * 72 + rand() * 105;
        const span = 220 - layer * 37;
        for (const offset of [-2048, 0, 2048]) {
          if (x + offset < -span || x + offset > 2048 + span) continue;
          ctx.save();
          ctx.translate(x + offset, y);
          ctx.scale(span / 220, span / 220);
          ctx.fillStyle = ["#916d9f", "#6260a0", "#424b84"][layer];
          ctx.fill(
            new Path2D(
              "M-220 196L-87 73L-64 71L0 0L45 39L65 46L220 196V580H-220Z",
            ),
          );
          ctx.fillStyle = ["#785a9c", "#4e4c87", "#333965"][layer];
          ctx.fill(
            new Path2D("M0 0L45 39L65 46L220 196H-34L16 94L-10 75L9 50Z"),
          );
          if (layer < 2) {
            ctx.fillStyle = layer ? "#afa1d0" : "#ffdabb";
            ctx.fill(
              new Path2D(
                "M-87 73L-64 71L0 0L45 39L65 46L104 83L29 47L42 64L4 27L-18 50L-15 35L-39 62Z",
              ),
            );
          }
          ctx.restore();
        }
      }
    }
    // A village on the far bank, with little reflections in the lake.
    ctx.fillStyle = "#333961";
    ctx.fillRect(0, 449, 2048, 319);
    for (let i = 0; i < 78; i++) {
      const x = rand() * 1996;
      const roof = 401 + rand() * 48;
      const h = i % 8 ? 17 : 66;
      ctx.fillStyle = "#2e315c";
      ctx.fillRect(x, roof, 28, 65);
      ctx.beginPath();
      ctx.moveTo(x - 3, roof);
      ctx.lineTo(x + 14, roof - h);
      ctx.lineTo(x + 31, roof);
      ctx.fill();
      ctx.fillStyle = "#ffcc72";
      for (let j = 0; j < 3; j++) {
        ctx.fillRect(x + 4 + j * 8, roof + 4, 3, 7);
      }
    }
    const lake = ctx.createLinearGradient(0, 464, 0, 592);
    lake.addColorStop(0, "#a387bf");
    lake.addColorStop(1, "#36395e");
    ctx.fillStyle = lake;
    ctx.fillRect(0, 464, 2048, 304);
    for (let i = 0; i < 715; i++) {
      ctx.fillStyle = i % 4 ? "#40397245" : "#ffe8b367";
      ctx.fillRect(
        rand() * 2048,
        464 + rand() * 115,
        4 + rand() * 43,
        1 + rand() * 2,
      );
    }
  });
  texture.wrapT = T.ClampToEdgeWrapping;
  return new T.MeshBasicMaterial({ map: texture, fog: false });
}

// Shared irregular branch fringes keep the passing trees lightweight.
function boughs() {
  const shape = new T.ConeGeometry(1, 1, 16, 2, true);
  const position = shape.getAttribute("position");
  const colour = new T.BufferAttribute(new Float32Array(position.count * 3), 3);
  for (let i = 0; i < position.count; i++) {
    const u = i % 17;
    const inset = u % 2 === 1;
    const skirt = position.getY(i) < -0.4;
    const radius = skirt && inset ? 0.67 : 1;
    const sun = 0.67 + position.getX(i) * 0.25;
    const light = sun * (skirt ? (inset ? 0.32 : 0.92) : 1.57);
    colour.setXYZ(i, light, light, light * (skirt ? 1.28 : 1));
    position.setXYZ(
      i,
      position.getX(i) * radius,
      position.getY(i) + (skirt && inset ? 0.17 : 0),
      position.getZ(i) * radius,
    );
  }
  shape.setAttribute("color", colour);
  return shape;
}

function treeline() {
  const branches = boughs();
  const foliage = lit(0x537177, 1);
  foliage.vertexColors = true;
  const shadow = lit(0x343f5f, 1);
  const ground = lit(0x765573, 1);
  const trunk = lit(0x382d40, 1);
  const lamp = lit(0xffcc79, 2.4);
  const rand = rng(692);
  const span = 48;
  const tile = new T.Group();
  for (let i = 0; i < 29; i++) {
    const x = ((i + rand()) * span) / 29;
    const z = 8.5 + rand() * 5;
    const pine = group(tile, x, -2, z);
    pine.scale.setScalar(0.43 + rand() * 0.82);
    cylinder(pine, trunk, 0, 1.15, 0, 0.07, 0.16, 2.3, 6);
    for (let tier = 0; tier < 3; tier++) {
      const y = 2.2 + 0.93 * tier;
      const r = 1.04 - 0.18 * tier;
      cylinder(pine, shadow, 0, y, 0, 0, r, 2.78, 8);
      const crown = mesh(pine, branches, foliage, 0, y + 0.13, 0);
      crown.scale.set(r * 1.117, 2.77, r * 1.117);
      crown.rotation.y = tier * 0.29;
    }
  }
  block(tile, ground, span / 2, -2.16, 9.3, span, 0.35, 9);
  for (let i = 0; i < 16; i++) {
    const x = i * 3;
    block(tile, trunk, x, -0.87, 6, 0.14, 2.3, 0.15);
    if (i % 4 === 0) {
      bar(tile, trunk, [x, 0, 6], [x, 2.82, 6], 0.07);
      cylinder(tile, trunk, x, 2.83, 6, 0.27, 0.15, 0.12, 6);
      cylinder(tile, lamp, x, 3.09, 6, 0.25, 0.17, 0.42, 6);
      cylinder(tile, trunk, x, 3.41, 6, 0.04, 0.34, 0.23, 6);
    }
  }
  for (const height of [-0.06, -0.47]) {
    block(tile, trunk, span / 2, height, 6, span, 0.095, 0.12);
  }
  bake(tile);
  const colours = {
    autumn: [0xe48742, 0x74324b, 0x945948],
    winter: [0xe8ecff, 0x445583, 0xcacff0],
    spring: [0xa0cc69, 0x28726f, 0x87a86c],
    summer: [0x459373, 0x24455c, 0x497e67],
  };
  const night = new T.Color(0x6379b6);
  const light = new T.Color();
  function tint(season: Season, darkness: number) {
    const [needles, shade, meadow] = colours[season];
    light.setHex(0xffffff).lerp(night, darkness);
    foliage.color.setHex(needles).multiply(light);
    shadow.color.setHex(shade).multiply(light);
    ground.color.setHex(meadow).multiply(light);
  }
  return { tile, span, tint };
}

export function countryside(root: T.Group) {
  const horizon = mountainPass();
  const trees = treeline();
  const moving = group(root);
  for (const side of [-1, 1]) {
    const face = panel(root, horizon, 0, 1.7, side * 21, 224, 84);
    if (side === 1) {
      face.rotation.y = Math.PI;
      face.scale.x *= -1;
    }
    const row = group(moving);
    row.scale.z = side;
    for (const offset of [-1, 0, 1]) {
      const copy = trees.tile.clone();
      copy.position.x = offset * trees.span;
      row.add(copy);
    }
  }
  horizon.map!.repeat.set(4, 4);
  horizon.map!.offset.y = -1.5;
  let previous: number | undefined;
  let lastSeason: Season | undefined;
  let lastDarkness = -1;
  return (time: number, motion: number, season: Season, darkness: number) => {
    if (season !== lastSeason || darkness !== lastDarkness) {
      trees.tint(season, darkness);
      tintWindow(horizon, darkness);
      lastSeason = season;
      lastDarkness = darkness;
    }
    const dt = T.MathUtils.clamp(time - (previous ?? time), 0, 0.125);
    previous = time;
    const distance = dt * motion * 8.6;
    moving.position.x = (moving.position.x - distance) % trees.span;
    horizon.map!.offset.x = (horizon.map!.offset.x + distance / 255) % 1;
  };
}
