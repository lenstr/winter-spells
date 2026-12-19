import * as T from "three";
import type { Season } from "../calendar";
import { lit, painting, radial, rng, surface, turn } from "./workshop";

function grain(slate = false) {
  const rand = rng(73);
  return painting(512, 256, (ctx) => {
    ctx.fillStyle = slate ? "#646486" : "#935032";
    ctx.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 510; i++) {
      const y = rand() * 280 - 12;
      const scale = 1 + rand() * 2.2;
      ctx.beginPath();
      for (let x = 0; x <= 512; x += 8) {
        const knot = Math.exp(-((x - 330) ** 2 + (y - 130) ** 2) * 0.0007);
        const offset =
          Math.sin(x / 46 + y / 33) * scale +
          Math.sin(y / 15 + x / 75) * 6 +
          knot * (y - 130) * 3;
        ctx.lineTo(x, y + offset);
      }
      ctx.strokeStyle = rand() < 0.45 ? "#ffdfb420" : "#1d101930";
      ctx.lineWidth = rand() ** 3 * 3 + 0.6;
      ctx.stroke();
    }
    for (let i = 0; i < 15000; i++) {
      ctx.fillStyle = rand() < 0.5 ? "#fff1c614" : "#160d201a";
      ctx.fillRect(rand() * 512, rand() * 256, rand() * 3 + 1, 1);
    }
  });
}

function stoneBlocks() {
  const rand = rng(115);
  return painting(512, 512, (ctx) => {
    ctx.fillStyle = "#615366";
    ctx.fillRect(0, 0, 512, 512);
    for (let row = 0; row < 6; row++) {
      for (let col = -1; col < 3; col++) {
        const x = ((col + 0.5 * (row % 2)) * 512) / 3;
        const y = (row * 512) / 6;
        ctx.fillStyle = ["#978897", "#918193", "#96848e", "#998a95"][
          Math.floor(rand() * 4)
        ];
        ctx.beginPath();
        ctx.roundRect(x + 1.5, y + 1.5, 512 / 3 - 3, 512 / 6 - 3, 6);
        ctx.fill();
        ctx.fillStyle = "#e9d2c254";
        ctx.fillRect(x + 6, y + 2, 512 / 3 - 12, 3);
      }
    }
    for (let i = 0; i < 16500; i++) {
      const radius = rand() ** 9 * 13 + 1;
      ctx.fillStyle = rand() < 0.5 ? "#48335114" : "#ffe6c511";
      ctx.beginPath();
      ctx.arc(rand() * 512, rand() * 512, radius, 0, turn);
      ctx.fill();
    }
  });
}

function compass(
  ctx: CanvasRenderingContext2D,
  radius: number,
  bells: boolean,
) {
  ctx.save();
  ctx.scale(radius / 300, radius / 300);
  const gold = ctx.createLinearGradient(-260, -250, 250, 300);
  gold.addColorStop(0, "#ca8136");
  gold.addColorStop(0.35, "#fff3b6");
  gold.addColorStop(0.63, "#eeb054");
  gold.addColorStop(1, "#965329");
  ctx.strokeStyle = gold;
  function circle(size: number, line: number) {
    ctx.beginPath();
    ctx.arc(0, 0, size, 0, turn);
    ctx.lineWidth = line;
    ctx.stroke();
  }
  ctx.fillStyle = bells ? "#3a234582" : "#12173d88";
  ctx.beginPath();
  ctx.arc(0, 0, 300, 0, turn);
  ctx.fill();
  circle(300, 6);
  circle(288, 2);
  circle(252, 3);
  circle(244, 1.5);
  circle(100, 2);
  circle(62, 1);
  for (let i = 0; i < 96; i++) {
    ctx.rotate(turn / 96);
    ctx.fillStyle = gold;
    if (i % 8 === 0) {
      ctx.beginPath();
      ctx.moveTo(0, 284);
      ctx.lineTo(-8, 270);
      ctx.lineTo(0, 255);
      ctx.lineTo(8, 270);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillRect(-1, 260, 2, i % 4 === 0 ? 20 : 10);
    }
  }
  for (let i = 0; i < 16; i++) {
    ctx.rotate(turn / 16);
    const r = i % 2 === 0 ? 239 : 152;
    for (const half of [-1, 1]) {
      ctx.fillStyle = half === 1 ? gold : "#b77032";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(half * 13, 63);
      ctx.lineTo(0, r);
      ctx.fill();
    }
  }
  circle(18, 4);
  ctx.restore();
}

// Soft, broken highlights in the varnish follow the direction of each floorboard.
function reflectedLight(ctx: CanvasRenderingContext2D, bells: boolean) {
  const rand = rng(113);
  const patches = bells
    ? [
        [-487, -318, 0.27],
        [487, -318, 0.27],
        [0, -158, 0.24],
      ]
    : [
        [-563, -178, 0.25],
        [563, -178, 0.25],
        [0, 127, 0.44],
      ];
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  for (const [x, y, intensity] of patches) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(0.39, 1);
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 376);
    gradient.addColorStop(0, "#ffab3a");
    gradient.addColorStop(0.62, "#e44b1a94");
    gradient.addColorStop(1, "#e4220400");
    ctx.fillStyle = gradient;
    ctx.globalAlpha = intensity;
    ctx.fillRect(-376, -376, 752, 752);
    for (let i = 0; i < 870; i++) {
      const row = (rand() - 0.5) * 632;
      const d = (rand() + rand() - 1) * (246 - 0.31 * Math.abs(row));
      ctx.globalAlpha = rand() * intensity * (1 - Math.abs(row) / 316);
      ctx.fillRect(d - 28, row, rand() * 58 + 1, rand() * 5 + 0.6);
    }
    ctx.restore();
  }
  ctx.restore();
}

export function flooring(bells: boolean) {
  const draw = (ctx: CanvasRenderingContext2D) => {
    const plank = grain(!bells);
    const rand = rng(56723);
    ctx.translate(1024, 1024);
    ctx.fillStyle = "#140f21";
    ctx.fillRect(-1024, -1024, 2048, 2048);
    ctx.save();
    if (!bells) {
      ctx.rotate(Math.PI * 0.25);
    }
    for (let j = -33; j <= 33; j++) {
      for (let i = -6; i < 6; i++) {
        const x = 296 * i + (j % 3) * 98;
        const y = 46 * j;
        ctx.drawImage(
          plank.image as HTMLCanvasElement,
          0,
          rand() * 114,
          512,
          142,
          x + 0.7,
          y + 0.65,
          295,
          44.7,
        );
        ctx.fillStyle = "rgba(13,10,26," + rand() * 0.22 + ")";
        ctx.fillRect(x, y, 296, 46);
        ctx.fillStyle = "#ffcba638";
        ctx.fillRect(x + 2, y, 292, 1.5);
        ctx.fillStyle = "#180c223d";
        ctx.fillRect(x + 2, y + 43, 293, 2.4);
      }
    }
    ctx.restore();
    const shading = ctx.createRadialGradient(0, 0, 440, 0, 0, 980);
    shading.addColorStop(0, "#16102100");
    shading.addColorStop(1, "#100918d0");
    ctx.fillStyle = shading;
    ctx.fillRect(-1024, -1024, 2048, 2048);
    ctx.strokeStyle = "#f1b356";
    for (const r of [612, 630, 818, 842]) {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, turn);
      ctx.lineWidth = r % 10 === 0 ? 5 : 2;
      ctx.stroke();
    }
    for (let i = 0; i < 12; i++) {
      ctx.save();
      ctx.rotate((i * turn) / 12);
      ctx.translate(0, 723);
      compass(ctx, 88, bells);
      ctx.restore();
    }
    reflectedLight(ctx, bells);
    ctx.translate(0, bells ? 132 : -307);
    compass(ctx, bells ? 304 : 370, bells);
    if (bells) {
      ctx.fillStyle = "#ffe0a6";
      for (let i = 0; i < 6900; i++) {
        const a = turn * rand();
        const r = (rand() < 0.5 ? 300 : 252) + (rand() + rand() - 1) * 21;
        ctx.globalAlpha = 0.16 + rand() * 0.79;
        ctx.fillRect(r * Math.cos(a), r * Math.sin(a), 1.85, 1.85);
      }
    }
  };
  const map = painting(2048, 2048, draw, bells ? "bell-floor" : "star-floor");
  const result = new T.MeshStandardMaterial({
    map,
    bumpMap: map,
    bumpScale: 0.024,
    color: bells ? 0xf9e4dc : 0xbcb8ee,
    metalness: bells ? 0.07 : 0.18,
    roughness: bells ? 0.52 : 0.405,
  });
  return result;
}

// The static room builder groups meshes by material. Give festive
// decorations separate surfaces so books and instruments stay in place.
function winterTrim(color: number, metalness = 0, roughness = 0.6) {
  const material = surface(color, metalness, roughness);
  material.userData.snowCover = true;
  return material;
}

function vineTint(colors: Record<Exclude<Season, "winter">, number>) {
  const material = surface(colors.autumn);
  material.userData.vineTint = colors;
  return material;
}

// The same wood and masonry appear in both towers and every classroom.
// Only materials and their seasonal tints are local to each room.
function makeRoomMaps() {
  const timber = grain();
  const stone = stoneBlocks();
  stone.repeat.set(1, 1.75);
  const upright = timber.clone();
  upright.rotation = Math.PI / 2;
  upright.repeat.set(1, 3);
  return { timber, stone, upright };
}

let roomMaps: ReturnType<typeof makeRoomMaps> | undefined;

export function palette() {
  const { timber, stone, upright } = (roomMaps ??= makeRoomMaps());
  const gold = surface(0xf6b04a, 0.7, 0.23);
  gold.emissive.set(0x381500);
  const brass = surface(0xc26321, 0.69, 0.34);
  brass.emissive.set(0x1d0803);
  const midnight = surface(0x212849, 0.25, 0.4);
  const wood = new T.MeshStandardMaterial({
    map: timber,
    color: 0xbd8b77,
    bumpMap: timber,
    bumpScale: 0.024,
    roughness: 0.55,
  });
  const beams = new T.MeshStandardMaterial({
    map: upright,
    color: 0xe6bf98,
    bumpMap: upright,
    bumpScale: 0.024,
    roughness: 0.55,
  });
  const snow = surface(0xfffaff);
  snow.userData.snowCover = true;
  return {
    gold,
    brass,
    midnight,
    wood,
    beams,
    stone: new T.MeshStandardMaterial({
      map: stone,
      bumpMap: stone,
      bumpScale: 0.03,
    }),
    stoneTrim: surface(0x9b8398),
    dark: surface(0x321920, 0.18, 0.48),
    iron: surface(0x37283a, 0.55, 0.4),
    ribbon: surface(0x9f0814, 0.21, 0.38),
    green: surface(0x0d433a),
    festive: winterTrim(0x9f0814, 0.21, 0.38),
    spruce: winterTrim(0x0d433a),
    pine: winterTrim(0x24654c),
    leaf: vineTint({ autumn: 0xc65318, spring: 0x45872f, summer: 0x226438 }),
    tip: vineTint({ autumn: 0xf0a320, spring: 0x96bf47, summer: 0x7bb537 }),
    petal: vineTint({ autumn: 0xe84c15, spring: 0xe94e8a, summer: 0xe88e05 }),
    rim: vineTint({ autumn: 0xffc239, spring: 0xffd0e1, summer: 0xffdf46 }),
    wax: surface(0xffd798),
    light: lit(0xffcc66, 3.8),
    bulb: lit(0xffefa8, 6),
    glow: radial(0xff8726, 0.57),
    shade: radial(0x150d23, 0.86, true),
    snow,
  };
}
export type Palette = ReturnType<typeof palette>;
