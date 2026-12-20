import type { Group } from "three";
import {
  ball,
  bar,
  block,
  curve,
  cylinder,
  group,
  panel,
  ring,
  star,
  turn,
} from "../rooms/workshop";
import { plant, tome, type Paint } from "./decorLessons";

// Each classroom keeps its equipment along the blackboard wall. Nothing
// protrudes into the aisle or the professor's demonstration area.
function counter(room: Group, p: Paint, side: number) {
  const base = group(room, side * 3.46, 0, -11.363);
  panel(base, p.shade, 0, 0.015, 0.035, 4.65, 1.83).rotation.x = -turn / 4;
  block(base, p.beams, 0, 0.46, 0, 3.57, 0.797, 0.853);
  block(base, p.wood, 0, 0.88, 0, 3.72, 0.108, 0.956);
  block(base, p.gold, 0, 0.878, 0.481, 3.707, 0.018, 0.017);
  const drawers = p.index === 0 ? 6 : 3;
  const width = 3.46 / drawers;
  for (let j = 0; j < drawers; j++) {
    const x = (j + 0.5) * width - 1.73;
    for (const y of [0.313, 0.651]) {
      block(base, p.wood, x, y, 0.435, width - 0.035, 0.31, 0.067);
      block(base, p.brass, x, y, 0.48, 0.201, 0.091, 0.023);
      ball(base, p.gold, x, y, 0.505, 0.045);
    }
  }
  return group(base, 0, 0.934, 0);
}

function seedBank(top: Group, p: Paint, side: number) {
  for (let i = 0; i < 4; i++) {
    const pot = plant(top, p, [0.62, 0.45, 0.74, 0.53][i]);
    pot.position.set(side * (0.196 + 0.41 * i), 0, 0.086 - (i % 2) * 0.076);
    pot.rotation.y = Math.sin(i * 5.263 + side) * 0.834;
  }
  block(top, p.wood, -side * 0.976, 0.064, 0, 1.212, 0.128, 0.633);
  for (let i = 0; i < 5; i++) {
    const height = 0.203 + 0.107 * (i % 3);
    const x = -side * (0.51 + 0.228 * i);
    cylinder(
      top,
      i % 2 ? p.green : p.cloth,
      x,
      0.128 + height / 2,
      0,
      0.092,
      0.1,
      height,
      8,
    );
    cylinder(top, p.gold, x, 0.14 + height, 0, 0.1, 0.1, 0.044, 8);
    block(top, p.wax, x, 0.139 + height / 2, 0.094, 0.096, 0.104, 0.012);
  }
}

function wandRack(top: Group, p: Paint, side: number) {
  const rack = group(top, -side * 0.818, 0, 0.086);
  block(rack, p.wood, 0, 0.059, 0, 1.268, 0.118, 0.493);
  for (const s of [-1, 1]) {
    cylinder(rack, p.brass, s * 0.545, 0.312, -0.058, 0.033, 0.057, 0.552, 8);
    ball(rack, p.gold, s * 0.545, 0.612, -0.058, 0.076);
  }
  block(rack, p.brass, 0, 0.389, -0.059, 1.121, 0.046, 0.061);
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 0.205;
    const length = 0.53 + ((i + 1) % 3) * 0.074;
    const wand = group(rack, x, 0.094, 0.088);
    wand.rotation.x = -0.336;
    cylinder(
      wand,
      i % 2 ? p.dark : p.wax,
      0,
      length / 2,
      0,
      0.012,
      0.028,
      length,
      7,
    );
    cylinder(wand, p.gold, 0, 0.111, 0, 0.031, 0.041, 0.18, 8);
    ball(wand, p.magic, 0, length, 0, 0.028);
  }
  for (let i = 0; i < 3; i++) {
    const caseFile = group(top, side * (0.27 + 0.45 * i), 0, 0.034);
    const height = i === 1 ? 0.588 : 0.377;
    block(caseFile, p.cloth, 0, height / 2, 0, 0.4, height, 0.48);
    block(caseFile, p.gold, 0, height - 0.056, 0, 0.416, 0.021, 0.494);
    star(caseFile, p.brass, 0, height * 0.44, 0.246, 0.084, 4);
  }
}

function chartTable(top: Group, p: Paint, side: number) {
  const globe = group(top, side * 0.871, 0, 0.163);
  cylinder(globe, p.brass, 0, 0.046, 0, 0.307, 0.367, 0.092);
  const sphere = group(globe, 0, 0.519, 0);
  sphere.rotation.z = side * 0.413;
  ring(sphere, p.gold, 0, 0, 0, 0.416, 0.03, false, 24);
  ball(sphere, p.midnight, 0, 0, 0, 0.339);
  ring(sphere, p.brass, 0, 0, 0, 0.342, 0.013, true, 24);
  for (let i = 0; i < 6; i++) {
    const a = i * 1.494;
    const x = Math.sin(a) * 0.193;
    const y = Math.cos(a * 2) * 0.181;
    const z = Math.sqrt(0.339 ** 2 - x * x - y * y);
    star(sphere, p.light, x, y, z, 0.029, 4);
  }
  for (let i = 0; i < 6; i++) {
    const x = -side * 0.821;
    const y = 0.086 + Math.floor(i / 3) * 0.149;
    const z = ((i % 3) - 1) * 0.171;
    const scroll = group(top, x, y, z);
    scroll.rotation.z = turn / 4;
    cylinder(scroll, p.wax, 0, 0, 0, 0.081, 0.081, 1.215, 8);
    for (const end of [-1, 1]) {
      cylinder(scroll, p.cloth, 0, end * 0.409, 0, 0.086, 0.086, 0.086, 8);
    }
  }
}

function windStation(top: Group, p: Paint, side: number) {
  const boat = group(top, -side * 0.62, 0, 0.124);
  block(boat, p.wood, 0, 0.049, 0, 0.889, 0.098, 0.327);
  ball(boat, p.brass, 0, 0.175, 0, 0.732, 0.149, 0.184);
  bar(boat, p.dark, [0, 0.19, 0], [0, 1.14, 0], 0.025);
  const sail = group(boat, side * 0.028, 0.353, 0);
  for (let i = 0; i < 16; i++) {
    const width = 0.513 - i * 0.031;
    const camber = Math.sin(i * 0.196) * 0.089;
    block(
      sail,
      i < 2 ? p.cloth : p.wax,
      (side * width) / 2,
      i * 0.04,
      camber,
      width,
      0.042,
      0.024,
    );
  }
  block(boat, p.ribbon, -side * 0.114, 1.078, 0, 0.228, 0.124, 0.04);
  for (let i = 0; i < 5; i++) {
    const x = side * (0.324 + 0.275 * i);
    const y = 0.305 + i * 0.082;
    cylinder(top, p.brass, x, y / 2, 0, 0.061, 0.128, y, 10);
    cylinder(top, p.gold, x, y + 0.015, 0, 0.075, 0.075, 0.042, 10);
    cylinder(top, p.midnight, x, y + 0.039, 0, 0.055, 0.055, 0.014, 10);
  }
}

const equipment = [seedBank, wandRack, chartTable, windStation];

function lessonRegister(top: Group, p: Paint) {
  const open = group(top, -0.294, 0, 0);
  open.rotation.y = -0.28;
  block(open, p.wood, 0, 0.114, -0.089, 0.713, 0.226, 0.36);
  block(open, p.brass, 0, 0.204, 0, 1.214, 0.077, 0.787).rotation.x = 0.468;
  const book = tome(open, p);
  book.position.y = 0.261;
  book.rotation.x = 0.468;
  book.scale.setScalar(0.671);
  for (let i = 0; i < 3; i++) {
    const volume = group(top, 0.96, 0.079 + i * 0.159, 0.059);
    volume.rotation.y = Math.sin(i * 3.8 + p.index) * 0.221;
    block(volume, i === 1 ? p.midnight : p.cloth, 0, 0, 0, 0.93, 0.156, 0.588);
    block(volume, p.wax, 0, 0, 0.021, 0.877, 0.093, 0.578);
    block(volume, p.ribbon, 0.212, -0.006, 0.322, 0.081, 0.026, 0.141);
  }
  const ink = group(top, -1.319, 0, 0.066);
  cylinder(ink, p.midnight, 0, 0.098, 0, 0.091, 0.141, 0.196, 8);
  cylinder(ink, p.gold, 0, 0.192, 0, 0.109, 0.109, 0.038, 8);
  const quill = group(ink, 0, 0.186, 0);
  quill.rotation.z = 0.451;
  ball(quill, p.wax, 0, 0.5, 0, 0.088, 0.329, 0.024);
  cylinder(quill, p.brass, 0, 0.375, 0.019, 0.008, 0.018, 0.747, 6);
}

export function workbenches(room: Group, p: Paint) {
  for (const side of [-1, 1]) {
    const top = counter(room, p, side);
    if (side === (p.index % 2 ? 1 : -1)) {
      equipment[p.index](top, p, side);
    } else {
      lessonRegister(top, p);
    }
    const x = side * 1.364;
    const z = -11.79;
    cylinder(room, p.beams, x, 1.994, z, 0.089, 0.129, 3.988, 10);
    for (const y of [0.229, 1.08, 3.871]) {
      cylinder(room, p.gold, x, y, z, 0.156, 0.158, 0.094, 10);
    }
    curve(
      room,
      p.brass,
      [
        [x, 3.978, z],
        [x * 0.942, 4.438, z],
        [x * 0.61, 4.936, z],
        [0, 5.294, z],
      ],
      0.094,
      12,
    );
  }
  star(room, p.light, 0, 5.196, -11.628, 0.165, 4);
}
