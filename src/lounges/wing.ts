import * as T from "three";
import { commonRoom } from "../commonRoom";
import { lightSprite, starMap } from "../art";
import type { House } from "../houses";
import {
  bake,
  ball,
  bar,
  block,
  curve,
  cylinder,
  group,
  lathe,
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

const gold = surface(0xffc15e, 0.61, 0.31);
gold.emissive.set(0x692b06);
const copper = surface(0xb96236, 0.63, 0.37);
copper.emissive.set(0x371709);
const enamel = surface(0x9f142a, 0.27, 0.29);
const ink = surface(0x221d34, 0.33, 0.39);
const thread = lit(0xffcc66, 1.52);

function quill() {
  const shape = new T.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(0.13, 0.17, 0.73, 0.13, 1, 0);
  shape.quadraticCurveTo(0.86, -0.056, 0.69, -0.082);
  shape.lineTo(0.59, -0.049);
  shape.lineTo(0.63, -0.093);
  shape.bezierCurveTo(0.37, -0.139, 0.11, -0.11, 0, 0);
  return new T.ExtrudeGeometry(shape, {
    bevelSize: 0.008,
    bevelThickness: 0.01,
    bevelSegments: 1,
    depth: 0.011,
    curveSegments: 6,
  }).rotateX(Math.PI / 2);
}
const vane = quill();

// The vanes share one die. Each feather pivots around its narrow end.
function feather(
  parent: T.Group,
  length: number,
  sweep: number,
  metal: T.Material,
) {
  const joint = group(parent);
  joint.rotation.y = sweep;
  mesh(joint, vane, metal, 0, 0, 0).scale.set(length, 1, 1);
  bar(
    joint,
    metal === gold ? copper : gold,
    [0, 0, 0],
    [length * 0.86, 0, 0],
    0.014,
  );
  return joint;
}

function pinions(falcon: T.Group, side: number) {
  const joint = group(falcon, 0.23 * side, 0, 0.145);
  joint.scale.x = side;
  const arm = group(joint);
  bar(arm, copper, [0, 0, 0], [0.83, 0.04, 0.12], 0.104);
  bar(arm, gold, [0, 0, 0.086], [0.83, 0.035, 0.206], 0.042);
  for (let i = 0; i < 6; i++) {
    const plume = feather(
      arm,
      0.71 + i * 0.051,
      1.58 - i * 0.096,
      i % 3 === 0 ? copper : gold,
    );
    plume.position.set(0.1 + i * 0.133, i * 0.007, 0.018 * i);
    plume.rotation.z = 0.07;
    ball(arm, thread, 0.096 + i * 0.119, 0.012, 0.14 + i * 0.018, 0.026);
  }
  bake(arm);

  const wrist = group(joint, 0.83, 0.04, 0.12);
  for (let i = 0; i < 8; i++) {
    const plume = feather(
      wrist,
      1.05 + 0.38 * Math.sin(i * 0.31),
      1.01 - i * 0.16,
      i === 1 || i === 5 ? copper : gold,
    );
    plume.position.set(i * 0.035, i * 0.02, 0);
    plume.rotation.z = 0.048 * i;
  }
  for (const sign of [-1, 1]) {
    ring(wrist, gold, 0, sign * 0.127, 0, 0.133, 0.028, true);
  }
  cylinder(wrist, copper, 0, 0, 0, 0.12, 0.12, 0.27);
  ball(wrist, thread, 0, -0.143, 0, 0.067);
  bake(wrist);

  return (phase: number) => {
    joint.rotation.set(
      -0.49,
      0.03 + 0.058 * Math.cos(phase),
      0.17 + 0.267 * Math.sin(phase),
      "YZX",
    );
    wrist.rotation.z = 0.254 * Math.sin(phase - 0.91);
    wrist.rotation.y = 0.134 * Math.cos(phase + 0.49);
  };
}

function clockworkFalcon(root: T.Group) {
  const falcon = group(root);
  const body = group(falcon);
  ball(body, enamel, 0, 0, -0.095, 0.311, 0.33, 0.79);
  for (const z of [-0.62, -0.46, -0.31, 0.015, 0.248]) {
    const radius = 0.323 * Math.sqrt(1 - ((z + 0.095) / 0.79) ** 2);
    ring(body, gold, 0, 0, z, radius, 0.022);
  }
  for (const side of [-1, 1]) {
    const cog = group(body, side * 0.295, 0, -0.147);
    cog.rotation.y = (side * Math.PI) / 2;
    ring(cog, copper, 0, 0, 0, 0.201, 0.043);
    for (let i = 0; i < 10; i++) {
      const tooth = group(cog);
      tooth.rotation.z = (turn * i) / 10;
      block(tooth, gold, 0, 0.19, 0.022, 0.062, 0.114, 0.045);
    }
    ball(cog, gold, 0, 0, 0.039, 0.083, 0.083, 0.047);
    for (let i = 0; i < 3; i++) {
      const plume = feather(
        body,
        0.826 - 0.06 * i,
        Math.PI / 2 - side * (0.1 + 0.211 * i),
        i === 1 ? enamel : gold,
      );
      plume.position.set(0.065 * side, 0.026 * i, -0.589);
      plume.rotation.z = 0.096;
    }
  }

  ball(body, gold, 0, 0.042, 0.478, 0.265, 0.262, 0.279);
  ball(body, ink, 0, 0.025, 0.605, 0.258, 0.179, 0.169);
  for (const side of [-1, 1]) {
    const eye = group(body, side * 0.14, 0.016, 0.75);
    eye.rotation.y = side * 0.389;
    ball(eye, thread, 0, 0, 0, 0.046);
    ring(eye, copper, 0, 0, 0, 0.061, 0.016);
    bar(body, gold, [0, 0.052, 0.8], [side * 0.27, 0.155, 0.615], 0.043);
  }
  const beak = cylinder(body, gold, 0, -0.071, 0.825, 0, 0.094, 0.258, 6);
  beak.rotation.x = 2.09;
  ring(body, gold, 0, -0.167, 0.566, 0.085, 0.021);
  ball(body, thread, 0, -0.167, 0.568, 0.066);
  bake(body);
  const left = pinions(falcon, -1);
  const right = pinions(falcon, 1);
  const gust = flightCourt(root);
  return (time: number, spell: number) => {
    const bank = (1 - spell) * turn;
    const wind = Math.sin(bank / 2);
    const phase = time * 2.18 + bank * 4;
    const sweep = Math.sin(bank);
    falcon.position.set(
      -1.01 + 0.254 * Math.sin(time * 0.58) + wind * 1.21 * sweep,
      3.49 +
        0.134 * Math.cos(phase) -
        0.83 * wind +
        0.25 * wind * Math.sin(2 * bank),
      -5.73 + 0.56 * Math.cos(time * 0.58) + 1.24 * wind * Math.cos(bank),
    );
    falcon.rotation.set(
      0.076 + 0.037 * Math.sin(phase) - 0.27 * sweep,
      0.27 * Math.cos(time * 0.58) + 0.47 * Math.cos(bank) * wind,
      0.089 * Math.sin(time * 0.58) - 0.58 * sweep,
    );
    gust(time, wind);
    left(phase);
    right(phase);
  };
}

// Feather tips and ember trails rise from the inlaid launch circle.
function flightCourt(root: T.Group) {
  const court = group(root, -0.856, 0, -5.27);
  const trim = group(court);
  ring(trim, gold, 0, 0.023, 0, 2.964, 0.018, true, 72);
  for (let i = 0; i < 16; i++) {
    const mark = group(trim);
    mark.rotation.y = (i * turn) / 16;
    star(
      mark,
      gold,
      0,
      0.022,
      2.974,
      i % 4 === 0 ? 0.152 : 0.061,
      4,
    ).rotation.x = -Math.PI / 2;
  }
  bake(trim);
  const vanes = new T.InstancedMesh(vane, gold, 36);
  const flecks = new T.BufferGeometry();
  const sparks = new T.Float32BufferAttribute(new Float32Array(3 * 144), 3);
  flecks.setAttribute("position", sparks);
  const blaze = new T.Points(
    flecks,
    new T.PointsMaterial({
      color: 0xffbf4f,
      map: starMap,
      size: 0.14,
      depthWrite: false,
      transparent: true,
      blending: T.AdditiveBlending,
    }),
  );
  const bounds = new T.Sphere(new T.Vector3(0, 2, 0), 5);
  vanes.boundingSphere = bounds;
  flecks.boundingSphere = bounds;
  court.add(vanes, blaze);
  const ringLight = lightSprite(0xff9a18, 3.8, 0.4);
  ringLight.position.set(-0.2, 0.12, 0);
  court.add(ringLight);
  const pivot = new T.Object3D();
  return (time: number, wind: number) => {
    vanes.visible = wind > 0.001;
    blaze.visible = vanes.visible;
    ringLight.visible = vanes.visible;
    if (!vanes.visible) {
      return;
    }
    ringLight.material.opacity = wind * 0.68;
    for (let i = 0; i < sparks.count; i++) {
      const progress = (i * 0.371 + time * 0.38) % 1;
      const angle = time * 1.65 + progress * 2.83 + i * 2.7;
      const radius = 2.76 - 1.38 * progress;
      const x = radius * Math.cos(angle);
      const y = 0.11 + progress * 4.12 * wind;
      const z = radius * Math.sin(angle);
      sparks.setXYZ(i, x, y, z);
      if (i < vanes.count) {
        pivot.position.set(x, y, z);
        pivot.rotation.set(time * 1.3 + i, -angle, 0.53 + progress, "YXZ");
        const weight = wind * Math.sin(Math.PI * progress);
        pivot.scale.set(0.5 * weight, 0.7 * weight, 0.53 * weight);
        pivot.updateMatrix();
        vanes.setMatrixAt(i, pivot.matrix);
      }
    }
    vanes.instanceMatrix.needsUpdate = true;
    sparks.needsUpdate = true;
    blaze.material.opacity = wind;
  };
}

function skyChart() {
  const random = rng(1728);
  const map = painting(768, 448, (pen) => {
    const stain = pen.createRadialGradient(359, 212, 88, 361, 219, 437);
    stain.addColorStop(0, "#ffeab1");
    stain.addColorStop(0.87, "#daae65");
    stain.addColorStop(1, "#96512a");
    pen.fillStyle = stain;
    pen.fillRect(0, 0, 768, 448);
    for (let i = 0; i < 3800; i++) {
      pen.fillStyle = i % 2 ? "#76341423" : "#ffeda338";
      pen.fillRect(random() * 768, random() * 448, random() * 5, 2);
    }
    pen.lineWidth = 3;
    pen.strokeStyle = "#894022";
    pen.strokeRect(17, 21, 734, 406);
    pen.strokeRect(23, 27, 722, 394);
    pen.strokeStyle = "#47393085";
    for (let i = 0; i < 64; i++) {
      const x = random() * 571 + 50;
      const y = 95 + 117 * Math.sin(x * 0.009) + random() * 123;
      if (y < 51) continue;
      pen.beginPath();
      pen.moveTo(x - 25, y + 52);
      pen.lineTo(x, y);
      pen.lineTo(x + 31, y + 52);
      pen.fillStyle = "#a48053";
      pen.fill();
      pen.stroke();
    }
    pen.lineWidth = 6;
    pen.strokeStyle = "#a22e29";
    pen.setLineDash([11, 9]);
    pen.stroke(
      new Path2D(
        "M92 344C84 250 337 319 207 141S424 74 476 197S496 387 657 295",
      ),
    );
    pen.setLineDash([]);
    pen.translate(639, 120);
    pen.lineWidth = 3;
    pen.beginPath();
    pen.arc(0, 0, 59, 0, turn);
    pen.stroke();
    for (let i = 0; i < 8; i++) {
      pen.rotate(Math.PI / 4);
      pen.fillStyle = i % 2 ? "#924324" : "#273454";
      pen.fill(new Path2D("M0 0L-16 17L0 76L16 17Z"));
    }
  });
  return new T.MeshStandardMaterial({
    map,
    emissiveMap: map,
    emissive: 0x735638,
  });
}

function trophies(room: T.Group) {
  const ledge = group(room, -3.07, 2.38, -10.65);
  block(ledge, ink, 0, 0, 0, 2.49, 0.139, 0.43);
  block(ledge, gold, 0, 0, 0.221, 2.5, 0.034, 0.012);
  for (const i of [-1, 0, 1]) {
    const cup = group(ledge, i * 0.742, 0.065, 0);
    cup.scale.setScalar(i === 0 ? 1 : 0.763);
    block(cup, enamel, 0, 0.087, 0, 0.425, 0.174, 0.417);
    block(cup, gold, 0, 0.088, 0.212, 0.29, 0.079, 0.014);
    lathe(
      cup,
      gold,
      [
        [0.164, 0.174],
        [0.16, 0.224],
        [0.054, 0.28],
        [0.047, 0.446],
        [0.2, 0.564],
        [0.241, 0.788],
        [0.211, 0.788],
        [0.183, 0.599],
        [0, 0.513],
      ],
      24,
    );
    ring(cup, copper, 0, 0.73, 0, 0.24, 0.019, true);
    for (const side of [-1, 1]) {
      curve(
        cup,
        gold,
        [
          [0.225 * side, 0.74, 0],
          [0.344 * side, 0.741, 0],
          [0.319 * side, 0.589, 0],
          [0.145 * side, 0.508, 0],
        ],
        0.025,
        12,
      );
    }
    star(cup, enamel, 0, 0.653, 0.23, 0.063, 4);
  }
}

function expedition(room: T.Group) {
  const chart = group(room, 1.995, 1.345, -6.807);
  chart.rotation.y = -Math.PI / 2;
  panel(chart, skyChart(), 0, 0, 0, 2.17, 1.26);
  for (const s of [-1, 1]) {
    bar(chart, copper, [-1.171, s * 0.636, 0], [1.171, s * 0.636, 0], 0.066);
    for (const x of [-1.183, 1.183]) {
      ball(chart, gold, x, 0.636 * s, 0, 0.077);
    }
  }
  const crest = group(room, -3.19, 5.87, -10.784);
  block(crest, enamel, 0, 0, 0, 1.616, 3.019, 0.037);
  for (const s of [-1, 1]) {
    block(crest, gold, s * 0.737, 0, 0.022, 0.027, 3.019, 0.011);
    const flank = group(crest, s * 0.12, 0, 0.082);
    flank.scale.x = s;
    flank.rotation.x = Math.PI / 2;
    for (let i = 0; i < 5; i++) {
      const plume = feather(flank, 1.13 - 0.141 * i, 0.658 - 0.09 * i, gold);
      plume.position.set(0, i * 0.016, i * 0.201 - 0.26);
    }
  }
  star(crest, thread, 0, 0, 0.119, 0.28);
}

export function wing(house: House) {
  const { root, update: fire } = commonRoom(house);
  const display = group(root);
  expedition(display);
  trophies(display);
  bake(display);
  const fly = clockworkFalcon(root);
  function update(time: number, spell = 0) {
    fire(time);
    fly(time, spell);
  }
  update(0);
  return { root, update };
}
