import * as T from "three";
import { markLantern } from "../lanterns";
import {
  bake,
  ball,
  block,
  cylinder,
  group,
  painting,
  panel,
  ring,
  star,
  turn,
} from "../rooms/workshop";
import type { Paint } from "./villageCraft";

function carpet(tea: boolean) {
  const map = painting(512, 512, (pen) => {
    pen.fillStyle = tea ? "#9c322d" : "#423278";
    pen.fillRect(0, 0, 512, 512);
    pen.strokeStyle = "#f1b85e";
    for (const margin of [7, 20, 36]) {
      pen.lineWidth = margin === 20 ? 9 : 2;
      pen.strokeRect(margin, margin, 512 - margin * 2, 512 - margin * 2);
    }
    pen.translate(256, 256);
    for (let i = 0; i < 16; i++) {
      pen.fillStyle = i % 2 ? "#f7d07c" : "#ee9d59";
      pen.beginPath();
      pen.moveTo(0, i % 2 ? 175 : 211);
      pen.lineTo(13, 64);
      pen.lineTo(0, 34);
      pen.lineTo(-13, 64);
      pen.fill();
      pen.rotate(turn / 16);
    }
    pen.beginPath();
    pen.arc(0, 0, 148, 0, turn);
    pen.stroke();
  });
  return new T.MeshStandardMaterial({ map, roughness: 0.96 });
}

function shell(room: T.Group, p: Paint, tea: boolean) {
  const wall = tea ? p.walls[1] : p.slate;
  const accent = tea ? p.pine : p.berry;
  block(room, p.wood, 0, 4.53, -3, 6.58, 0.22, 6);
  block(room, wall, 0, 2.25, -5.91, 6.58, 4.5, 0.18);
  block(room, p.iron, 0, 1.44, -6.022, 1.97, 2.88, 0.08);
  block(room, p.wood, 0, 1.39, -6.08, 1.69, 2.78, 0.08);
  for (let i = -6; i <= 6; i++) {
    block(room, i % 2 ? p.wood : p.iron, i * 0.504, -0.057, -3, 0.501, 0.13, 6);
  }
  panel(room, carpet(tea), 0, 0.017, -2.36, 3.98, 3.85).rotation.x =
    -Math.PI / 2;
  for (const z of [-0.24, -1.96, -3.83, -5.67]) {
    block(room, p.iron, 0, 4.31, z, 6.45, 0.24, 0.22);
  }
  for (const side of [-1, 1]) {
    block(room, wall, side * 3.2, 2.25, -3, 0.18, 4.5, 6);
    block(room, p.wood, side * 3.08, 0.54, -3, 0.16, 1.08, 5.88);
    block(room, p.brass, side * 3, 1.11, -3, 0.06, 0.105, 5.8);
    block(room, p.iron, side * 3, 2.21, -5.63, 0.32, 4.42, 0.34);
    // Warm panes above the till, framed with gathered curtains.
    block(room, p.iron, side * 1.98, 2.52, -5.74, 1.46, 2.61, 0.14);
    block(room, p.light, side * 1.98, 2.52, -5.65, 1.24, 2.38, 0.11);
    block(room, p.wood, side * 1.98, 2.52, -5.56, 0.082, 2.42, 0.092);
    block(room, p.wood, side * 1.98, 2.89, -5.56, 1.29, 0.103, 0.096);
    for (let i = 0; i < 4; i++) {
      const x = side * (2.44 + i * 0.143);
      cylinder(room, accent, x, 3.22, -5.43, 0.197, 0.095, 1.55, 7);
      cylinder(room, accent, x, 1.88, -5.43, 0.096, 0.21, 1.17, 7);
      cylinder(room, p.brass, x, 2.47, -5.43, 0.138, 0.138, 0.126, 7);
    }
    block(room, p.iron, side * 1.95, 1.25, -5.54, 1.77, 0.16, 0.31);
    block(room, p.iron, side * 1.86, 3.97, -5.54, 2.15, 0.22, 0.29);
    for (let i = 0; i < 5; i++) {
      ball(
        room,
        accent,
        side * (1.13 + i * 0.38),
        3.83,
        -5.38,
        0.23,
        0.256,
        0.153,
      );
    }
  }
  block(room, p.wood, 0, 0.49, -4.95, 3.35, 0.98, 0.53);
  block(room, accent, 0, 0.53, -4.66, 3.18, 0.69, 0.059);
  for (let i = -2; i <= 2; i++) {
    star(room, p.brass, i * 0.62, 0.54, -4.61, 0.19, tea ? 6 : 8);
  }
  block(room, p.iron, 0, 0.974, -4.95, 3.47, 0.15, 0.63);
  block(room, p.brass, 0, 0.94, -4.621, 3.44, 0.064, 0.043);
  // The keeper stands between this serving counter and the rear wall.
  block(room, accent, 0, 2.92, -5.72, 1.64, 2.86, 0.13);
  ring(room, p.brass, 0, 3.13, -5.61, 0.658, 0.048);
  star(room, p.lamp, 0, 3.13, -5.54, 0.574, tea ? 6 : 8);
}

function cup(parent: T.Group, p: Paint, x: number, y: number, z: number) {
  cylinder(parent, p.brass, x, y + 0.022, z, 0.145, 0.12, 0.044, 12);
  cylinder(parent, p.pale, x, y + 0.123, z, 0.111, 0.069, 0.17, 12);
  cylinder(parent, p.wood, x, y + 0.204, z, 0.097, 0.097, 0.016, 12);
  ring(parent, p.brass, x + 0.109, y + 0.135, z, 0.055, 0.016);
}

function teaRoom(room: T.Group, p: Paint) {
  for (const side of [-1, 1]) {
    const table = group(room, side * 2.56, 0, -2.31);
    cylinder(table, p.wood, 0, 0.39, 0, 0.11, 0.14, 0.71, 8);
    cylinder(table, p.iron, 0, 0.105, 0, 0.27, 0.39, 0.17, 12);
    cylinder(table, p.brass, 0, 0.777, 0, 0.463, 0.455, 0.12, 16);
    cylinder(table, p.pale, 0, 0.861, 0, 0.47, 0.47, 0.077, 16);
    cup(table, p, 0, 0.9, 0.218);
    cup(table, p, 0, 0.9, -0.218);
    for (const end of [-1, 1]) {
      const seat = group(table, 0, 0, end * 0.957);
      block(seat, p.wood, 0, 0.27, 0, 0.69, 0.54, 0.74);
      ball(seat, p.berry, 0, 0.57, 0, 0.424, 0.134, 0.414);
      block(seat, p.iron, 0, 0.86, end * 0.336, 0.77, 0.96, 0.104);
      ball(seat, p.berry, 0, 1.12, end * 0.27, 0.394, 0.477, 0.12);
      ball(seat, p.brass, 0, 1.19, end * 0.146, 0.049);
    }
    const shelf = group(room, side * 2.81, 0, -4.59);
    shelf.rotation.y = (-side * Math.PI) / 2;
    block(shelf, p.iron, 0, 1.82, -0.19, 1.95, 3.65, 0.17);
    for (let row = 0; row < 5; row++) {
      const y = 0.43 + 0.699 * row;
      block(shelf, p.wood, 0, y, 0, 2.02, 0.12, 0.65);
      for (let i = -1; i <= 1; i++) {
        if (row % 2) {
          cup(shelf, p, i * 0.56, y + 0.06, 0.13);
        } else {
          cylinder(
            shelf,
            i === 0 ? p.berry : p.pale,
            i * 0.56,
            y + 0.29,
            0.05,
            0.19,
            0.2,
            0.44,
            10,
          );
          cylinder(
            shelf,
            p.brass,
            i * 0.56,
            y + 0.522,
            0.05,
            0.21,
            0.21,
            0.073,
            10,
          );
        }
      }
    }
    const sconce = group(room, side * 2.95, 2.86, -2.31);
    curveLight(sconce, p);
  }
  const pot = group(room, -1.02, 1.06, -4.93);
  ball(pot, p.pale, 0, 0.266, 0, 0.298, 0.257, 0.231);
  ring(pot, p.brass, -0.25, 0.285, 0, 0.173, 0.038);
  cylinder(pot, p.pale, 0.294, 0.311, 0, 0.081, 0.129, 0.307, 8).rotation.z =
    -0.79;
  cylinder(pot, p.brass, 0, 0.506, 0, 0.104, 0.2, 0.077, 12);
  ball(pot, p.berry, 0, 0.59, 0, 0.065);
  cup(room, p, -0.44, 1.056, -4.93);
  const cake = group(room, 1.1, 1.056, -4.93);
  cylinder(cake, p.brass, 0, 0.062, 0, 0.17, 0.19, 0.127, 12);
  cylinder(cake, p.pale, 0, 0.14, 0, 0.34, 0.29, 0.098, 16);
  for (let i = 0; i < 3; i++) {
    cylinder(
      cake,
      i % 2 ? p.pale : p.blossoms,
      0,
      0.251 + i * 0.113,
      0,
      0.263,
      0.263,
      0.112,
      16,
    );
    for (let j = 0; j < 7; j++) {
      ball(
        cake,
        i % 2 ? p.berry : p.pale,
        0.22 * Math.sin((turn * j) / 7),
        0.316 + i * 0.11,
        0.22 * Math.cos((turn * j) / 7),
        0.061,
      );
    }
  }
}

function curveLight(parent: T.Group, p: Paint) {
  cylinder(parent, p.iron, 0, 0, 0, 0.27, 0.11, 0.21, 6);
  const bulb = cylinder(parent, p.lamp, 0, 0.315, 0, 0.24, 0.186, 0.494, 6);
  cylinder(parent, p.brass, 0, 0.668, 0, 0.043, 0.31, 0.25, 6);
  markLantern(bulb, panel(parent, p.halo, 0, 0.35, 0.1, 2.15, 2.15));
}

function cabinet(room: T.Group, p: Paint, side: number) {
  const rack = group(room, side * 2.79, 0, -2.91);
  rack.rotation.y = (-side * Math.PI) / 2;
  block(rack, p.iron, 0, 1.93, -0.21, 4.92, 3.85, 0.216);
  for (const x of [-2.4, -0.79, 0.79, 2.4]) {
    block(rack, p.wood, x, 1.93, 0.085, 0.136, 3.85, 0.59);
    block(rack, p.brass, x, 3.59, 0.146, 0.22, 0.192, 0.588);
  }
  for (let row = 0; row < 5; row++) {
    const level = 0.19 + row * 0.88;
    block(rack, p.wood, 0, level, 0.116, 4.86, 0.11, 0.53);
    block(rack, p.brass, 0, level, 0.38, 4.9, 0.05, 0.053);
    if (row === 4) {
      break;
    }
    for (let col = 0; col < 3; col++) {
      const x = (col - 1) * 1.6;
      const y = level + 0.061;
      if ((row + col) % 3 === 1) {
        for (let i = -2; i <= 2; i++) {
          const h = 0.43 + 0.085 * ((i + col + row + 4) % 4);
          const colour = [p.berry, p.pine, p.slate, p.wood][(i + row + 3) % 4];
          block(rack, colour, x + i * 0.263, y + h / 2, 0.095, 0.244, h, 0.37);
          block(
            rack,
            p.brass,
            x + i * 0.263,
            y + h - 0.12,
            0.287,
            0.227,
            0.036,
            0.027,
          );
        }
      } else {
        for (let i = -1; i <= 1; i++) {
          const colour = [p.blossoms, p.azure, p.pine, p.berry][
            (row + col + i + 1) % 4
          ];
          const vial = group(rack, x + i * 0.399, y, 0.134);
          const h = 0.176 + 0.051 * ((i + 1 + col) % 3);
          ball(vial, colour, 0, h, 0, 0.151, h, 0.145);
          cylinder(vial, p.brass, 0, 2 * h, 0, 0.067, 0.071, 0.168, 8);
          cylinder(vial, p.pale, 0, 2 * h + 0.102, 0, 0.091, 0.092, 0.071, 8);
          ball(vial, p.pale, 0.04, h + 0.057, 0.136, 0.035);
        }
      }
    }
  }
  block(rack, p.wood, 0, 0.43, 0.365, 4.79, 0.86, 0.27);
  for (let i = -2; i <= 2; i++) {
    block(rack, p.iron, i * 0.936, 0.421, 0.504, 0.844, 0.652, 0.06);
    ball(rack, p.brass, i * 0.936, 0.42, 0.562, 0.086);
  }
}

export function furnish(
  room: T.Group,
  moving: T.Group,
  p: Paint,
  tea: boolean,
) {
  shell(room, p, tea);
  const magic = group(moving);
  if (tea) {
    teaRoom(room, p);
    for (let i = 0; i < 9; i++) {
      const a = (i * turn) / 9;
      ball(
        magic,
        p.lamp,
        0.097 * Math.sin(a),
        i * 0.088,
        0.097 * Math.cos(a),
        0.018 + i * 0.002,
      );
    }
    magic.position.set(-0.611, 1.45, -4.93);
  } else {
    cabinet(room, p, -1);
    cabinet(room, p, 1);
    cylinder(room, p.iron, -1.03, 1.22, -4.94, 0.27, 0.35, 0.33, 12);
    cylinder(room, p.brass, -1.03, 1.41, -4.94, 0.32, 0.34, 0.086, 12);
    ball(room, p.azure, -1.03, 1.642, -4.94, 0.245);
    panel(room, p.halo, -1.03, 1.655, -4.71, 1.63, 1.63);
    for (let i = 0; i < 4; i++) {
      const spine = group(room, 1.06, 1.134 + i * 0.139, -4.924);
      spine.rotation.y = Math.sin(i * 3.6) * 0.46;
      block(spine, i % 2 ? p.slate : p.berry, 0, 0, 0, 0.76, 0.14, 0.485);
      block(spine, p.pale, 0, 0, 0.025, 0.69, 0.08, 0.473);
    }
    for (let i = 0; i < 3; i++) {
      const orbit = group(magic);
      orbit.rotation.set(0.85 + i * 0.32, i * 1.13, 0.321 * i);
      ring(orbit, p.brass, 0, 0, 0, 0.56 + i * 0.128, 0.026, false, 24);
      ball(orbit, i === 1 ? p.azure : p.berry, 0.56 + i * 0.128, 0, 0, 0.101);
    }
    star(magic, p.lamp, 0, 0, 0, 0.452, 8);
    magic.position.set(0, 3.39, -3.15);
  }
  bake(magic);
  return (time: number) => {
    magic.rotation.y = time * (tea ? 1.86 : 0.61);
    magic.position.y = (tea ? 1.45 : 3.39) + 0.078 * Math.sin(time * 1.42);
  };
}
