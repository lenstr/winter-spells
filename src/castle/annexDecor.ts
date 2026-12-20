import { MeshStandardMaterial, type Group } from "three";
import {
  ball,
  bar,
  block,
  cylinder,
  group,
  lit,
  painting,
  panel,
  ring,
  star,
  surface,
  turn,
} from "../rooms/workshop";
import {
  amber,
  books,
  chair,
  crimson,
  desk,
  finish,
  grape,
  ink,
  lamps,
  parchment,
  peacock,
  studio,
  type Studio,
} from "./furnishDetails";

function bookcase({ fixed, p }: Studio, side: number) {
  const shelf = group(fixed, side * 4.36, 0, -2.64);
  block(shelf, p.dark, 0, 1.77, -0.27, 3.54, 3.45, 0.145);
  for (const end of [-1, 1]) {
    block(shelf, p.beams, end * 1.72, 1.77, 0, 0.154, 3.46, 0.8);
    block(shelf, p.gold, end * 1.72, 1.77, 0.405, 0.042, 3.41, 0.02);
  }
  for (const y of [0.19, 3.38]) {
    block(shelf, p.wood, 0, y, 0, 3.77, 0.32, 0.893);
    block(shelf, p.brass, 0, y, 0.445, 3.78, 0.078, 0.024);
  }
  const bindings = [p.green, peacock, grape, crimson, p.midnight];
  for (let row = 0; row < 4; row++) {
    const y = 0.36 + row * 0.71;
    block(shelf, p.wood, 0, y, 0, 3.34, 0.085, 0.754);
    for (let i = 0; i < 12; i++) {
      const n = row * 12 + i;
      const x = (i - 5.5) * 0.27;
      if (row % 2 === 0 && side * x < -0.74) {
        // Old charts, seen end-on.
        for (const lift of [0.184, 0.443]) {
          cylinder(
            shelf,
            parchment,
            x,
            y + lift,
            0.111,
            0.124,
            0.124,
            0.544,
            9,
          ).rotation.x = Math.PI / 2;
          cylinder(
            shelf,
            p.dark,
            x,
            y + lift,
            0.386,
            0.059,
            0.059,
            0.014,
            9,
          ).rotation.x = Math.PI / 2;
        }
        continue;
      }
      const h = 0.497 + 0.091 * Math.sin(16.2 * n + side);
      const cover = bindings[(row * 2 + i * 3) % bindings.length];
      block(shelf, cover, x, y + 0.047 + h / 2, 0.106, 0.239, h, 0.48);
      for (const lift of [0.125, h - 0.034]) {
        block(shelf, p.gold, x, y + lift, 0.35, 0.223, 0.032, 0.012);
      }
    }
  }
}

function stampCollection({ fixed, p }: Studio) {
  const map = painting(768, 320, (ctx) => {
    ctx.fillStyle = "#221932";
    ctx.fillRect(0, 0, 768, 320);
    for (const [i, color] of ["#376772", "#a44239", "#594074"].entries()) {
      ctx.save();
      ctx.translate(128 + 256 * i, 160);
      ctx.rotate((i - 1) * 0.065);
      ctx.fillStyle = "#ffe5ae";
      ctx.fillRect(-99, -122, 198, 244);
      ctx.fillStyle = "#221932";
      for (const side of [-1, 1]) {
        for (let j = -7; j <= 7; j++) {
          ctx.beginPath();
          ctx.arc(side * 99, 16 * j, 4.2, 0, turn);
          ctx.fill();
          if (Math.abs(j) < 6) {
            ctx.beginPath();
            ctx.arc(j * 16, side * 122, 4.2, 0, turn);
            ctx.fill();
          }
        }
      }
      ctx.fillStyle = color;
      ctx.fillRect(-86, -109, 172, 218);
      ctx.strokeStyle = ctx.fillStyle = "#ffe5ae";
      ctx.lineWidth = 2;
      ctx.strokeRect(-80, -103, 160, 206);
      ctx.beginPath();
      ctx.ellipse(0, -16, 66, 79, 0, 0, turn);
      ctx.stroke();
      ctx.font = "bold 100px serif";
      ctx.textAlign = "center";
      ctx.fillText(["☽", "✦", "☀"][i], 0, 18);
      ctx.font = "bold 28px serif";
      ctx.fillText(["I", "V", "X"][i], 0, 94);
      ctx.restore();
    }
    ctx.strokeStyle = "#2e1728a8";
    ctx.lineWidth = 5;
    for (const r of [56, 67]) {
      ctx.beginPath();
      ctx.arc(520, 175, r, 0, turn);
      ctx.stroke();
    }
    for (let i = 0; i < 3; i++) {
      const y = 144 + i * 17;
      ctx.beginPath();
      ctx.moveTo(506, y);
      ctx.bezierCurveTo(566, y - 45, 641, y + 64, 721, y + 9);
      ctx.stroke();
    }
  });
  block(fixed, p.wood, 0, 2.627, -3.017, 4.31, 1.931, 0.22);
  block(fixed, p.gold, 0, 2.627, -2.896, 4.16, 1.787, 0.06);
  panel(fixed, new MeshStandardMaterial({ map }), 0, 2.627, -2.853, 4.03, 1.68);
}

function archive(decor: Studio) {
  const { p, fixed, motions, room } = decor;
  for (const side of [-1, 1]) {
    bookcase(decor, side);
    chair(decor, side * 2.05, 2.17, Math.PI + side * 0.46, peacock);
  }
  stampCollection(decor);
  const table = desk(decor, 0, -2.27, 0, 3.87);
  books(table, p, -1.34, 0, -0.06);
  ink(table, p, 1.02, 0.12);
  block(table, parchment, 0, 0.024, 0, 1.44, 0.044, 0.817);
  for (const side of [-1, 1]) {
    cylinder(
      table,
      p.wax,
      side * 0.724,
      0.108,
      0,
      0.085,
      0.085,
      0.882,
      10,
    ).rotation.x = Math.PI / 2;
  }
  const pen = group(room);
  bar(pen, p.gold, [0, 0, 0], [-0.52, 0.95, 0], 0.017);
  for (let i = 0; i < 9; i++) {
    const width = 0.062 * Math.sin(((i + 0.5) * Math.PI) / 9);
    for (const side of [-1, 1]) {
      ball(
        pen,
        side < 0 ? peacock : grape,
        -0.219 - i * 0.034 + side * width,
        0.43 + i * 0.06,
        0,
        width,
        0.083,
        0.019,
      ).rotation.z = 0.5 - side * 0.46;
    }
  }
  finish(pen);
  motions.push((time) => {
    const line = time * 0.226;
    const row = Math.floor(line) % 6;
    const progress = line % 1;
    const lift = Math.max(0, (progress - 0.8) * 5);
    pen.position.set(
      Math.min(1, progress / 0.8) - 0.5 - lift,
      1.147 + 0.022 * Math.cos(12 * time) + 0.26 * Math.sin(Math.PI * lift),
      -2.5 + 0.086 * (row + lift * (row === 5 ? -5 : 1)),
    );
    pen.rotation.z = 0.13 * Math.sin(time * 7);
  });
  cylinder(fixed, p.wood, 0, 0.38, 2.28, 0.277, 0.427, 0.76);
  cylinder(fixed, p.gold, 0, 0.75, 2.28, 0.611, 0.59, 0.097, 24);
  books(fixed, p, 0, 0.807, 2.28);
}

const crust = surface(0xb24b1b);
const flame = lit(0xff5118, 2.2);

function oven({ p, fixed, room, motions }: Studio) {
  const kiln = group(fixed, 0, 0, -2.36);
  block(kiln, p.stone, 0, 0.59, 0, 3.54, 1.18, 1.41);
  block(kiln, p.brass, 0, 1.16, 0, 3.78, 0.133, 1.626);
  block(kiln, crimson, 0, 1.873, -0.146, 3.34, 1.29, 1.1);
  block(kiln, p.stone, 0, 2.864, -0.267, 2.91, 0.864, 0.865);
  block(kiln, p.brass, 0, 3.302, -0.22, 3.16, 0.172, 1.066);
  star(kiln, p.gold, 0, 2.988, 0.2, 0.208);
  cylinder(kiln, p.dark, 0, 1.579, 0.43, 0.944, 0.944, 0.1, 28).rotation.x =
    Math.PI / 2;
  for (let i = 0; i < 11; i++) {
    const a = (Math.PI * i) / 10;
    block(
      kiln,
      i % 2 ? p.wax : parchment,
      Math.cos(a) * 1.071,
      1.58 + Math.sin(a) * 1.071,
      0.483,
      0.341,
      0.303,
      0.268,
    ).rotation.z = a;
  }
  for (const s of [-1, 1]) {
    block(kiln, p.wax, s * 1.07, 1.324, 0.48, 0.351, 0.227, 0.26);
  }
  const fire = group(room, 0, 1.224, -1.757);
  for (let i = -3; i <= 3; i++) {
    const h = 0.87 - 0.158 * Math.abs(i);
    ball(fire, flame, i * 0.213, h / 2, 0, 0.163, h / 2, 0.107).rotation.z =
      Math.sin(i) * 0.27;
    ball(fire, p.light, i * 0.213, h / 3, 0.085, 0.109, h / 3, 0.072);
  }
  panel(kiln, p.glow, 0, 1.66, 0.848, 3.63, 2.9);
  finish(fire);
  motions.push((time) => {
    fire.scale.y = 1 + 0.094 * Math.cos(8 * time) + 0.061 * Math.sin(time * 15);
  });
}

function baguette(root: Group, x: number, y: number, z: number) {
  const loaf = group(root, x, y, z);
  ball(loaf, amber, 0, 0, 0, 0.533, 0.137, 0.15);
  for (let i = -1; i <= 1; i++) {
    ball(
      loaf,
      parchment,
      0.201 * i,
      0.117 - i * i * 0.011,
      0.036,
      0.048,
      0.025,
      0.097,
    ).rotation.y = -0.42;
  }
  return loaf;
}

function bakery(decor: Studio) {
  const { p, fixed, room, motions } = decor;
  oven(decor);
  const bench = desk(decor, -4.3, -2.28, 0, 3.61);
  flourBowl();
  function flourBowl() {
    cylinder(bench, peacock, -1.269, 0.228, 0, 0.36, 0.282, 0.456);
    ring(bench, p.wax, -1.269, 0.454, 0, 0.344, 0.029, true, 20);
    ball(bench, parchment, -1.269, 0.439, 0, 0.324, 0.135, 0.324);
  }
  ball(bench, parchment, 0, 0.049, 0, 0.674, 0.057, 0.46);
  const pin = group(room, -4.3, 1.278, -2.28);
  bar(pin, crust, [-0.884, 0, 0], [0.884, 0, 0], 0.037);
  bar(pin, p.wax, [-0.58, 0, 0], [0.58, 0, 0], 0.112);
  finish(pin);
  motions.push((time) => {
    pin.position.z = -2.28 + 0.257 * Math.sin(time * 2.7);
    pin.rotation.x = 2.29 * Math.sin(time * 2.7);
  });
  const utensils = group(fixed, -4.3, 2.97, -2.72);
  bar(utensils, p.brass, [-1.59, 0, 0], [1.59, 0, 0], 0.064);
  for (let i = -2; i <= 2; i++) {
    const x = i * 0.653;
    bar(utensils, p.wood, [x, 0, 0], [x, -0.61, 0], 0.049);
    if (i % 2 === 0) {
      ball(utensils, p.brass, x, -0.786, 0, 0.284, 0.284, 0.091);
      ring(utensils, p.gold, x, -0.786, 0.043, 0.249, 0.024, false, 16);
    } else {
      ball(utensils, p.wax, x, -0.662, 0, 0.097, 0.164, 0.048);
    }
  }
  const counter = desk(decor, 4.3, -2.28, 0, 3.61);
  for (const x of [-1.182, 0, 1.182]) {
    for (let i = x > 0 ? 0 : -1; i <= 1; i++) {
      baguette(counter, x, 0.148, i * 0.311);
    }
  }
  const rack = group(fixed, 4.3, 2.17, -2.794);
  block(rack, p.wood, 0, 0, 0, 3.68, 0.141, 0.579);
  for (let i = -3; i <= 3; i++) {
    const x = i * 0.487;
    cylinder(
      rack,
      [crimson, amber, grape][(i + 3) % 3],
      x,
      0.319,
      0,
      0.179,
      0.191,
      0.486,
      10,
    );
    cylinder(rack, parchment, x, 0.562, 0, 0.173, 0.216, 0.122, 10);
    block(rack, p.wax, x, 0.344, 0.184, 0.215, 0.162, 0.028);
  }
  const display = group(desk(decor, 0, 2.28, Math.PI, 3.73), -0.164, 0, 0.087);
  for (let i = -1; i <= 1; i++) {
    cylinder(display, peacock, i * 1.147, 0.044, 0, 0.518, 0.407, 0.088, 20);
    cylinder(display, crust, i * 1.147, 0.166, 0, 0.423, 0.352, 0.155, 20);
    cylinder(
      display,
      i ? parchment : grape,
      i * 1.147,
      0.247,
      0,
      0.419,
      0.421,
      0.055,
      20,
    );
    for (let j = 0; j < 8; j++) {
      const a = (j * turn) / 8;
      ball(
        display,
        crimson,
        i * 1.147 + 0.315 * Math.cos(a),
        0.288,
        0.315 * Math.sin(a),
        0.065,
      );
    }
  }
  for (const sign of [-1, 1]) {
    const basket = group(fixed, sign * 3.03, 0, 2.23);
    cylinder(basket, p.wood, 0, 0.381, 0, 0.454, 0.36, 0.76, 12);
    for (const y of [0.151, 0.71]) {
      cylinder(
        basket,
        p.brass,
        0,
        y,
        0,
        0.398 + y * 0.115,
        0.382 + y * 0.115,
        0.113,
        12,
      );
    }
    for (let i = -1; i <= 1; i++) {
      baguette(basket, i * 0.29, 1.057, 0.128 * Math.cos(i * 3)).rotation.z =
        Math.PI / 2 - i * 0.248;
    }
  }
}

export function furnishAnnex(parent: Group, side: -1 | 1) {
  const decor = studio(parent);
  lamps(decor, 3.65, 0, 7.35);
  if (side < 0) {
    archive(decor);
  } else {
    bakery(decor);
  }
  finish(decor.fixed);
  function update(time: number) {
    for (const motion of decor.motions) {
      motion(time, 0);
    }
  }
  update(0);
  return update;
}
