import { markLantern } from "../lanterns";
import * as T from "three";
import { masonry, starMap, tintWindow } from "../art";
import {
  bake,
  ball,
  bar,
  block,
  curve,
  cylinder,
  group,
  lit,
  painting,
  panel,
  radial,
  rng,
  star,
  surface,
  turn,
} from "../rooms/workshop";

const ceiling = 6.3;
const slope = 0.5;
const gold = surface(0xffbf55, 0.64, 0.32);
gold.emissive.set(0x482205);
const oak = surface(0x573336);
const vault = surface(0x202447);
const limestone = surface(0xcdada3);
const tread = surface(0x976762);
const runner = surface(0x8e1838, 0.05, 0.94);
runner.emissive.set(0x330716);
const wick = lit(0xffc464, 3.8);

// Enamel signs share the same lettering and brass work as the entrance.
export function inscription(left: string, floor?: string, right?: string) {
  const map = painting(1280, 224, (pen) => {
    const face = pen.createLinearGradient(0, 0, 0, 224);
    face.addColorStop(0, "#382842");
    face.addColorStop(0.57, "#151831");
    face.addColorStop(1, "#29233e");
    pen.fillStyle = face;
    pen.fillRect(0, 0, 1280, 224);
    pen.strokeStyle = "#f8c56d";
    for (const border of [9, 20]) {
      pen.lineWidth = border === 9 ? 7 : 2;
      pen.strokeRect(border, border, 1280 - 2 * border, 224 - 2 * border);
    }
    pen.fillStyle = "#ffedbc";
    pen.textBaseline = "middle";
    pen.textAlign = "center";
    if (floor && right) {
      pen.font = "bold 80px Alegreya, Georgia, serif";
      pen.fillText(left, 348, 111, 414);
      pen.fillText(right, 932, 111, 414);
      for (const side of [-1, 1]) {
        pen.save();
        pen.translate(640 + side * 552, 112);
        pen.scale(side, 1);
        pen.fill(new Path2D("M-39 -8H6V-32L41 0L6 32V8H-39Z"));
        pen.restore();
      }
      pen.beginPath();
      pen.arc(640, 112, 71, 0, turn);
      pen.fillStyle = "#86253e";
      pen.fill();
      pen.lineWidth = 6;
      pen.stroke();
      pen.fillStyle = "#ffdd90";
      pen.font = "bold 85px Alegreya, Georgia, serif";
      pen.fillText(floor, 640, 113);
    } else {
      pen.font = "bold 116px Alegreya, Georgia, serif";
      pen.fillText(left, 640, 112, 1130);
    }
  });
  return new T.MeshBasicMaterial({ map });
}

function lancet() {
  const map = painting(384, 768, (pen) => {
    const arch = new Path2D("M8 760V268Q8 120 192 10Q376 120 376 268V760Z");
    const sky = pen.createLinearGradient(0, 50, 0, 754);
    sky.addColorStop(0, "#202855");
    sky.addColorStop(0.44, "#6282d0");
    sky.addColorStop(0.74, "#ffaf89");
    sky.addColorStop(1, "#403255");
    pen.fillStyle = sky;
    pen.fill(arch);
    pen.strokeStyle = "#edbb66";
    pen.lineWidth = 12;
    pen.stroke(arch);
    pen.clip(arch);
    const rand = rng(652);
    pen.fillStyle = "#fffbd7";
    for (let i = 0; i < 165; i++) {
      pen.fillRect(rand() * 384, rand() * 377, 2.4, 2.4);
    }
    for (let tier = 0; tier < 3; tier++) {
      pen.fillStyle = ["#644e86", "#414273", "#272a4b"][tier];
      for (let x = -42; x < 427; x += 28) {
        const y = 426 + 107 * tier + 92 * rand();
        pen.beginPath();
        pen.moveTo(x - 134, 768);
        pen.lineTo(x, y);
        pen.lineTo(x + 147, 768);
        pen.fill();
      }
    }
    pen.strokeStyle = "#1d2149";
    pen.lineWidth = 5;
    for (let i = -5; i < 10; i++) {
      pen.beginPath();
      pen.moveTo(0, i * 96);
      pen.lineTo(384, i * 96 + 384);
      pen.moveTo(384, i * 96);
      pen.lineTo(0, i * 96 + 384);
      pen.stroke();
    }
    pen.translate(192, 295);
    pen.beginPath();
    pen.arc(0, 0, 136, 0, turn);
    pen.fillStyle = "#2e275d";
    pen.fill();
    pen.strokeStyle = "#ffdd81";
    pen.stroke();
    for (let i = 0; i < 8; i++) {
      pen.rotate(turn / 8);
      pen.fillStyle = i % 2 ? "#f89445" : "#fff2ab";
      pen.fill(new Path2D("M0 0 L-25 -26 L0 -121 L25 -26Z"));
    }
  });
  return new T.MeshBasicMaterial({ map, alphaTest: 0.4 });
}

function archway(room: T.Group, y: number, d: number, width: number) {
  const frame = group(room, 0, y, -d);
  const x = width / 2 - 0.14;
  for (const sign of [-1, 1]) {
    const post = group(frame, x * sign, 0, 0);
    cylinder(post, limestone, 0, 1.96, 0, 0.116, 0.149, 3.92, 10);
    for (const height of [0.19, 3.86]) {
      cylinder(post, oak, 0, height, 0, 0.21, 0.21, 0.31, 10);
      cylinder(post, gold, 0, height + 0.07, 0, 0.218, 0.218, 0.041, 10);
    }
    for (const edge of [false, true]) {
      const curveX = x * sign;
      const inset = edge ? 0.098 : 0;
      curve(
        post,
        edge ? gold : limestone,
        [
          [-sign * inset, 3.93, 0],
          [-curveX * 0.11 - sign * inset, 4.78, 0],
          [-curveX * 0.45, 5.51 - inset, 0],
          [-curveX, 5.99 - inset, 0],
        ],
        edge ? 0.036 : 0.12,
        12,
      );
    }
  }
  ball(frame, gold, 0, 5.96, 0, 0.173, 0.257, 0.173);
  star(frame, wick, 0, 5.94, 0.162, 0.136, 4);
}

function stair(room: T.Group, base: number, d: number) {
  const steps = 32;
  const depth = 10 / steps;
  const rise = depth * slope;
  const flight = group(room, 0, base, -d);
  for (let i = 0; i < steps; i++) {
    const z = -(i + 0.5) * depth;
    const top = (i + 0.5) * rise;
    block(flight, tread, 0, top - 0.15, z, 4.8, 0.3, depth);
    block(flight, limestone, 0, top - 0.024, z + depth / 2, 4.8, 0.048, 0.02);
    block(
      flight,
      runner,
      0,
      top - 0.113,
      z + 0.008,
      2.72,
      0.248,
      depth + 0.024,
    );
    for (const sign of [-1, 1]) {
      for (const edge of [1.18, 1.273]) {
        block(
          flight,
          gold,
          sign * edge,
          top - 0.069,
          z + 0.01,
          0.031,
          0.168,
          depth + 0.03,
        );
      }
    }
    bar(
      flight,
      gold,
      [-1.42, top + 0.027, z - depth / 2 + 0.023],
      [1.42, top + 0.027, z - depth / 2 + 0.023],
      0.017,
    );
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i <= 8; i++) {
      const post = group(flight, s * 2.08, i * 0.625, -i * 1.25);
      block(post, oak, 0, 0.45, 0, 0.12, 1, 0.12);
      cylinder(post, gold, 0, 0.85, 0, 0.124, 0.124, 0.09, 8);
      const litPost = i % 4 === 0;
      const cap = ball(post, litPost ? wick : gold, 0, 1.062, 0, 0.113);
      if (litPost) {
        markLantern(cap);
      }
    }
    for (const height of [0.28, 0.95]) {
      bar(
        flight,
        height === 0.95 ? oak : gold,
        [s * 2.08, height, 0],
        [s * 2.08, 5 + height, -10],
        height === 0.95 ? 0.069 : 0.029,
      );
    }
  }
}

function landing(
  room: T.Group,
  base: number,
  d: number,
  length: number,
  width: number,
) {
  const z = -(d + length / 2);
  block(room, tread, 0, base - 0.076, z, width, 0.14, length);
  block(room, runner, 0, base + 0.005, z, 2.72, 0.014, length);
  for (const side of [-1, 1]) {
    for (const edge of [1.18, 1.273]) {
      block(room, gold, edge * side, base + 0.014, z, 0.031, 0.004, length);
    }
  }
}

function walls(room: T.Group) {
  const stone = masonry(3.2, 2.4, 0xd1a9a8);
  const glass = lancet();
  const halo = radial(0xff8c32, 0.5);

  function span(
    base: number,
    start: number,
    end: number,
    climbing = false,
    parent = room,
    width = 4.8,
  ) {
    const corridor = group(parent, 0, base, -start);
    const length = end - start;
    const shell = group(corridor);
    // Shear the continuous masonry, not the individual windows or columns.
    // The string courses and ceiling follow the pitch of each staircase.
    if (climbing) {
      shell.matrixAutoUpdate = false;
      shell.matrix.makeShear(0, 0, 0, 0, 0, -slope);
    }
    const bays = Math.round(length / 3.2);
    for (const side of [-1, 1]) {
      const x = (side * width) / 2;
      block(
        shell,
        stone,
        x + side * 0.12,
        3.15,
        -length / 2,
        0.24,
        6.3,
        length,
      );
      block(shell, oak, x, 0.49, -length / 2, 0.091, 1.38, length);
      for (const height of [0.19, 1.19, 5.38]) {
        block(shell, gold, x, height, -length / 2, 0.122, 0.044, length);
      }
      for (let i = 0; i < bays; i++) {
        const d = ((i + 0.5) * length) / bays;
        const y = climbing ? d * slope : 0;
        const bay = group(corridor, x, y, -d);
        bay.rotation.y = (-side * Math.PI) / 2;
        panel(bay, glass, 0, 3.28, 0.044, 1.43, 3.24);
        block(bay, oak, 0, 1.63, 0.079, 1.62, 0.104, 0.153);
        block(bay, gold, 0, 1.67, 0.162, 1.654, 0.027, 0.024);
        panel(bay, halo, 0, 2.7, 0.084, 2.98, 3.6);
        for (const s of [-1, 1]) {
          bar(
            bay,
            limestone,
            [s * 0.737, 1.65, 0.04],
            [s * 0.737, 3.77, 0.04],
            0.057,
          );
          curve(
            bay,
            limestone,
            [
              [s * 0.737, 3.77, 0.04],
              [s * 0.597, 4.29, 0.04],
              [0, 4.94, 0.04],
            ],
            0.057,
            9,
          );
        }
      }
    }
    block(shell, vault, 0, ceiling + 0.115, -length / 2, width, 0.23, length);
    for (const x of [-1.28, 0, 1.28]) {
      block(shell, gold, x, ceiling, -length / 2, 0.046, 0.031, length);
    }
    for (let i = 0; i <= bays; i++) {
      if (!bays || (i === 0 && start !== 0)) {
        continue;
      }
      const d =
        i === bays ? length - 0.18 : Math.max(0.18, (i * length) / bays);
      const y = climbing ? d * slope : 0;
      archway(corridor, y, d, width);
      if (i % 2 === 1) {
        for (const s of [-1, 1]) {
          const x = s * (width / 2 - 0.297);
          const light = group(corridor, x, y + 2.94, -d);
          light.scale.set(0.75, 1, 0.75);
          bar(light, oak, [s * 0.26, 0.52, 0], [0, 0.52, 0], 0.033);
          bar(light, gold, [0, 0.51, 0], [0, 0.16, 0], 0.022);
          const bulb = cylinder(light, wick, 0, 0, 0, 0.133, 0.106, 0.383, 6);
          for (const end of [-1, 1]) {
            cylinder(
              light,
              oak,
              0,
              end * 0.229,
              0,
              0.141 - 0.05 * end,
              0.141 + 0.05 * end,
              0.119,
              6,
            );
          }
          markLantern(
            bulb,
            panel(light, halo, 0, 0, 0.151, 1.8, 1.8),
            panel(light, halo, 0, 0, -0.151, 1.8, 1.8),
          );
        }
      }
    }
  }

  function junction(
    base: number,
    d: number,
    floor: string,
    left: string,
    right: string,
  ) {
    const centre = group(room, 0, base, -d);
    block(centre, vault, 0, ceiling + 0.115, 0, 4.8, 0.23, 4.4);
    block(centre, runner, 0, 0.016, 0, 4.8, 0.006, 2.72);
    for (const s of [-1, 1]) {
      block(centre, gold, s * 1.88, 0.021, 1.24, 1.04, 0.007, 0.049);
      block(centre, gold, s * 1.88, 0.021, -1.24, 1.04, 0.007, 0.049);
      const hall = group(centre, s * 2.4, 0, 0);
      hall.rotation.y = (-s * Math.PI) / 2;
      landing(hall, 0, 0, 8.6, 4.4);
      span(0, 0, 8.6, false, hall, 4.4);
      block(hall, stone, 0, 5.35, -8.501, 4.4, 1.9, 0.198);
      for (const wing of [-1, 1]) {
        block(hall, stone, wing * 1.9, 2.2, -8.5, 0.6, 4.4, 0.2);
        block(hall, gold, wing * 1.68, 2.2, -8.36, 0.086, 4.4, 0.067);
      }
      panel(
        hall,
        inscription(s < 0 ? left : right),
        0,
        4.86,
        -8.337,
        3.59,
        0.636,
      );
    }
    cylinder(centre, vault, 0, 0.028, 0, 1.31, 1.31, 0.01, 48);
    cylinder(centre, gold, 0, 0.036, 0, 1.19, 1.19, 0.008, 48);
    cylinder(centre, vault, 0, 0.043, 0, 1.146, 1.146, 0.008, 48);
    const compass = star(centre, gold, 0, 0.052, 0, 1.02);
    compass.rotation.x = -Math.PI / 2;
    compass.scale.z = 0.09;
    const sign = group(centre, 0, 4.84, -2.05);
    block(sign, oak, 0, 0, 0, 4.28, 0.812, 0.145);
    panel(sign, inscription(left, floor, right), 0, 0, 0.076, 4.22, 0.754);
    for (const s of [-1, 1]) {
      bar(sign, gold, [1.246 * s, 0.38, 0], [1.246 * s, 1.46, 0], 0.028);
    }
  }

  span(0, 0, 4);
  span(0, 4, 14, true);
  span(5, 14, 20.8);
  span(5, 25.2, 26);
  span(5, 26, 36, true);
  span(10, 36, 36.8);
  span(10, 41.2, 41.5);
  junction(5, 23, "II", "Травология", "Чары");
  junction(10, 39, "III", "Башня звёзд", "Башня ветров");
  for (const side of [-1, 1]) {
    block(room, stone, side * 2.08, 12.21, -41.54, 0.64, 4.42, 0.26);
    block(room, gold, side * 1.78, 12.19, -41.353, 0.097, 4.38, 0.079);
    for (let i = 0; i < 5; i++) {
      star(room, wick, side * 2.06, 10.64 + i * 0.75, -41.32, 0.144);
    }
  }
  block(room, stone, 0, 15.31, -41.56, 4.8, 1.98, 0.3);
  panel(room, inscription("Сад светлячков"), 0, 13.89, -41.36, 3.54, 0.639);
  panel(
    room,
    inscription("Большой зал"),
    0,
    4.95,
    -0.79,
    3.64,
    0.644,
  ).rotation.y = Math.PI;
  return glass;
}

export function gallery() {
  const root = new T.Group();
  root.name = "Учебное крыло";
  const room = group(root);
  landing(room, 0, 0, 4, 4.8);
  stair(room, 0, 4);
  landing(room, 5, 14, 12, 4.8);
  stair(room, 5, 26);
  landing(room, 10, 36, 5.5, 4.8);
  const glass = walls(room);
  bake(room);
  const dust = new T.BufferGeometry();
  const particles = new T.BufferAttribute(
    new Float32Array(199 * 3),
    3,
  ).setUsage(T.DynamicDrawUsage);
  dust.setAttribute("position", particles);
  dust.boundingSphere = new T.Sphere(new T.Vector3(0, 7.5, -21), 24);
  root.add(
    new T.Points(
      dust,
      new T.PointsMaterial({
        size: 0.096,
        map: starMap,
        transparent: true,
        opacity: 0.84,
        color: 0xffdd94,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    ),
  );
  function update(time: number, darkness = 0) {
    tintWindow(glass, darkness, 1.11 + 0.114 * Math.sin(time * 0.887));
    for (let i = 0; i < particles.count; i++) {
      const d = 0.72 + i * 0.202;
      const base =
        T.MathUtils.clamp((d - 4) * slope, 0, 5) +
        T.MathUtils.clamp((d - 26) * slope, 0, 5);
      const a = i * 2.314 + time * 0.32;
      particles.setXYZ(
        i,
        1.86 * Math.cos(a),
        base + 2.84 + 1.67 * Math.sin(i + time * 0.53),
        -d,
      );
    }
    particles.needsUpdate = true;
  }
  update(0);
  return { root, update };
}
