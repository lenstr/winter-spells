import * as T from "three";
import { tintWindow } from "../art";
import { palette, type Palette } from "../rooms/materials";
import { candle, lantern, telescope } from "../rooms/decor";
import {
  bake,
  ball,
  bar,
  block,
  curve,
  cylinder,
  group,
  lit,
  mesh,
  painting,
  panel,
  ring,
  rng,
  star,
  surface,
  turn,
} from "../rooms/workshop";
import { exhibit, plant, tome, type Paint } from "./decorLessons";
import { workbenches } from "./workbenches";

const names = ["Травология", "Чары", "Башня звёзд", "Башня ветров"];
const shade = [0x398858, 0xa52448, 0x552d89, 0x1d7f9c];
const glow = [0xffcf54, 0xff85be, 0x9be5ff, 0xa8ffff];
const ink = ["#114034", "#2f1937", "#131d48", "#0d344c"];
const pane = ["#9bf6bb", "#ffc875", "#504fbe", "#67d8ed"];
const height = 5.8;
let shared: Palette | undefined;

function glass(index: number) {
  const rand = rng(43 + index);
  const texture = painting(512, 640, (ctx) => {
    const sky = ctx.createLinearGradient(0, 0, 0, 640);
    sky.addColorStop(0, ink[index]);
    sky.addColorStop(0.52, pane[index]);
    sky.addColorStop(1, index === 2 ? "#b563bc" : "#ffdc97");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 512, 640);
    for (let i = 0; i < 380; i++) {
      const r = rand() ** 3 * 2.7;
      ctx.fillStyle = i % 2 ? "#fffad1" : "#b3f3ff";
      ctx.fillRect(rand() * 512, rand() * 626, r, r);
    }
    if (index === 0) {
      for (let layer = 0; layer < 3; layer++) {
        ctx.fillStyle = ["#5797809c", "#377061bb", "#0d4745"][layer];
        for (let x = -32; x < 580; x += 18 + rand() * 39) {
          const y = 275 + 142 * rand() + layer * 92;
          ctx.beginPath();
          ctx.moveTo(x, y);
          for (let j = 1; j <= 6; j++) {
            ctx.lineTo(x + j * 8, y + j * 44);
            ctx.lineTo(x + j * 4, y + j * 41);
          }
          ctx.lineTo(x + 76, 640);
          ctx.lineTo(x - 71, 640);
          ctx.fill();
        }
      }
    } else if (index === 3) {
      for (let i = 0; i < 48; i++) {
        ctx.fillStyle = "#fff6e3a8";
        ctx.beginPath();
        ctx.ellipse(
          rand() * 512,
          511 + Math.sin(i) * 68 + rand() * 144,
          94,
          53,
          0,
          0,
          turn,
        );
        ctx.fill();
      }
    }
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#23162d88";
    for (let i = -5; i < 7; i++) {
      ctx.beginPath();
      ctx.moveTo(0, i * 128);
      ctx.lineTo(512, i * 128 + 640);
      ctx.moveTo(512, i * 128);
      ctx.lineTo(0, i * 128 + 640);
      ctx.stroke();
    }
    ctx.translate(256, 258);
    ctx.strokeStyle = "#ffda94";
    ctx.fillStyle = ink[index];
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(0, 0, 85, 0, turn);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#fff0b6";
    const motif = [
      "M0 64Q-88 8 0-62Q83 14 0 64ZM0 52L4-46L-6 44Z",
      "M-57 43L20-18L27-10L-46 53ZM29-65L36-39L63-34L36-26L26 0L21-26L-8-35L20-40Z",
      "M0-68L10-21L41-41L20-11L68 0L20 11L41 41L10 21L0 68L-10 21L-41 41L-20 11L-68 0L-20-11L-41-41L-10-21Z",
      "M-62-23H22Q53-28 37-41Q25-52 15-35Q20-70 49-46Q71-14 25-11H-62ZM-53 4H36Q56 5 41 35Q67 20 57 5Q53-4 35-5H-53ZM-37 18H0Q45 21 9 58Q19 30-7 29H-37Z",
    ];
    ctx.fill(new Path2D(motif[index]), "evenodd");
  });
  return new T.MeshBasicMaterial({ map: texture });
}

function blackboard(index: number, right: boolean) {
  const map = painting(704, 448, (ctx) => {
    ctx.fillStyle = ink[index];
    ctx.fillRect(0, 0, 704, 448);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.fillStyle = "#ffe7ad";
    ctx.font = "bold 60px Alegreya, Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText(
      right
        ? ["Цветение", "Левитация", "Орбиты", "Потоки"][index]
        : names[index],
      352,
      84,
      618,
    );
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#fff6d8";
    ctx.beginPath();
    ctx.moveTo(65, 111);
    ctx.quadraticCurveTo(366, 103, 639, 111);
    ctx.stroke();
    ctx.translate(348, 270);
    ctx.scale(right ? -1 : 1, 1);
    const lesson = [
      "M0 119Q40 41 0-115M15-28Q-89-19-144-96Q-42-126 15-28ZM13 55Q51-40 170-39Q137 50 13 55ZM0 119L-65 128M0 119L-20 145M0 119L58 132",
      "M-258 110Q-117-25 43-82Q161-127 120-14Q75 100 0 48Q-39 16-6-5Q28-28 19 9M-219 116L-143 41M112-17Q198-83 251-33M222-74L251-33L205-24",
      "M-244 116L-145 5L-35 33L53-106L196-82L246 38L124 74L53-106M-145 5L-196-101",
      "M-242-34H45C282-34 124-172 53-101M-229 0H147C303 0 247 113 172 70M-156 39H-65C7 43 2 126-76 102",
    ];
    ctx.stroke(new Path2D(lesson[index]));
    if (index === 2) {
      ctx.beginPath();
      ctx.ellipse(0, 0, 171, 76, -0.25, 0, turn);
      ctx.stroke();
    }
    for (let i = 0; i < 5; i++) {
      ctx.save();
      ctx.translate((i - 2) * 116, Math.sin(i * 4.11 + index) * 88 - 12);
      ctx.fill(new Path2D("M0-15L4-4L17 0L4 4L0 15L-4 4L-17 0L-4-4Z"));
      ctx.restore();
    }
  });
  return new T.MeshBasicMaterial({ map });
}

function facade(room: T.Group, p: Paint) {
  const index = p.index;
  const glasswork = glass(index);
  block(room, p.stone, 0, height / 2, -12.1, 11, height, 0.2);
  block(room, p.stone, 0, 5.1, 0.097, 11, 1.4, 0.194);
  for (const s of [-1, 1]) {
    block(room, p.stone, s * 3.55, 2.2, 0.097, 3.9, 4.4, 0.194);
    block(room, p.beams, s * 1.72, 2.2, -0.052, 0.234, 4.4, 0.16);
    const wall = group(room, 5.5 * s, 0, -6);
    wall.rotation.y = (-s * Math.PI) / 2;
    block(
      wall,
      index === 1 ? p.wood : p.stone,
      0,
      height / 2,
      -0.1,
      12,
      height,
      0.2,
    );
    for (const x of [-4, 0, 4]) {
      const bay = group(wall, x, 0, 0.018);
      panel(bay, glasswork, 0, 2.932, 0, 3.562, 4.126);
      block(bay, p.wood, 0, 0.85, 0.05, 3.84, 0.167, 0.264);
      for (const post of [-1, 1]) {
        bar(
          bay,
          p.brass,
          [post * 0.973, 0.934, 0.055],
          [post * 0.973, 4.918, 0.055],
          0.033,
        );
        curve(
          bay,
          p.wood,
          [
            [post * 1.74, 0.927, 0.056],
            [post * 1.716, 3.62, 0.056],
            [post * 1.291, 4.472, 0.056],
            [0, 4.973, 0.056],
          ],
          0.064,
          13,
        );
      }
    }
    for (const x of [-5.819, -2, 2, 5.819]) {
      block(wall, p.beams, x, 2.866, 0.104, 0.331, 5.732, 0.297);
      for (const y of [0.226, 4.826]) {
        block(wall, p.brass, x, y, 0.128, 0.392, 0.157, 0.356);
      }
    }
    const board = group(room, s * 3.34, 2.46, -11.882);
    block(board, p.wood, 0, 0, 0, 3.793, 2.527, 0.182);
    block(board, p.brass, 0, 0, 0.074, 3.667, 2.368, 0.064);
    panel(board, blackboard(index, s > 0), 0, 0, 0.109, 3.56, 2.269);
    block(board, p.beams, 0, -1.23, 0.147, 3.846, 0.106, 0.281);
    for (const x of [-1.26, -0.99, -0.78]) {
      bar(board, p.wax, [x, -1.146, 0.189], [x + 0.146, -1.146, 0.189], 0.024);
    }
    for (const z of [-3.982, -8.018]) {
      const lamp = group(room, s * 4.88, 3.571, z);
      lamp.rotation.y = (-s * Math.PI) / 2;
      lantern(lamp, p, 0, 0, 0, 0.77);
      bar(lamp, p.iron, [0, 1.262, 0], [0, 1.262, -0.542], 0.037);
    }
  }
  block(room, p.wood, 0, 4.52, -0.08, 3.76, 0.237, 0.241);
  block(room, p.cloth, 0, 2.775, -11.973, 2.698, 5.55, 0.039);
  for (const x of [-1.339, 1.339]) {
    block(room, p.gold, x, 2.775, -11.932, 0.032, 5.55, 0.029);
  }
  for (const x of [-3, 3]) {
    star(room, p.gold, x, 4.462, -11.887, 0.338);
  }
  return glasswork;
}

function climbingVine(ceiling: T.Group, p: Paint, z: number) {
  const leaf = new T.OctahedronGeometry(1);
  const branch: [number, number, number][] = [];
  for (let i = 0; i <= 56; i++) {
    const t = i / 56;
    const x = t * 10.74 - 5.37;
    const y = -0.27 - 0.618 * Math.abs(Math.sin(t * turn));
    branch.push([x, y, z]);
    for (const side of [-1, 1]) {
      const blade = mesh(
        ceiling,
        leaf,
        side < 0 ? p.green : p.cloth,
        x + 0.086 * side,
        y - 0.087,
        z + 0.038,
      );
      blade.scale.set(0.119, 0.203, 0.046);
      blade.rotation.set(0.188, 0.639 * Math.cos(i), side * 0.682);
    }
    if (i % 5 === 1) {
      ball(ceiling, p.magic, x, y - 0.197, z + 0.139, 0.047, 0.079, 0.047);
    }
  }
  curve(ceiling, p.green, branch, 0.034, 36);
}

function canopy(room: T.Group, p: Paint) {
  const idx = p.index;
  const ceiling = group(room, 0, height, -6);
  if (idx < 2) {
    block(
      ceiling,
      idx === 0 ? lit(0x99dbbd, 0.84) : p.wood,
      0,
      0.091,
      0,
      11,
      0.182,
      12,
    );
    for (let i = -5; i <= 5; i++) {
      block(ceiling, p.wood, i, -0.052, 0, 0.071, 0.121, 12);
    }
    for (const z of [-5.836, -2, 2, 5.836]) {
      block(ceiling, p.beams, 0, -0.172, z, 11, 0.237, 0.262);
      if (idx === 0) {
        climbingVine(ceiling, p, z);
      } else {
        for (const x of [-3.84, -2.116, 2.116, 3.84]) {
          const drop = 0.914 + 0.583 * Math.cos(x * 3.1 + z * 2);
          bar(ceiling, p.gold, [x, -0.218, z], [x, -drop, z], 0.011);
          star(ceiling, p.light, x, -drop, z, 0.153, 4);
        }
      }
    }
    return;
  }
  const cap = new T.Shape();
  cap.moveTo(-5.5, -6);
  cap.lineTo(5.5, -6);
  cap.lineTo(5.5, 6);
  cap.lineTo(-5.5, 6);
  cap.closePath();
  const oculus = new T.Path();
  oculus.absarc(0, 0, 4.871, 0, turn, true);
  cap.holes.push(oculus);
  mesh(ceiling, new T.ShapeGeometry(cap, 48), p.midnight, 0, 0, 0).rotation.x =
    Math.PI / 2;
  const sky = painting(1024, 512, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, ink[idx]);
    g.addColorStop(1, pane[idx]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1024, 512);
    const random = rng(132);
    for (let i = 0; i < 520; i++) {
      ctx.fillStyle = i % 3 ? "#fbe7a4" : "#ffffff";
      const r = random() ** 4 * 2 + 0.5;
      ctx.fillRect(random() * 1024, random() * 500, r, r);
    }
  });
  const dome = new T.SphereGeometry(4.912, 48, 16, 0, turn, 0, Math.PI / 2);
  const skylight = new T.MeshBasicMaterial({ map: sky, side: T.BackSide });
  mesh(ceiling, dome, skylight, 0, 0, 0).scale.y = 0.543;
  ring(ceiling, p.brass, 0, 0, 0, 4.868, 0.113, true, 72);
  for (let j = 0; j < 12; j++) {
    const rib = group(ceiling);
    rib.rotation.y = (turn * j) / 12;
    curve(
      rib,
      p.gold,
      Array.from({ length: 9 }, (_, i): [number, number, number] => [
        4.858 * Math.cos((i * turn) / 32),
        2.589 * Math.sin((i * turn) / 32),
        0,
      ]),
      0.034,
      17,
    );
    ball(rib, p.magic, 4.873, -0.16, 0, 0.111);
    if (idx === 3 && j % 2 === 0) {
      panel(rib, p.cloth, 0, -0.938, 4.83, 0.97, 1.88).rotation.y = Math.PI;
      star(rib, p.gold, 0, -0.876, 4.803, 0.273, 4);
    }
  }
  return skylight;
}

function furnishings(room: T.Group, p: Paint) {
  const idx = p.index;
  block(room, p.dark, 0, -0.109, -6, 11, 0.2, 12);
  for (let i = 0; i < 22; i++) {
    const x = (i - 10.5) * 0.5;
    const cells = idx === 0 ? 12 : idx === 1 ? 3 : 6;
    for (let j = 0; j < cells; j++) {
      const tile = (i + j) % 2;
      const mat = [
        tile ? p.brass : p.wood,
        p.wood,
        tile ? p.midnight : p.iron,
        tile ? p.stoneTrim : p.stone,
      ][idx];
      block(
        room,
        mat,
        x,
        -0.031,
        (-(j + 0.5) * 12) / cells,
        0.496,
        0.062,
        12 / cells - 0.007,
      );
    }
  }
  block(room, p.cloth, 0, 0.006, -5.414, 3.643, 0.012, 10.318);
  for (const s of [-1, 1]) {
    for (const x of [1.587, 1.748]) {
      block(room, p.gold, s * x, 0.016, -5.414, 0.028, 0.006, 10.32);
    }
    for (let j = 0; j < 11; j++) {
      star(room, p.brass, s * 1.666, 0.021, -0.54 - j, 0.077, 4).rotation.x =
        -Math.PI / 2;
    }
    for (const z of [-4.272, -7.51]) {
      const desk = group(room, s * 3.683, 0, z);
      panel(desk, p.shade, 0, 0.023, 0, 3.409, 2.014).rotation.x = -Math.PI / 2;
      block(desk, p.wood, 0, 0.876, 0, 2.47, 0.126, 1.013);
      block(desk, p.brass, 0, 0.879, 0.514, 2.397, 0.036, 0.017);
      for (const end of [-1, 1]) {
        for (const foot of [-1, 1]) {
          block(
            desk,
            p.beams,
            end * 1.064,
            0.412,
            foot * 0.371,
            0.127,
            0.813,
            0.143,
          );
          ball(
            desk,
            p.brass,
            end * 1.064,
            0.138,
            foot * 0.371,
            0.096,
            0.059,
            0.096,
          );
        }
        block(desk, p.beams, end * 0.794, 0.219, 0.963, 0.176, 0.439, 0.341);
      }
      block(desk, p.wood, 0, 0.434, 0.963, 2.091, 0.091, 0.403);
      block(desk, p.cloth, 0, 0.498, 0.963, 2.045, 0.073, 0.396);
      const volume = tome(desk, p);
      volume.position.set(-s * 0.293, 0.95, 0.143);
      volume.scale.setScalar(0.476);
      candle(desk, p, -s * 0.99, 0.94, -0.209, 0.295);
      const relic = group(desk, s * 0.681, 0.94, 0);
      if (idx === 0) {
        plant(relic, p, 0.89);
      } else if (idx === 1) {
        for (let i = 0; i < 3; i++) {
          const book = group(relic, 0, 0.067 + i * 0.143, 0);
          book.rotation.y = i * 0.273;
          block(
            book,
            i % 2 ? p.midnight : p.cloth,
            0,
            0,
            0,
            0.641,
            0.135,
            0.488,
          );
          block(book, p.wax, 0, 0, 0.022, 0.614, 0.088, 0.463);
        }
        bar(relic, p.gold, [-0.314, 0.46, 0.266], [0.381, 0.46, -0.215], 0.024);
      } else if (idx === 2) {
        const scope = group(relic, 0, 0, -0.315);
        scope.scale.setScalar(0.292);
        telescope(scope, p);
      } else {
        cylinder(relic, p.brass, 0, 0.061, 0, 0.23, 0.277, 0.122);
        cylinder(relic, p.midnight, 0, 0.126, 0, 0.208, 0.208, 0.026);
        star(relic, p.gold, 0, 0.153, 0, 0.192).rotation.x = -Math.PI / 2;
        bar(relic, p.brass, [0, 0.15, 0], [0, 0.793, 0], 0.017);
        for (let j = 0; j < 4; j++) {
          const vane = group(relic, 0, 0.637, 0);
          vane.rotation.z = (j * turn) / 4;
          ball(vane, p.magic, 0.172, 0, 0, 0.147, 0.063, 0.034);
        }
      }
    }
  }
  for (const r of [0.58, 1.204, 1.329]) {
    ring(room, p.gold, 0, 0.016, -6.087, r, 0.019, true);
  }
  const centre = star(room, p.brass, 0, 0.017, -6.087, 1.06, 4 + idx * 2);
  centre.rotation.x = -Math.PI / 2;
  centre.scale.z = 0.094;
  workbenches(room, p);
}

export function* classroom(index: number) {
  const root = new T.Group();
  root.name = names[index];
  const p: Paint = {
    ...(shared ??= palette()),
    index,
    cloth: surface(shade[index], 0.056, 0.754),
    magic: lit(glow[index], 1.53),
  };
  p.cloth.emissive.setHex(shade[index]).multiplyScalar(0.13);
  const room = group(root);
  yield;
  const windows = facade(room, p);
  yield;
  const skylight = canopy(room, p);
  yield;
  furnishings(room, p);
  yield;
  bake(room);
  yield;
  const animate = exhibit(root, p);
  animate(0);
  return {
    root,
    update(time: number, darkness: number) {
      tintWindow(windows, darkness);
      if (skylight) {
        tintWindow(skylight, darkness);
      }
      animate(time);
    },
  };
}
