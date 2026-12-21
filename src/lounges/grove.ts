import * as T from "three";
import { lightSprite, starMap } from "../art";
import {
  addHearth,
  armchair,
  fabrics,
  stairs,
  wayfinding,
} from "../commonRoom";
import type { House } from "../houses";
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
  surface,
  turn,
  type Point,
} from "../rooms/workshop";

type Finishes = ReturnType<typeof fabrics>;
const springLine = 6.68;

// The conservatory is enclosed: the forest in the glass hides the other
// wings of the castle even when the camera is right against the panes.
function moonGlass(roof: boolean) {
  const rand = rng(roof ? 938 : 517);
  const map = painting(1024, 512, (ctx) => {
    const sky = ctx.createLinearGradient(0, 0, 0, 512);
    sky.addColorStop(0, "#181c4c");
    sky.addColorStop(0.39, "#215882");
    sky.addColorStop(0.74, "#6eccc4");
    sky.addColorStop(1, "#e0eaa7");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 1024, 512);
    const moon = ctx.createRadialGradient(694, 128, 22, 694, 128, 226);
    moon.addColorStop(0, "#fff9cb");
    moon.addColorStop(0.04, "#ffefbb9c");
    moon.addColorStop(0.36, "#91eac844");
    moon.addColorStop(1, "#83decd00");
    ctx.fillStyle = moon;
    ctx.fillRect(0, 0, 1024, 512);
    ctx.fillStyle = "#fffbde";
    for (let i = 0; i < 720; i++) {
      const size = 0.4 + rand() ** 5 * 1.6;
      ctx.fillRect(rand() * 1024, rand() * 450, size, size);
    }
    if (!roof) {
      // Layer progressively nearer firs behind the leadwork.
      for (let layer = 0; layer < 3; layer++) {
        ctx.fillStyle = ["#467f8a88", "#18505dc0", "#113640"][layer];
        for (let x = -28; x < 1060; x += 11 + rand() * 22) {
          const y =
            116 + layer * 108 + rand() * 123 + 56 * Math.sin(0.014 * x + layer);
          ctx.beginPath();
          ctx.moveTo(x, y);
          for (const sign of [-1, 1]) {
            ctx.moveTo(x, y);
            for (let i = 1; i <= 9; i++) {
              const w = sign * (6 + i * 5 + rand() * 6);
              ctx.lineTo(x + w, y + i * 37);
              ctx.lineTo(x + w * 0.42, y + i * 37 - 8);
            }
            ctx.lineTo(x, 540);
          }
          ctx.fill();
        }
      }
    }
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#162b4199";
    for (let x = 0; x < 1024; x += 128) {
      ctx.strokeRect(x, 0, 128, 512);
      for (let y = 0; y < 512; y += 128) {
        ctx.beginPath();
        ctx.moveTo(x, y + 64);
        ctx.lineTo(x + 64, y);
        ctx.lineTo(x + 128, y + 64);
        ctx.lineTo(x + 64, y + 128);
        ctx.closePath();
        ctx.stroke();
        ctx.fillStyle = rand() > 0.5 ? "#ffedac18" : "#b9fff923";
        ctx.fill();
      }
    }
  });
  return new T.MeshBasicMaterial({ map, side: T.DoubleSide });
}

function mosaic(room: T.Group, p: Finishes) {
  const random = rng(731);
  const map = painting(768, 768, (pen) => {
    pen.fillStyle = "#443338";
    pen.fillRect(0, 0, 768, 768);
    pen.translate(384, 384);
    pen.rotate(Math.PI / 4);
    for (let i = -6; i < 6; i++) {
      for (let j = -6; j < 6; j++) {
        const x = i * 96;
        const y = j * 96;
        pen.fillStyle = (i + j) % 2 ? "#306059" : "#254348";
        pen.fillRect(x + 1, y + 1, 94, 94);
        pen.strokeStyle = "#e0c49557";
        pen.strokeRect(x + 6, y + 6, 84, 84);
        for (let n = 0; n < 100; n++) {
          pen.fillStyle = n % 2 ? "#bce3ba20" : "#0b172b32";
          pen.fillRect(x + 3 + random() * 88, y + 3 + random() * 88, 3, 1.4);
        }
        pen.fillStyle = "#c39451";
        pen.fillRect(x - 5, y - 5, 10, 10);
      }
    }
  });
  const tile = new T.MeshStandardMaterial({
    map,
    roughness: 0.36,
    bumpMap: map,
    bumpScale: 0.018,
  });
  panel(room, tile, 0, 0, -5.5, 9.6, 11).rotation.x = -Math.PI / 2;
  for (const side of [-1, 1]) {
    for (const border of [0.94, 1.05]) {
      block(room, p.gold, side * border, 0.003, -5.5, 0.023, 0.006, 11);
    }
  }
  const rug = mesh(
    room,
    new T.CircleGeometry(2.64, 72),
    p.carpet,
    1.46,
    0.014,
    -6.76,
  );
  rug.rotation.x = -Math.PI / 2;
  ring(room, p.gold, 1.46, 0.015, -6.76, 2.64, 0.014, true, 72);
}

function greenhouse(room: T.Group, p: Finishes) {
  const glass = moonGlass(false);
  const roof = new T.CylinderGeometry(
    1,
    1,
    11,
    36,
    1,
    true,
    -Math.PI / 2,
    Math.PI,
  );
  roof.scale(4.8, 1, 1.52).rotateX(-Math.PI / 2);
  mesh(room, roof, moonGlass(true), 0, springLine, -5.5);
  block(room, p.stone, 0, 5.7, 0.1, 9.6, 5, 0.2);
  block(room, p.beams, 0, 3.32, -0.05, 2.85, 0.24, 0.2);
  panel(room, p.window, 0, 5.5, -0.03, 2.29, 3.44).rotation.y = Math.PI;
  for (const s of [-1, 1]) {
    block(room, p.stone, 3 * s, 1.6, 0.1, 3.6, 3.2, 0.2);
    block(room, p.beams, 1.295 * s, 1.6, -0.037, 0.19, 3.2, 0.2);
    const side = group(room, 4.8 * s, 0, -5.5);
    side.rotation.y = (-s * Math.PI) / 2;
    block(side, p.green, 0, 0.63, -0.04, 11, 1.26, 0.08);
    panel(side, glass, 0, 3.97, 0, 11, 5.42);
    for (const y of [0.14, 1.25, 4.03, springLine]) {
      block(side, p.wood, 0, y, 0.022, 11, 0.135, 0.098);
      block(side, p.brass, 0, y, 0.083, 11, 0.021, 0.023);
    }
    for (let i = 0; i < 4; i++) {
      const x = -4.125 + i * 2.75;
      const frame = group(side, x, 4.05, 0.088);
      for (const sign of [-1, 1]) {
        curve(
          frame,
          p.brass,
          [
            [sign * 1.32, -0.43, 0],
            [sign * 1.18, 1.19, 0],
            [sign * 0.71, 2.04, 0],
            [0, 2.61, 0],
          ],
          0.052,
          14,
        );
      }
      ring(frame, p.gold, 0, 1.65, 0, 0.389, 0.03);
      bar(frame, p.brass, [0, 0, 0], [0, 1.25, 0], 0.037);
      ball(frame, p.light, 0, 1.65, 0, 0.081, 0.23, 0.081);
    }
  }
  for (let i = 0; i <= 4; i++) {
    const z = -0.08 - i * 2.71;
    for (const s of [-1, 1]) {
      block(room, p.wood, 4.72 * s, springLine / 2, z, 0.158, springLine, 0.19);
      block(
        room,
        p.gold,
        4.619 * s,
        springLine / 2,
        z,
        0.042,
        springLine,
        0.044,
      );
    }
    const rib: Point[] = [];
    for (let n = -12; n <= 12; n++) {
      const a = (n * Math.PI) / 24;
      const x = 4.72 * Math.sin(a);
      const y = springLine + 1.43 * Math.cos(a);
      rib.push([x, y, z]);
      if (i === 0 && n % 3 === 0) {
        block(room, p.brass, x, y, -5.5, 0.083, 0.079, 11);
      }
    }
    curve(room, p.wood, rib, 0.088, 30);
  }
}

// Shape each ring in the normal plane of the branch. Neighbouring ribs
// swell by different amounts along the trunk like the flutes in old bark.
function bough(
  parent: T.Group,
  bark: T.Material,
  route: Point[],
  width: number,
) {
  const path = new T.CatmullRomCurve3(
    route.map((point) => new T.Vector3(...point)),
  );
  const segments = width > 0.3 ? 26 : 13;
  const ribs = width > 0.3 ? 18 : 8;
  const wood = new T.TubeGeometry(path, segments, 1, ribs);
  const position = wood.attributes.position;
  const vertex = new T.Vector3();
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const axis = path.getPointAt(t);
    const radius = width * (1.28 - 1.18 * t + 0.07 * Math.sin(13 * t));
    for (let j = 0; j <= ribs; j++) {
      const index = i * (ribs + 1) + j;
      const scale =
        radius * (1 + 0.14 * Math.sin((turn * j * 3) / ribs + 5 * t));
      vertex
        .fromBufferAttribute(position, index)
        .sub(axis)
        .multiplyScalar(scale)
        .add(axis);
      position.setXYZ(index, vertex.x, vertex.y, vertex.z);
    }
  }
  wood.computeVertexNormals();
  mesh(parent, wood, bark, 0, 0, 0);
}

function foliage(room: T.Group, p: Finishes) {
  const random = rng(87071);
  const jade = surface(0x298659);
  jade.emissive.set(0x063621);
  const lime = surface(0x99db63);
  lime.emissive.set(0x283915);
  jade.side = lime.side = T.DoubleSide;
  const blade = new T.PlaneGeometry(1, 1, 2, 4);
  const pos = blade.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const t = pos.getY(i) + 0.5;
    const fold = i % 3 === 1 ? 0.095 : 0;
    pos.setXYZ(
      i,
      pos.getX(i) * Math.sin(Math.PI * t) * 0.46,
      t,
      fold + 0.24 * t * t,
    );
  }
  blade.computeVertexNormals();
  const nectar = lit(0xe7ff97, 2.4);
  const blush = surface(0xe58894);
  blush.emissive.set(0x6a1637);
  function leaves(parent: T.Group, at: Point, count: number, length: number) {
    for (let i = 0; i < count; i++) {
      const leaf = mesh(parent, blade, random() < 0.38 ? lime : jade, ...at);
      leaf.scale.setScalar(length * (0.54 + random() * 0.61));
      leaf.rotation.set(random() * 1.7 + 0.29, i * 2.4, random() * 0.7, "YXZ");
    }
  }
  function trail(x: number, y: number, z: number, length: number) {
    const points: Point[] = [];
    for (let i = 0; i <= 8; i++) {
      const a = i * 0.91;
      const stem: Point = [
        x + 0.125 * Math.sin(a),
        y - (length * i) / 8,
        z + 0.11 * Math.cos(a),
      ];
      points.push(stem);
      if (i > 0) {
        const leaf = mesh(room, blade, i % 3 ? jade : lime, ...stem);
        leaf.scale.setScalar(length * 0.13 + 0.077);
        leaf.rotation.set(2.42, a, 0.88, "YXZ");
      }
    }
    curve(room, p.green, points, 0.017, 13);
    const [u, v, w] = points[8];
    const bud = group(room, u, v, w);
    for (let j = 0; j < 5; j++) {
      const petal = group(bud);
      petal.rotation.y = (j * turn) / 5;
      ball(petal, blush, 0, -0.063, 0.07, 0.064, 0.114, 0.048).rotation.x =
        -0.36;
    }
    ball(bud, nectar, 0, -0.157, 0, 0.055, 0.08, 0.055);
  }
  return { leaves, trail, nectar };
}

function elder(room: T.Group, p: Finishes) {
  const { leaves, trail, nectar } = foliage(room, p);
  const trunk = group(room, 3.38, 0, -2.35);
  panel(trunk, p.shade, 0, 0.021, 0, 3.5, 3.5).rotation.x = -Math.PI / 2;
  cylinder(trunk, p.green, 0, 0.116, 0, 0.94, 0.814, 0.232, 32);
  ring(trunk, p.brass, 0, 0.24, 0, 0.924, 0.055, true);
  ring(trunk, p.gold, 0, 0.087, 0, 0.877, 0.021, true);
  bough(
    trunk,
    p.beams,
    [
      [0, 0.11, 0],
      [-0.24, 1.3, -0.07],
      [0.22, 2.42, 0.1],
      [0.04, 3.43, -0.19],
      [-0.69, 4.52, 0],
      [-0.93, 6.42, 0.39],
    ],
    0.53,
  );
  // A luminous seed sits in the hollow facing the armchairs.
  const hollow = group(trunk, -0.69, 1.26, -0.36);
  hollow.rotation.y = -2.13;
  ball(hollow, p.dark, 0, 0, -0.088, 0.293, 0.4, 0.198);
  ring(hollow, p.gold, 0, 0, 0.027, 0.267, 0.019).scale.y = 1.36;
  ball(hollow, nectar, 0, 0, 0.104, 0.1, 0.18, 0.103);
  for (const sign of [-1, 1]) {
    curve(
      hollow,
      p.brass,
      [
        [0, -0.52, -0.039],
        [sign * 0.204, -0.34, 0.03],
        [sign * 0.193, 0.12, 0.125],
        [0, 0.33, 0.081],
        [-sign * 0.117, 0.534, -0.14],
      ],
      0.022,
      16,
    );
  }
  for (let i = 0; i < 11; i++) {
    const root = group(trunk);
    root.rotation.y = (i * turn) / 11;
    bough(
      root,
      p.wood,
      [
        [0, 0.89, 0.25],
        [0.028, 0.49, 0.55],
        [0.143, 0.3, 0.82],
      ],
      0.17,
    );
    leaves(root, [0, 0.24, 0.68], 9, 0.43 + (i % 3) * 0.12);
    ball(root, nectar, 0.13, 0.37, 0.81, 0.047);
  }
  for (let i = 0; i < 9; i++) {
    const angle = i * 2.4;
    const end: Point = [
      1.49 + 2.28 * Math.cos(angle),
      4.25 + (i % 4) * 0.61,
      -2.91 + 1.79 * Math.sin(angle),
    ];
    const fork: Point = [
      2.6 + 0.88 * Math.cos(angle),
      3.49 + (i % 4) * 0.54,
      -2.6 + 0.72 * Math.sin(angle),
    ];
    const bud: Point = [end[0] - 0.42, end[1] + 0.72, end[2] - 0.67];
    bough(
      room,
      p.beams,
      [[3.48, 2.19 + i * 0.13, -2.32], fork, end, bud],
      0.229,
    );
    leaves(room, fork, 16, 0.85);
    leaves(room, end, 24, 1.05);
    leaves(room, bud, 19, 0.87);
    trail(...end, 1.12 + (i % 3) * 0.39);
  }
  // Trailing vines turn the glass ribs into living trellises.
  for (const s of [-1, 1]) {
    for (let i = 0; i < 14; i++) {
      const z = -0.38 - 0.77 * i;
      const x = 4.55 * s;
      leaves(room, [x, 6.62, z], 11, 0.64);
      const aboveSteps = s < 0 && z < -5;
      trail(x, 6.72, z, aboveSteps ? 0.5 : 1.48 + 0.74 * Math.cos(i));
    }
  }
  for (const y of [2.83, 6.46]) {
    const garden = group(room, -2.61, y, -10.65);
    block(garden, p.wood, 0, 0, 0, 2.07, 0.1, 0.46);
    for (const x of [-0.69, 0, 0.69]) {
      cylinder(garden, p.green, x, 0.21, 0, 0.26, 0.17, 0.32);
      ring(garden, p.gold, x, 0.35, 0, 0.26, 0.024, true);
      leaves(garden, [x, 0.34, 0], 13, 0.61);
    }
  }
}

function fireflies(root: T.Group) {
  const geometry = new T.BufferGeometry();
  const positions = new T.Float32BufferAttribute(new Float32Array(84 * 3), 3);
  const colors = new T.Float32BufferAttribute(
    new Float32Array(positions.count * 3),
    3,
  );
  geometry.setAttribute("position", positions);
  geometry.setAttribute("color", colors);
  geometry.boundingSphere = new T.Sphere(new T.Vector3(0, 3, -5), 8);
  const lights = new T.Points(
    geometry,
    new T.PointsMaterial({
      map: starMap,
      size: 0.14,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  root.add(lights);
  const glimmer = lightSprite(0xd0ff67, 2.65, 0.35);
  glimmer.position.set(2.47, 1.26, -2.85);
  root.add(glimmer);
  return (time: number) => {
    for (let i = 0; i < positions.count; i++) {
      const a = time * (0.21 + (i % 5) * 0.14) + i * 2.53;
      const radius = 0.87 + (i % 9) * 0.26;
      const y = 2.15 + 1.46 * Math.cos(time * 0.49 + i * 1.41) + (i % 3);
      positions.setXYZ(
        i,
        1.07 + radius * Math.cos(a),
        y,
        -4.76 + radius * Math.sin(a),
      );
      const pulse = (1 + Math.sin(time * 2.1 + i * 3.84)) ** 2;
      colors.setXYZ(i, 0.93 * pulse, pulse, 0.29 * pulse);
    }
    positions.needsUpdate = true;
    colors.needsUpdate = true;
    glimmer.material.opacity = 0.23 + 0.081 * Math.sin(time * 1.64);
  };
}

// A pair of lobes shares a hinge, the two wings beat in opposition.
function butterflies(root: T.Group) {
  const wing = new T.Shape();
  wing.moveTo(0, 0);
  wing.bezierCurveTo(0.036, 0.113, 0.25, 0.22, 0.204, 0.076);
  wing.quadraticCurveTo(0.183, 0.018, 0.102, 0.008);
  wing.bezierCurveTo(0.212, -0.036, 0.134, -0.195, 0.044, -0.104);
  wing.lineTo(0, 0);
  const material = lit(0xffffff, 1.9);
  material.side = T.DoubleSide;
  const swarm = new T.InstancedMesh(new T.ShapeGeometry(wing, 7), material, 36);
  const colours = [0xffd56c, 0x68ffd1, 0xff8ad1, 0xc0fd77];
  for (let i = 0; i < swarm.count; i++) {
    swarm.setColorAt(i, new T.Color(colours[(i >> 1) % colours.length]));
  }
  swarm.boundingSphere = new T.Sphere(new T.Vector3(1, 2, -5), 6);
  root.add(swarm);
  const pose = new T.Object3D();
  return (time: number, spell: number) => {
    swarm.visible = spell > 0;
    if (!swarm.visible) {
      return;
    }
    for (let i = 0; i < swarm.count / 2; i++) {
      const t = T.MathUtils.clamp((1 - spell) * 1.48 - i * 0.025, 0, 1);
      const wingbeat = Math.sin(time * 16.8 + i * 1.27);
      const spread = Math.sin(t * Math.PI);
      const angle = i * 2.58 + time * 1.89;
      pose.position.set(
        2.62 + spread * (2.25 * Math.cos(angle) - 1.48),
        1.26 + spread * (1.71 + 0.93 * Math.sin(2.35 * angle)),
        -2.77 + spread * (-2.54 + 2.42 * Math.sin(angle)),
      );
      pose.scale.setScalar(Math.min(1, spread * 4.35));
      for (let j = 0; j < 2; j++) {
        pose.rotation.set(
          0.16,
          Math.PI * j + (1 - 2 * j) * (0.47 + 0.85 * wingbeat),
          0.44 * Math.cos(angle),
          "ZXY",
        );
        pose.updateMatrix();
        swarm.setMatrixAt(i * 2 + j, pose.matrix);
      }
    }
    swarm.instanceMatrix.needsUpdate = true;
  };
}

export function grove(house: House) {
  const root = new T.Group();
  root.name = "Оранжерея · " + house.name;
  const room = group(root);
  const p = fabrics(house);
  mosaic(room, p);
  greenhouse(room, p);
  elder(room, p);
  stairs(room, p, -1);
  wayfinding(room, p, house, false, 1);
  wayfinding(room, p, house, true, -1);
  armchair(room, p, -5.0, 2.68, 2.7);
  armchair(room, p, -9.2, 0.62, 2.1);
  bake(room);
  const fire = addHearth(root, p, 1, -7.2);
  const swarm = fireflies(root);
  const flutter = butterflies(root);
  function update(time: number, spell = 0) {
    fire(time);
    swarm(time);
    flutter(time, spell);
  }
  update(0);
  return { root, update };
}
