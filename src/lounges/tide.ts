import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import {
  addHearth,
  armchair,
  fabrics,
  stairs,
  wayfinding,
} from "../commonRoom";
import type { House } from "../houses";
import { lantern } from "../rooms/decor";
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

type Decor = ReturnType<typeof fabrics>;
type Port = [depth: number, height: number, radius: number];

// Coordinates are measured along the two sides of the hull. The port
// windows rise with the staircase. The largest one faces the helm.
const port: Port[] = [
  [1.94, 3.54, 1.12],
  [5.3, 5.12, 1.27],
  [9.24, 6.27, 1.03],
];
const starboard: Port[] = [
  [5.87, 2.41, 1.66],
  [9.42, 2.68, 1.123],
  [5.87, 6.36, 1.18],
];

function decking(p: Decor, time: T.IUniform<number>) {
  const boards = painting(768, 768, (ctx) => {
    const random = rng(14);
    ctx.fillStyle = "#130f1f";
    ctx.fillRect(0, 0, 768, 768);
    const grain = p.wood.map!.image as HTMLCanvasElement;
    for (let i = 0; i < 10; i++) {
      const y = i * 76.8;
      const seam = 90 + random() * 580;
      for (const [a, b] of [
        [0, seam],
        [seam, 768],
      ]) {
        ctx.globalAlpha = 0.56 + random() * 0.42;
        ctx.drawImage(
          grain,
          0,
          random() * 100,
          512,
          142,
          a + 1,
          y + 1,
          b - a - 2,
          74.9,
        );
        ctx.fillStyle = "#ffcc7959";
        ctx.fillRect(a + 2, y + 2, b - a - 4, 2);
        for (const x of [a + 7, b - 7]) {
          for (const row of [14, 61]) {
            ctx.fillStyle = "#21141a";
            ctx.beginPath();
            ctx.arc(x, y + row, 2.2, 0, turn);
            ctx.fill();
          }
        }
      }
    }
  });
  const plank = new T.MeshStandardMaterial({
    map: boards,
    bumpMap: boards,
    bumpScale: 0.036,
    roughness: 0.55,
  });
  // Project one continuous moving field across the deck and the curved
  // ceiling. Baking makes the vertex positions local to the whole cabin.
  plank.onBeforeCompile = (shader) => {
    shader.uniforms.underwaterTime = time;
    shader.vertexShader =
      "varying vec3 cabin;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
      #include <begin_vertex>
      cabin = position;
    `,
      );
    shader.fragmentShader =
      "varying vec3 cabin; uniform float underwaterTime;\n" +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
      vec2 uvWater = cabin.xz * vec2(3.2,4.55) + vec2(2.6,-2.1)*cabin.y;
      float drift = underwaterTime * 0.63;
      uvWater += sin(uvWater.yx*0.67+drift)*0.84 + cos(uvWater*0.33-drift)*0.56;
      float ripple = sin(uvWater.x+drift) + sin(uvWater.y-drift)
                   + cos(uvWater.x*0.75-uvWater.y*0.65+0.51*drift);
      float light = 0.065 / (0.085 + abs(ripple));
      float wash = 0.31 + 0.59*smoothstep(-1.6,4.5,cabin.x) + 0.17*sin(drift+cabin.z);
      outgoingLight += vec3(0.027,0.44,0.56) * (0.21 + light) * wash;
      #include <opaque_fragment>
    `,
      );
  };
  return plank;
}

function deepWater() {
  const water = painting(768, 768, (ctx) => {
    const blue = ctx.createLinearGradient(0, 0, 0, 768);
    blue.addColorStop(0, "#b5fff8");
    blue.addColorStop(0.22, "#34d9eb");
    blue.addColorStop(0.56, "#097db7");
    blue.addColorStop(0.85, "#0a376d");
    blue.addColorStop(1, "#112550");
    ctx.fillStyle = blue;
    ctx.fillRect(0, 0, 768, 768);
    const random = rng(18);
    for (let i = 0; i < 30; i++) {
      const x = random() * 920 - 60;
      const width = random() * 36;
      const ray = ctx.createLinearGradient(0, 0, 0, 676);
      ray.addColorStop(0, "#d1fff95e");
      ray.addColorStop(1, "#52ffed00");
      ctx.fillStyle = ray;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + width, 0);
      ctx.lineTo(x - 193 + 1.85 * width, 728);
      ctx.lineTo(x - 193, 728);
      ctx.fill();
    }
    for (let i = 0; i < 400; i++) {
      ctx.fillStyle = i % 4 ? "#ddffff5c" : "#34fbee5c";
      ctx.beginPath();
      ctx.arc(random() * 768, random() * 768, random() ** 3 * 3 + 0.5, 0, turn);
      ctx.fill();
    }
    for (let i = 0; i < 70; i++) {
      const x = random() * 768;
      const y = 610 + random() * 110;
      const height = 35 + random() * 172;
      ctx.fillStyle = i % 2 ? "#103f6a96" : "#12355ba8";
      ctx.beginPath();
      ctx.moveTo(x, 768);
      ctx.bezierCurveTo(x - 83, y, x + 29, y - 44, x - 7, y - height);
      ctx.bezierCurveTo(x + 58, y - 36, x - 41, y + 11, x + 28, 768);
      ctx.fill();
    }
  });
  return new T.MeshBasicMaterial({ map: water, side: T.DoubleSide });
}

function reef(frame: T.Group, p: Decor, coral: T.Material, seed: number) {
  const random = rng(seed);
  for (const s of [-1, 1]) {
    const branch = group(frame, s * 0.604, -0.81, -0.31);
    branch.rotation.z = -s * 0.26;
    branch.scale.setScalar(0.72 + random() * 0.43);
    bar(branch, coral, [0, 0, 0], [0, 0.505, 0], 0.042);
    for (let j = 0; j < 5; j++) {
      const a = j % 2 ? -1 : 1;
      const x = a * (0.1 + random() * 0.11);
      const y = 0.097 * j;
      const top = y + 0.121 + random() * 0.129;
      curve(
        branch,
        coral,
        [
          [0, y, 0],
          [x, y + 0.082, 0],
          [x, top, 0],
        ],
        0.024,
        6,
      );
      ball(branch, coral, x, top, 0, 0.024);
    }
    for (let j = 0; j < 6; j++) {
      const blade = ball(
        frame,
        j % 2 ? p.green : p.lining,
        s * (0.32 + j * 0.085),
        -0.724,
        -0.62,
        0.062,
        0.28 + random() * 0.25,
        0.021,
      );
      blade.rotation.z = random() * 0.98 - 0.49;
    }
  }
  for (let i = -5; i <= 5; i++) {
    ball(
      frame,
      i % 2 ? p.midnight : p.iron,
      i * 0.148,
      -0.95 + 0.53 * (i * 0.14) ** 2,
      -0.165,
      0.186,
      0.145 + random() * 0.13,
      0.127,
    );
  }
}

// Cut real holes in the wall and close each recess with its own deep
// backing. The same brass lip then masks fish at oblique camera angles.
function portholes(room: T.Group, p: Decor, plank: T.Material) {
  const windows: T.Matrix4[] = [];
  const water = deepWater();
  const coral = surface(0xff6253);
  coral.emissive.setHex(0x671f29);
  for (const side of [-1, 1]) {
    const wall = group(room, side * 4.8, 0, -5.5);
    wall.rotation.y = (-side * Math.PI) / 2;
    const shape = new T.Shape();
    shape.moveTo(-5.5, 0);
    shape.lineTo(5.5, 0);
    shape.lineTo(5.5, 8.2);
    shape.lineTo(-5.5, 8.2);
    shape.closePath();
    for (const [depth, y, r] of side === 1 ? starboard : port) {
      const x = (5.5 - depth) * side;
      const hole = new T.Path();
      hole.absarc(x, y, r, 0, turn, true);
      shape.holes.push(hole);
      const frame = group(wall, x, y, 0);
      frame.scale.setScalar(r);
      // Continue the sea around the recess so even a grazing view through
      // the glass catches light from above, with no dark tube at the sides.
      const tunnel = new T.CylinderGeometry(1.05, 1.05, 1.12, 48, 1, true);
      tunnel.rotateX(Math.PI / 2);
      const points = tunnel.getAttribute("position");
      const uv = tunnel.getAttribute("uv");
      for (let i = 0; i < uv.count; i++) {
        uv.setXY(i, 0.5 + points.getX(i) / 2.106, 0.5 + points.getY(i) / 2.106);
      }
      mesh(frame, tunnel, water, 0, 0, -0.54);
      panel(frame, water, 0, 0, -1.092, 2.106, 2.106);
      ring(frame, p.brass, 0, 0, 0.014, 1.018, 0.092, false, 48);
      ring(frame, p.gold, 0, 0, 0.086, 0.954, 0.016);
      ring(frame, p.gold, 0, 0, 0.086, 1.084, 0.016);
      for (let i = 0; i < 16; i++) {
        const a = (i * turn) / 16;
        ball(
          frame,
          p.gold,
          Math.sin(a) * 1.018,
          Math.cos(a) * 1.018,
          0.104,
          0.023,
        );
      }
      reef(frame, p, coral, windows.length + 19);
      frame.updateWorldMatrix(true, false);
      windows.push(frame.matrixWorld.clone());
    }
    const panels = new T.ShapeGeometry(shape, 25);
    const uv = panels.getAttribute("uv");
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) / 4.3, uv.getY(i) / 2.8);
    }
    mesh(wall, panels, plank, 0, 0, 0);
  }
  return windows;
}

function angelfish() {
  const skins: T.BufferGeometry[] = [];
  function scale(
    x: number,
    y: number,
    z: number,
    rx: number,
    ry: number,
    rz: number,
    tint: number,
    tilt = 0,
  ) {
    const radius = Math.max(rx, ry, rz);
    const segments = radius > 0.3 ? 12 : radius > 0.05 ? 8 : 5;
    const patch = new T.SphereGeometry(1, segments, Math.ceil(segments * 0.6));
    patch.scale(rx, ry, rz).rotateZ(tilt).translate(x, y, z);
    const points = patch.getAttribute("position");
    const color = new T.Color(tint);
    const values = new Float32Array(points.count * 3);
    const shade = new T.Color();
    for (let i = 0; i < points.count; i++) {
      const gleam = 0.83 + points.getY(i) * 1.65;
      shade
        .copy(color)
        .multiplyScalar(gleam)
        .toArray(values, 3 * i);
    }
    patch.setAttribute("color", new T.BufferAttribute(values, 3));
    skins.push(patch);
  }
  scale(0, 0, 0, 0.358, 0.19, 0.108, 0xff842a);
  scale(0.126, 0, 0, 0.059, 0.191, 0.112, 0xffedb5);
  scale(-0.177, 0, 0, 0.043, 0.173, 0.099, 0xffedb5);
  for (const s of [-1, 1]) {
    scale(-0.392, 0.067 * s, 0, 0.162, 0.059, 0.031, 0xff7034, -s * 0.68);
    scale(-0.137, 0.169 * s, 0, 0.168, 0.052, 0.021, 0xffaa24, -s * 0.44);
    scale(0.214, 0.043, s * 0.081, 0.039, 0.039, 0.024, 0x151437);
    scale(0.223, 0.053, s * 0.104, 0.012, 0.012, 0.009, 0xffffff);
  }
  return mergeGeometries(skins);
}

function shoals(
  root: T.Group,
  windows: T.Matrix4[],
  clock: T.IUniform<number>,
) {
  const perPort = 4;
  const scales = new T.MeshBasicMaterial({ vertexColors: true });
  scales.onBeforeCompile = (shader) => {
    shader.uniforms.swimTime = clock;
    shader.vertexShader =
      "uniform float swimTime;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
      #include <begin_vertex>
      float tail = smoothstep(0.06, 0.54, -position.x);
      float beat = swimTime * 10.1 + 6.3 * position.x + instanceMatrix[3].y * 3.2;
      transformed.z += 0.144 * tail * sin(beat);
    `,
      );
  };
  const fish = new T.InstancedMesh(
    angelfish(),
    scales,
    windows.length * perPort,
  );
  const transform = new T.Object3D();
  const placement = new T.Matrix4();
  const bubbles = new T.InstancedMesh(
    new T.TorusGeometry(1, 0.079, 3, 8),
    new T.MeshBasicMaterial({ color: 0xbffffb }),
    windows.length * 11,
  );
  const bounds = new T.Sphere(new T.Vector3(0, 4.1, -5.5), 10);
  fish.boundingSphere = bounds;
  bubbles.boundingSphere = bounds;
  root.add(fish, bubbles);
  function update(time: number) {
    for (const [index, frame] of windows.entries()) {
      for (let i = 0; i < perPort; i++) {
        const angle = i * 0.88 + index * 2.9 + time * (0.597 + 0.107 * i);
        const sweep = Math.sin(angle);
        const y = -0.302 + i * 0.194 + 0.081 * Math.sin(angle * 2.5);
        transform.position.set(
          0.817 * sweep,
          y,
          -0.535 + 0.26 * Math.cos(angle),
        );
        transform.scale.setScalar(0.29 + 0.062 * i);
        const yaw = Math.atan2(0.31 * sweep, Math.cos(angle));
        transform.rotation.set(
          0,
          yaw + 0.079 * Math.sin(time * 8 + i),
          0.105 * Math.sin(angle * 2.52),
          "YXZ",
        );
        transform.updateMatrix();
        fish.setMatrixAt(
          index * perPort + i,
          placement.multiplyMatrices(frame, transform.matrix),
        );
      }
      transform.rotation.set(0, 0, 0);
      for (let i = 0; i < 11; i++) {
        const phase =
          (index * 0.31 + time * (0.12 + 0.005 * i) + i * 0.493) % 1;
        const x = 0.577 * Math.sin(i * 5.2) + 0.04 * Math.sin(i + phase * 12);
        transform.position.set(x, phase * 1.76 - 0.88, -0.141);
        transform.scale.setScalar(
          (0.009 + 0.002 * i) * Math.sin(phase * Math.PI),
        );
        transform.updateMatrix();
        bubbles.setMatrixAt(
          index * 11 + i,
          placement.multiplyMatrices(frame, transform.matrix),
        );
      }
    }
    fish.instanceMatrix.needsUpdate = true;
    bubbles.instanceMatrix.needsUpdate = true;
  }
  return update;
}

function helm(room: T.Group, root: T.Group, p: Decor) {
  const pedestal = group(room, 2.76, 0, -7.55);
  pedestal.rotation.y = -0.56;
  panel(pedestal, p.shade, 0, 0.035, 0, 2.69, 2.56).rotation.x = -Math.PI / 2;
  cylinder(pedestal, p.wood, 0, 0.086, 0, 1.052, 1.098, 0.172, 40);
  ring(pedestal, p.brass, 0, 0.162, 0, 1.045, 0.034, true);
  ring(pedestal, p.gold, 0, 0.176, 0, 0.916, 0.014, true);
  block(pedestal, p.beams, 0, 0.888, -0.243, 0.38, 1.408, 0.393);
  for (const side of [-1, 1]) {
    block(
      pedestal,
      p.wood,
      side * 0.282,
      0.78,
      -0.249,
      0.143,
      1.29,
      0.324,
    ).rotation.z = side * 0.31;
  }
  for (const y of [0.304, 0.429, 1.26, 1.407]) {
    block(pedestal, p.brass, 0, y, -0.243, 0.445, 0.065, 0.447);
  }
  bar(pedestal, p.iron, [0, 1.411, -0.58], [0, 1.411, 0.292], 0.161);
  const axle = group(root, 2.76, 1.411, -7.55);
  axle.rotation.y = pedestal.rotation.y;
  const wheel = group(axle, 0, 0, 0.144);
  ring(wheel, p.wood, 0, 0, 0, 0.787, 0.088);
  ring(wheel, p.brass, 0, 0, 0.073, 0.786, 0.025);
  ring(wheel, p.brass, 0, 0, -0.073, 0.786, 0.025);
  for (let i = 0; i < 8; i++) {
    const handle = group(wheel);
    handle.rotation.z = (i * turn) / 8;
    lathe(
      handle,
      p.wood,
      [
        [0.089, 0.14],
        [0.103, 0.238],
        [0.061, 0.311],
        [0.049, 0.539],
        [0.093, 0.651],
        [0.073, 0.788],
        [0.055, 0.939],
        [0.081, 1.054],
        [0.03, 1.12],
      ],
      10,
    );
    for (const y of [0.286, 0.667, 0.901]) {
      cylinder(handle, p.brass, 0, y, 0, 0.083, 0.088, 0.038, 10);
    }
    ball(handle, i === 0 ? p.lining : p.gold, 0, 1.11, 0, 0.059);
    star(handle, p.gold, 0, 0.787, 0.107, 0.052, 4);
  }
  bar(wheel, p.brass, [0, 0, -0.156], [0, 0, 0.177], 0.247);
  const inset = mesh(
    wheel,
    new T.CircleGeometry(0.226, 32),
    p.carpet,
    0,
    0,
    0.179,
  );
  inset.rotation.z = -Math.PI * 0.05;
  ring(wheel, p.gold, 0, 0, 0.185, 0.234, 0.016);
  bake(wheel);
  return (time: number, spell: number) => {
    wheel.rotation.z =
      0.218 * Math.sin(time * 0.729) +
      0.054 * Math.sin(time * 1.41) +
      turn * Math.sin(Math.PI * spell) ** 2;
  };
}

function deck(room: T.Group, p: Decor, plank: T.Material) {
  const boards = new T.PlaneGeometry(9.6, 11);
  const uv = boards.getAttribute("uv");
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) * 2.1, uv.getY(i) * 3.3);
  }
  mesh(room, boards, plank, 0, 0, -5.5).rotation.x = -Math.PI / 2;
  const mat = mesh(
    room,
    new T.CircleGeometry(1.954, 64),
    p.carpet,
    0,
    0.012,
    -5.509,
  );
  mat.rotation.x = -Math.PI / 2;
  for (const r of [2.019, 2.166]) {
    ring(room, p.brass, 0, 0.008, -5.509, r, 0.019, true, 72);
  }
  const compass = group(room, 0, 0.009, -5.509);
  for (let i = 0; i < 32; i++) {
    const needle = group(compass);
    needle.rotation.y = (i * turn) / 32;
    const major = i % 8 === 0;
    block(
      needle,
      p.gold,
      0,
      0,
      -2.116,
      major ? 0.038 : 0.018,
      0.012,
      major ? 0.273 : 0.074,
    );
    if (major) {
      star(needle, p.brass, 0, 0.008, -2.263, 0.149, 4).rotation.x =
        -Math.PI / 2;
    }
  }
  for (const z of [-1.04, -9.957]) {
    for (const x of [-0.851, 0.851]) {
      block(room, p.brass, x, 0.006, z, 0.021, 0.012, 2.033);
      block(room, p.gold, x * 0.911, 0.006, z, 0.013, 0.012, 2.033);
    }
  }
}

function anchor(wall: T.Group, p: Decor) {
  ring(wall, p.brass, 0, 0.784, 0, 0.157, 0.046);
  bar(wall, p.gold, [0, 0.657, 0], [0, -0.857, 0], 0.067);
  bar(wall, p.brass, [-0.506, 0.383, 0], [0.506, 0.383, 0], 0.062);
  for (const s of [-1, 1]) {
    ball(wall, p.gold, s * 0.531, 0.383, 0, 0.071);
    curve(
      wall,
      p.gold,
      [
        [0, -0.822, 0],
        [s * 0.472, -0.656, 0],
        [s * 0.716, -0.35, 0],
      ],
      0.061,
      8,
    );
    cylinder(
      wall,
      p.gold,
      s * 0.726,
      -0.304,
      0,
      0.001,
      0.155,
      0.304,
      4,
    ).rotation.z = -s * 0.41;
  }
}

function hull(room: T.Group, p: Decor, plank: T.Material) {
  const door = group(room);
  door.rotation.y = Math.PI;
  block(door, plank, 0, 5.7, -0.12, 9.6, 5, 0.24);
  block(door, p.beams, 0, 3.346, 0.085, 2.978, 0.283, 0.219);
  for (const side of [-1, 1]) {
    block(door, plank, 3 * side, 1.6, -0.12, 3.6, 3.2, 0.24);
    block(door, p.beams, 1.338 * side, 1.6, 0.083, 0.236, 3.2, 0.25);
    for (const y of [0.26, 2.85, 3.33]) {
      block(door, p.brass, 1.339 * side, y, 0.097, 0.27, 0.1, 0.259);
    }
    const plaque = group(door, side * 3.09, 1.978, 0.134);
    mesh(plaque, new T.CircleGeometry(1.14, 40), p.midnight, 0, 0, -0.077);
    ring(plaque, p.brass, 0, 0, -0.07, 1.148, 0.048);
    ring(plaque, p.gold, 0, 0, -0.062, 1.066, 0.018);
    anchor(plaque, p);
    block(room, p.wood, side * 4.729, 0.298, -5.5, 0.132, 0.596, 11);
    block(room, p.brass, side * 4.684, 0.585, -5.5, 0.135, 0.053, 11);
  }
  mesh(door, new T.CircleGeometry(1.441, 56), p.carpet, 0, 5.53, 0.045);
  ring(door, p.gold, 0, 5.53, 0.046, 1.455, 0.044);
  // Bend the overhead planks down to meet the outer edges of the frames.
  const ceiling = new T.PlaneGeometry(9.6, 11, 30, 1);
  const position = ceiling.getAttribute("position");
  const uv = ceiling.getAttribute("uv");
  for (let i = 0; i < position.count; i++) {
    position.setZ(i, 0.554 * (position.getX(i) / 4.8) ** 4);
    uv.setXY(i, uv.getX(i) * 2.1, uv.getY(i) * 3.2);
  }
  ceiling.computeVertexNormals();
  mesh(room, ceiling, plank, 0, 8.2, -5.5).rotation.x = Math.PI / 2;
  for (const z of [-0.283, -3.767, -7.873, -10.761]) {
    block(room, p.wood, 0, 7.994, z, 5.76, 0.294, 0.323);
    for (const side of [-1, 1]) {
      const rib = group(room, 0, 0, z);
      rib.scale.x = side;
      block(rib, p.beams, 4.657, 3.331, 0, 0.224, 6.662, 0.252);
      curve(
        rib,
        p.beams,
        [
          [4.657, 6.45, 0],
          [4.473, 7.331, 0],
          [3.745, 7.831, 0],
          [2.671, 7.964, 0],
        ],
        0.163,
        12,
      );
      curve(
        rib,
        p.brass,
        [
          [4.536, 6.47, 0.074],
          [4.333, 7.266, 0.074],
          [3.68, 7.711, 0.074],
          [2.67, 7.809, 0.074],
        ],
        0.024,
        14,
      );
      for (const y of [0.376, 3.524, 6.493]) {
        block(rib, p.brass, 4.652, y, 0, 0.296, 0.279, 0.292);
        ball(rib, p.gold, 4.5, y, 0, 0.035);
      }
    }
  }
  for (const x of [-2.496, 0, 2.496]) {
    block(room, p.beams, x, 7.814, -5.5, 0.17, 0.207, 11);
  }
  for (const z of [-3.767, -7.873]) {
    for (const side of [-1, 1]) {
      const y = side === -1 ? (z < -6 ? 6.31 : 3.757) : 3.167;
      const x = side * 4.163;
      lantern(room, p, x, y, z, 0.703);
      bar(room, p.iron, [x, y + 1.15, z], [side * 4.65, y + 1.15, z], 0.034);
      curve(
        room,
        p.brass,
        [
          [0, 7.793, z],
          [side * 1.918, 6.826, z],
          [side * 4.535, 7.134, z],
        ],
        0.026,
        15,
      );
    }
  }
}

function voyage(root: T.Group, p: Decor) {
  const sea = group(root);
  const ship = group(sea);
  const canvas = lit(0xffe6ac, 1.24);
  canvas.side = T.DoubleSide;
  const wake = lit(0x64edff, 1.68);
  ball(ship, p.wood, 0, 0, 0, 1.06, 0.31, 0.402);
  cylinder(ship, p.brass, 0, 0.179, 0, 1.08, 0.94, 0.087, 32).scale.z = 0.37;
  cylinder(ship, p.wood, 0, 0.256, 0, 1.08, 1.08, 0.073, 32).scale.z = 0.37;
  cylinder(ship, p.gold, 0, 0.308, 0, 1.1, 1.08, 0.036, 32).scale.z = 0.37;
  bar(ship, p.brass, [0.81, 0.175, 0], [1.44, 0.49, 0], 0.026);
  ball(ship, canvas, 1.44, 0.49, 0, 0.068);
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * 0.322;
      const z = sign * (0.392 - x * x * 0.19);
      ball(ship, canvas, x, 0.016, z, 0.064);
      ring(ship, p.gold, x, 0.016, z, 0.075, 0.023);
    }
  }
  for (const [x, height] of [
    [-0.46, 1.28],
    [0.2, 1.68],
  ]) {
    bar(ship, p.wood, [x, 0.16, 0], [x, height, 0], 0.033);
    ball(ship, p.gold, x, height, 0, 0.064);
    const sail = group(ship, x, 0.314, 0);
    sail.rotation.y = 0.92;
    for (const [level, size] of [
      [0.08, 0.59],
      [0.646, 0.35],
    ]) {
      const h = size * (height - 0.56);
      const y = level * (height - 0.56);
      bar(
        sail,
        p.gold,
        [-size * 0.64, y + h, 0],
        [size * 0.64, y + h, 0],
        0.029,
      );
      const cloth = new T.PlaneGeometry(size * 1.14, h, 7, 9);
      const positions = cloth.getAttribute("position");
      for (let i = 0; i < positions.count; i++) {
        positions.setZ(
          i,
          0.2 * size * Math.cos((positions.getY(i) * Math.PI) / h),
        );
      }
      mesh(sail, cloth, canvas, 0, y + h / 2, 0);
      if (x > 0 && level < 0.6) {
        star(sail, p.velvet, 0, y + h / 2, size * 0.21, 0.173, 4);
      }
    }
    for (const sign of [-1, 1]) {
      bar(
        ship,
        p.brass,
        [x, height, 0],
        [x - sign * 0.295, 0.292, sign * 0.19],
        0.009,
      );
    }
  }
  bake(ship);
  const bubbles = new T.InstancedMesh(
    new T.TorusGeometry(1, 0.055, 4, 12),
    wake,
    72,
  );
  bubbles.boundingSphere = new T.Sphere(new T.Vector3(0, 2, -7), 6);
  sea.add(bubbles);
  const pose = new T.Object3D();
  return (time: number, spell: number) => {
    sea.visible = spell > 0;
    if (!sea.visible) {
      return;
    }
    const phase = turn * (1 - spell);
    const height = Math.sin(phase * 0.5);
    const size = Math.min(0.82, height * 2.7);
    ship.position.set(
      2.56 - 3.41 * height,
      1.41 + 0.83 * height + 0.113 * Math.cos(2.4 * phase),
      -7.55 - 1.92 * height + 0.59 * Math.sin(phase),
    );
    ship.rotation.set(
      0.083 * Math.sin(phase * 4),
      -0.43 * Math.sin(phase),
      0.14 * Math.sin(phase * 3),
    );
    ship.scale.setScalar(size);
    for (let i = 0; i < bubbles.count; i++) {
      const t = (time * 0.58 + i * 0.61) % 1;
      pose.position.set(
        0.32 + Math.cos(i * 1.81) * 2.22,
        0.12 + t * 2.74,
        -7.55 + Math.sin(i * 2.1) * 1.58,
      );
      pose.scale.setScalar(
        (0.037 + 0.038 * (i % 3)) * size * Math.sin(Math.PI * t),
      );
      pose.updateMatrix();
      bubbles.setMatrixAt(i, pose.matrix);
    }
    bubbles.instanceMatrix.needsUpdate = true;
  };
}

export function tide(house: House) {
  const root = new T.Group();
  root.name = "Капитанская каюта · " + house.name;
  const room = group(root);
  const p = fabrics(house);
  const clock = { value: 0 };
  const plank = decking(p, clock);
  hull(room, p, plank);
  deck(room, p, plank);
  const windows = portholes(room, p, plank);
  const swim = shoals(root, windows, clock);
  const steer = helm(room, root, p);
  armchair(room, p, -1.52, 1.998, 2.28);
  armchair(room, p, -4.15, 0.543, 2.96);
  stairs(room, p, -1);
  wayfinding(room, p, house, false, 1);
  wayfinding(room, p, house, true, -1);
  bake(room);
  const burn = addHearth(root, p, 1, -2.14);
  const sail = voyage(root, p);
  function update(time: number, spell = 0) {
    clock.value = time;
    swim(time);
    steer(time, spell);
    sail(time, spell);
    burn(time);
  }
  update(0);
  return { root, update };
}
