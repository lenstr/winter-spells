import type { CanvasTexture } from "three";
import { painting, rng } from "../rooms/workshop";

type Brush = CanvasRenderingContext2D;

function flagstone(
  ctx: Brush,
  random: () => number,
  x: number,
  y: number,
  width: number,
  height: number,
  winter: boolean,
  border: boolean,
) {
  const tones = winter
    ? ["#b2b7c9", "#c5c6cf", "#a9aec9", "#cfc7c8", "#b8b1c0"]
    : ["#b09991", "#bbaca4", "#bf9f88", "#c9ab91", "#a89899"];
  const face = tones[Math.floor(random() * tones.length)];
  const tint = ctx.createLinearGradient(x, y, x + width * 0.09, y + height);
  tint.addColorStop(0, winter ? "#f5f8ff" : "#f6d5aa");
  tint.addColorStop(0.13, face);
  tint.addColorStop(0.7, face);
  tint.addColorStop(0.94, winter ? "#888aa0" : "#8a6e68");
  tint.addColorStop(1, winter ? "#686882" : "#664f56");
  const inset = 1.15 + random() * 0.9;
  const radius = 4 + random() * 5;
  ctx.beginPath();
  ctx.roundRect(x + inset, y + 1.2, width - 2 * inset, height - 2.8, [
    radius,
    radius * 1.24,
    radius * 0.73,
    radius,
  ]);
  ctx.fillStyle = tint;
  ctx.fill();
  if (border) {
    ctx.fillStyle = winter ? "#52578366" : "#51355675";
    ctx.fill();
  }
  ctx.strokeStyle = winter ? "#e1eaff8f" : "#fed6a674";
  ctx.lineWidth = 0.93;
  ctx.stroke();
}

function inlay(ctx: Brush, x: number, y: number, size: number, gem: boolean) {
  ctx.fillStyle = "#5b3c4d";
  ctx.fillRect(x - 2.4, y, 4.8, size);
  ctx.fillStyle = "#e3ae67";
  ctx.fillRect(x - 1.5, y, 3, size);
  if (!gem) {
    return;
  }
  ctx.save();
  ctx.translate(x, y + size / 2);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = "#71505a";
  ctx.fillRect(-8, -8, 16, 16);
  ctx.fillStyle = "#ffda88";
  ctx.fillRect(-6, -6, 12, 12);
  ctx.fillStyle = "#975548";
  ctx.fillRect(-2, -2, 4, 4);
  ctx.restore();
}

function weather(ctx: Brush, random: () => number, winter: boolean) {
  for (let i = 0; i < 104; i++) {
    const x = random() * 512;
    const y = random() * 1024;
    const radius = 20 + random() * 61;
    const stain = ctx.createRadialGradient(x, y, 0, x, y, radius);
    stain.addColorStop(0, i % 2 ? "#53233a38" : "#fff3c13f");
    stain.addColorStop(1, "#9d726300");
    ctx.fillStyle = stain;
    ctx.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);
  }
  if (winter) {
    const snow = ctx.createLinearGradient(0, 0, 512, 0);
    for (const pos of [0, 1]) {
      snow.addColorStop(pos, "#f5faffed");
    }
    for (const pos of [0.19, 0.81]) {
      snow.addColorStop(pos, "#e1ebff18");
    }
    ctx.fillStyle = snow;
    ctx.fillRect(0, 0, 512, 1024);
  }
  for (let i = 0; i < 7200; i++) {
    ctx.fillStyle = i % 2 ? "#fff3db4b" : "#33253837";
    ctx.fillRect(512 * random(), 1024 * random(), 1 + 3 * random(), 1.6);
  }
}

// A panel spans four metres across the road and eight along it. Repeat
// along V only. The cold and warm maps are shared by all trails and views.
const maps = new Map<boolean, CanvasTexture>();
export function paving(winter: boolean) {
  const cached = maps.get(winter);
  if (cached) {
    return cached;
  }
  const map = painting(
    512,
    1024,
    (ctx) => {
      const random = rng(7318);
      ctx.fillStyle = winter ? "#75758a" : "#675055";
      ctx.fillRect(0, 0, 512, 1024);
      const depth = 1024 / 18;
      const border = 43;
      const edge = 512 - border;
      for (let row = 0; row < 18; row++) {
        const y = row * depth;
        let x = border;
        while (x < edge) {
          const half = x === border && row % 2 === 1;
          const span = (half ? 40 : 72) + random() * 24;
          const width = edge - x - span < 36 ? edge - x : span;
          flagstone(ctx, random, x, y, width, depth, winter, false);
          x += width;
        }
        for (const left of [0, edge]) {
          flagstone(ctx, random, left, y, border, depth, winter, true);
          inlay(ctx, left + border / 2, y, depth, row % 3 === 1);
        }
      }
      weather(ctx, random, winter);
    },
    winter ? "snowy-paving" : "country-paving",
  );
  map.anisotropy = 8;
  maps.set(winter, map);
  return map;
}
