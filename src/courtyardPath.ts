import * as T from "three";
import { paint, randomSequence, tau } from "./art";
import type { GrowingSeason } from "./courtyardTrees";

// The paths form a T between the south gate, both towers and the stairs.
export function distanceToPath(x: number, z: number) {
  const approach = Math.max(Math.abs(x) - 3.64, -z - 0.39);
  const crossing = Math.abs(z - 1.5) - 1.4;
  return Math.min(approach, crossing);
}

function compass(ctx: CanvasRenderingContext2D) {
  ctx.save();
  ctx.translate(0, 3.23);
  for (const [radius, color] of [
    [2.41, "#4e3546"],
    [2.34, "#e5ba86"],
    [2.28, "#524866"],
    [1.99, "#ddaa6f"],
    [1.95, "#887989"],
  ] as const) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, tau);
    ctx.fill();
  }
  ctx.strokeStyle = "#b59885";
  ctx.lineWidth = 0.04;
  ctx.beginPath();
  ctx.arc(0, 0, 1.38, 0, tau);
  ctx.stroke();
  for (let i = 0; i < 64; i++) {
    ctx.rotate(tau / 64);
    ctx.fillStyle = "#e7bf81";
    if (i % 8) {
      ctx.fillRect(-0.02, 2.08, 0.04, i % 4 ? 0.07 : 0.15);
      continue;
    }
    ctx.beginPath();
    ctx.arc(0, 2.13, 0.083, 0, tau);
    ctx.fill();
    for (const sign of [-1, 1]) {
      ctx.fillStyle = sign === 1 ? "#ffe4a3" : "#b2764c";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0.27 * sign, 0.616);
      ctx.lineTo(0, i % 16 ? 1.43 : 1.9);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

function avenue(ctx: CanvasRenderingContext2D, width: number, length: number) {
  const rand = randomSequence(10761);
  const cap = width / 2;
  const band = 0.375;
  const span = (width - 0.82) / Math.round((width - 0.82) / 0.57);
  ctx.fillStyle = "#574b55";
  ctx.fillRect(-cap, 0, width, length);
  for (let row = 0; row * band < length; row++) {
    const z = band * row;
    let x = -cap + 0.41;
    const edge = cap - 0.41;
    while (x < edge - 0.02) {
      const first = x < -cap + 0.42;
      const offset = first && row % 2 ? 0.49 : 1;
      const w = Math.min(edge - x, span * (offset + rand() * 0.18 - 0.09));
      const size = edge - x - w < 0.26 ? edge - x : w;
      const tint = Math.floor(rand() * 17);
      const gradient = ctx.createLinearGradient(0, z, 0, z + band);
      gradient.addColorStop(0, "#e7cec2");
      gradient.addColorStop(0.16, `hsl(${251 + tint * 4}, 9%, ${56 + tint}%)`);
      gradient.addColorStop(0.86, `hsl(279, 9%, ${47 + tint}%)`);
      gradient.addColorStop(1, "#71606b");
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.roundRect(
        x + 0.011,
        z + 0.012,
        size - 0.02,
        band - 0.024,
        0.048 + rand() * 0.035,
      );
      ctx.fill();
      x += size;
    }
    for (const sign of [-1, 1]) {
      const center = sign * (cap - 0.186);
      ctx.beginPath();
      ctx.roundRect(center - 0.17, z + 0.008, 0.34, band - 0.016, 0.046);
      ctx.fillStyle = row % 2 ? "#645976" : "#766581";
      ctx.fill();
      ctx.fillStyle = "#ebbd82";
      ctx.fillRect(center - 0.021, z, 0.042, band);
      if (row % 4 === 1) {
        ctx.save();
        ctx.translate(center, z + band / 2);
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(-0.068, -0.068, 0.136, 0.136);
        ctx.restore();
      }
    }
  }
}

function groundMap() {
  const rand = randomSequence(5233);
  const grain = paint(256, (ctx) => {
    const pixels = ctx.createImageData(256, 256);
    for (let i = 0; i < pixels.data.length; i += 4) {
      const intensity = (rand() + rand()) * 127;
      pixels.data.fill(intensity, i, i + 3);
      pixels.data[i + 3] = 255;
    }
    ctx.putImageData(pixels, 0, 0);
  });
  const draw = (ctx: CanvasRenderingContext2D) => {
    ctx.fillStyle = "#bab5ab";
    ctx.fillRect(0, 0, 2048, 2048);
    ctx.save();
    ctx.scale(2048 / 32, 2048 / 38);
    ctx.translate(16, 19);
    for (let i = 0; i < 1560; i++) {
      const x = rand() * 32 - 16;
      const z = rand() * 32 - 12;
      const r = 0.21 + rand() * 1.67;
      const grad = ctx.createRadialGradient(x, z, 0, x, z, r);
      grad.addColorStop(0, i % 2 ? "#412a2362" : "#fff3c24c");
      grad.addColorStop(1, "#21182700");
      ctx.fillStyle = grad;
      ctx.fillRect(x - r, z - r, r * 2, r * 2);
    }
    for (let i = 0; i < 13000; i++) {
      ctx.fillStyle = i % 3 ? "#54442e44" : "#f5ed9b69";
      ctx.fillRect(
        29 * rand() - 14.5,
        30 * rand() - 11.5,
        0.04 + rand() * 0.083,
        0.036,
      );
    }
    ctx.save();
    ctx.translate(-16, 1.5);
    ctx.rotate(-Math.PI / 2);
    avenue(ctx, 2.8, 32);
    ctx.restore();
    ctx.save();
    ctx.translate(0, -0.39);
    avenue(ctx, 7.28, 19.5);
    ctx.restore();
    compass(ctx);
    for (let i = 0; i < 800; i++) {
      const x = rand() * 30 - 15;
      const z = rand() * 29 - 10;
      const r = rand() * 1.7 + 0.3;
      const stain = ctx.createRadialGradient(x, z, 0, x, z, r);
      stain.addColorStop(0, i % 2 ? "#58304733" : "#ffeab837");
      stain.addColorStop(1, "#ffcb7600");
      ctx.fillStyle = stain;
      ctx.fillRect(x - r, z - r, r * 2, r * 2);
    }
    ctx.restore();
    ctx.globalCompositeOperation = "overlay";
    ctx.globalAlpha = 0.32;
    ctx.fillStyle = ctx.createPattern(grain.image, "repeat")!;
    ctx.fillRect(0, 0, 2048, 2048);
  };
  const map = paint(2048, draw, "courtyard");
  map.anisotropy = 8;
  return map;
}

const earth = {
  autumn: 0xc49953,
  spring: 0x94bd5d,
  summer: 0x73ac4b,
};

export function plantLawn(root: T.Group) {
  const geometry = new T.PlaneGeometry(32, 38, 88, 102);
  geometry.rotateX(-Math.PI / 2);
  const material = new T.MeshStandardMaterial({
    bumpScale: 0.074,
    roughness: 0.64,
    vertexColors: true,
  });
  const floor = new T.Mesh(geometry, material);
  floor.position.y = -0.008;
  floor.receiveShadow = true;
  root.add(floor);
  const pos = geometry.attributes.position;
  const colors = new T.Float32BufferAttribute(
    new Float32Array(pos.count * 3),
    3,
  );
  geometry.setAttribute("color", colors);
  return (season: GrowingSeason) => {
    material.map ??= groundMap();
    material.bumpMap = material.map;
    const grass = new T.Color(earth[season]);
    const tint = new T.Color();
    for (let i = 0; i < pos.count; i++) {
      const d = distanceToPath(pos.getX(i), pos.getZ(i));
      tint.setScalar(1).lerp(grass, T.MathUtils.smoothstep(d, -0.16, 0.29));
      colors.setXYZ(i, tint.r, tint.g, tint.b);
    }
    colors.needsUpdate = true;
  };
}
