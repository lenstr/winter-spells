import * as T from "three";
import {
  lightSprite,
  lit,
  paint,
  randomSequence,
  shadow,
  starMap,
  tau,
  vec,
} from "./art";
import { lathe, Parts, rings, type Point } from "./character/model";

type Pen = CanvasRenderingContext2D;

function glint(ctx: Pen, x: number, y: number, radius: number) {
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const angle = (tau * i) / 16;
    const r = radius * (i % 2 ? 0.19 : i % 4 ? 0.53 : 1);
    ctx.lineTo(x + Math.sin(angle) * r, y + Math.cos(angle) * r);
  }
  ctx.fill();
}

function carpet() {
  const pattern = paint(768, (ctx) => {
    ctx.translate(384, 384);
    const ring = (radius: number, width: number, colour: string) => {
      ctx.strokeStyle = colour;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, tau);
      ctx.stroke();
    };
    ctx.fillStyle = "#701237";
    ctx.fillRect(-384, -384, 768, 768);
    ring(324, 76, "#162449");
    ring(364, 13, "#b64236");
    ring(274, 24, "#a13341");
    for (const r of [266, 282, 290, 357, 367, 377]) {
      ring(r, 3, "#f7bd61");
    }
    ctx.setLineDash([6, 3]);
    ring(372, 5, "#db9030");
    ring(276, 3, "#edbe68");
    ctx.setLineDash([]);
    for (let i = 0; i < 32; i++) {
      ctx.fillStyle = "#ffd883";
      glint(ctx, 0, 323, i % 4 === 0 ? 28 : 16);
      ctx.beginPath();
      ctx.moveTo(-31, 323);
      ctx.bezierCurveTo(-22, 288, 22, 288, 31, 323);
      ctx.bezierCurveTo(22, 358, -22, 358, -31, 323);
      ctx.stroke();
      ctx.rotate(tau / 32);
    }
    for (let i = 0; i < 8; i++) {
      ctx.save();
      ctx.rotate((i * tau) / 8);
      ctx.beginPath();
      ctx.moveTo(-64, 127);
      ctx.quadraticCurveTo(-11, 155, 0, 253);
      ctx.quadraticCurveTo(11, 155, 64, 127);
      ctx.fillStyle = "#c54843";
      ctx.fill();
      ctx.stroke();
      ctx.rotate(tau / 16);
      ctx.fillStyle = "#ffa83d";
      glint(ctx, 0, 215, 27);
      ctx.restore();
    }
    const shade = ctx.createRadialGradient(0, 0, 40, 0, 0, 217);
    shade.addColorStop(0, "#1b0524e0");
    shade.addColorStop(1, "#1b052400");
    ctx.fillStyle = shade;
    ctx.fillRect(-220, -220, 440, 440);
  });
  const mat = new T.MeshStandardMaterial({ map: pattern, roughness: 0.94 });
  mat.userData.fabric = true;
  const rug = new T.Mesh(new T.CircleGeometry(1.54, 96), mat);
  rug.rotation.x = -Math.PI * 0.5;
  rug.position.y = 0.005;
  rug.receiveShadow = true;
  return rug;
}

function chair(root: T.Group) {
  const p = new Parts();
  const walnut = 0x7d3522;
  const gilt = 0xffc15d;
  const wine = 0x9f1737;
  const spindle = (x: number, z: number, post: boolean) => {
    const leg = lathe(
      [
        [0.006, 0.038],
        [0.032, 0.055],
        [0.06, 0.046],
        [0.079, 0.029],
        [0.1, 0.031],
        [0.16, 0.041],
        [0.26, 0.032],
        [0.295, 0.054],
        [0.338, 0.056],
        [0.366, 0.042],
        [0.414, 0.054],
      ],
      14,
    );
    p.add(leg.translate(x, 0, z), walnut);
    for (const y of [0.05, 0.296, 0.338]) {
      p.oval([x, y, z], [0.059, 0.013, 0.059], gilt, "gold", 0, 10);
    }
    if (!post) {
      return;
    }
    p.cord(
      [
        [x, 0.38, z],
        [x, 0.69, z - 0.032],
        [x, 1.02, z - 0.06],
      ],
      0.039,
      walnut,
    );
    for (const y of [0.87, 0.91, 1]) {
      p.oval([x, y, z - 0.057], [0.052, 0.018, 0.052], gilt, "gold");
    }
    p.oval([x, 1.055, z - 0.06], [0.057, 0.069, 0.057], gilt, "gold");
  };
  for (const side of [-1, 1]) {
    spindle(side * 0.348, 0.267, false);
    spindle(side * 0.348, -0.442, true);
    p.cord(
      [
        [side * 0.348, 0.15, 0.267],
        [side * 0.348, 0.145, -0.442],
      ],
      0.02,
      walnut,
    );
    p.cord(
      [
        [side * 0.205, 0.438, -0.447],
        [side * 0.15, 0.681, -0.481],
        [side * 0.24, 0.933, -0.493],
      ],
      0.03,
      walnut,
    );
  }
  p.cord(
    [
      [-0.348, 0.144, -0.442],
      [0.348, 0.144, -0.442],
    ],
    0.02,
    walnut,
  );
  for (const y of [0.89, 0.94]) {
    p.cord(
      [
        [-0.348, y, -0.493],
        [0, y + 0.075, -0.503],
        [0.348, y, -0.493],
      ],
      0.032,
      walnut,
    );
  }
  p.jewel([0, 0.986, -0.459], 0.133);
  // A squarish seat with curved corners keeps the wooden rail visible below the velvet.
  const pad = (
    y: number,
    r: number,
    h: number,
    tint: number,
    finish: "wool" | "satin" | "gold",
  ) => {
    const rounded = (u: number) => Math.sign(u) * Math.pow(Math.abs(u), 0.58);
    const shape = rings(13, 56, (angle, row) => {
      const v = Math.PI * (row / 12 - 0.5);
      const width = r * rounded(Math.cos(v));
      return [
        width * rounded(Math.sin(angle)),
        y + h * rounded(Math.sin(v)),
        width * 0.894 * rounded(Math.cos(angle)),
      ];
    });
    p.add(shape, tint, finish);
  };
  pad(0.395, 0.465, 0.055, walnut, "satin");
  pad(0.417, 0.462, 0.012, gilt, "gold");
  pad(0.478, 0.442, 0.052, wine, "wool");
  pad(0.471, 0.448, 0.009, gilt, "gold");
  p.jewel([0, 0.393, 0.416], 0.077);
  p.attach(root);
  root.add(carpet());
}

// Golden thread joins the brighter stars. Use the same chart to mask their glow.
function starChart() {
  const rand = randomSequence(149);
  return paint(768, (ctx) => {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, 768, 768);
    ctx.fillStyle = "#8d7b58";
    for (let i = 0; i < 460; i++) {
      glint(ctx, rand() * 768, rand() * 768, rand() * 4 + 1);
    }
    ctx.lineWidth = 2.8;
    ctx.strokeStyle = "#cea65b";
    ctx.fillStyle = "#fff4b6";
    const draw = (points: number[][]) => {
      ctx.beginPath();
      for (const [x, y] of points) {
        ctx.lineTo(x, y);
      }
      ctx.stroke();
      for (const [x, y, size] of points) {
        glint(ctx, x, y, size ?? 12);
      }
    };
    draw([
      [247, 437],
      [282, 507, 14],
      [325, 426, 21],
      [358, 473],
      [403, 379, 24],
      [437, 430],
      [505, 379, 16],
    ]);
    draw([
      [523, 501],
      [568, 444],
      [585, 332, 18],
      [645, 397],
      [674, 284, 21],
      [744, 356],
    ]);
    draw([
      [29, 352],
      [93, 442, 22],
      [113, 325],
      [188, 373, 18],
      [217, 301],
    ]);
    draw([
      [263, 236],
      [323, 302, 23],
      [406, 200, 30],
      [519, 276, 12],
    ]);
    for (let i = 0; i < 32; i++) {
      glint(ctx, (i + 0.5) * 24, 551, i % 2 ? 5 : 10);
    }
  });
}

// Sections progress along the crooked crown. The last column tilts each ring
// towards the tip so that the cloth folds back over itself without flattening.
const sections = [
  [0, 0, 0.372, 0],
  [0, 0.056, 0.373, 0],
  [0, 0.121, 0.361, 0],
  [-0.008, 0.179, 0.337, 0],
  [-0.013, 0.221, 0.342, 0],
  [-0.017, 0.252, 0.327, -0.05],
  [-0.026, 0.318, 0.289, -0.1],
  [-0.042, 0.373, 0.284, -0.16],
  [-0.059, 0.412, 0.276, -0.16],
  [-0.068, 0.456, 0.246, -0.11],
  [-0.079, 0.513, 0.233, -0.08],
  [-0.076, 0.563, 0.221, 0.04],
  [-0.068, 0.627, 0.206, 0.29],
  [-0.05, 0.679, 0.185, 0.47],
  [-0.015, 0.727, 0.167, 0.78],
  [0.038, 0.756, 0.151, 1.1],
  [0.093, 0.773, 0.133, 1.34],
  [0.158, 0.778, 0.113, 1.57],
  [0.231, 0.769, 0.102, 1.74],
  [0.296, 0.746, 0.073, 1.99],
  [0.363, 0.715, 0.06, 2.1],
  [0.424, 0.669, 0.037, 2.27],
  [0.462, 0.623, 0.008, 2.41],
];
const tip = sections.at(-1)!;
const curl = vec(-0.02, 0.118, 0.024);

function crownShape(bend: number) {
  const sides = 64;
  const shape = rings(sections.length, sides, (angle, row) => {
    const [x, y, radius, tilt] = sections[row];
    const theta = angle - Math.PI;
    const wave =
      0.051 * Math.sin(theta * 5 + y * 4) +
      0.029 * Math.sin(theta * 8 - y * 2.7);
    const r = radius * (1 + wave * T.MathUtils.smoothstep(row, 3, 7));
    const stretch = T.MathUtils.smoothstep(row, 10, sections.length - 1) * bend;
    const across = Math.sin(theta) * r;
    return [
      x + Math.cos(tilt) * across + stretch * curl.x,
      y - Math.sin(tilt) * across + stretch * curl.y,
      Math.cos(theta) * r + stretch * curl.z,
    ];
  });
  // Duplicate the back seam for UV interpolation, keeping the shared normals.
  const surface = shape.toNonIndexed();
  const uv = surface.getAttribute("uv");
  for (let i = 6 * (sides - 1); i < uv.count; i += 6 * sides) {
    for (const corner of [1, 3, 4]) {
      uv.setX(i + corner, 1);
    }
  }
  return surface;
}

function velvetCone() {
  const chart = starChart();
  const map = paint(768, (ctx) => {
    const ink = ctx.createLinearGradient(0, 0, 0, 768);
    ink.addColorStop(0, "#312158");
    ink.addColorStop(0.52, "#145276");
    ink.addColorStop(1, "#11234b");
    ctx.fillStyle = ink;
    ctx.fillRect(0, 0, 768, 768);
    ctx.globalCompositeOperation = "screen";
    ctx.drawImage(chart.image, 0, 0);
  });
  const velvet = new T.MeshStandardMaterial({
    map,
    emissiveMap: chart,
    emissive: 0xffae45,
    roughness: 0.92,
    side: T.DoubleSide,
  });
  velvet.userData.fabric = true;
  const crown = crownShape(0);
  const raised = crownShape(1);
  crown.morphAttributes.position = [raised.getAttribute("position")];
  crown.morphAttributes.normal = [raised.getAttribute("normal")];
  return new T.Mesh(crown, velvet);
}

function brimAndBrooch(hat: T.Group) {
  const p = new Parts();
  const gold = 0xffbc47;
  const brim = (a: number, radius: number, offset: number): Point => {
    const raised = T.MathUtils.smoothstep(radius, 0.34, 0.68);
    const edge =
      0.091 + 0.072 * Math.sin(a * 2 - 1.64) + 0.029 * Math.sin(a * 3 + 0.22);
    const back = Math.max(0, -Math.cos(a));
    const depth = radius - (radius - 0.36) * (0.2 + 0.58 * back);
    return [
      radius * Math.sin(a),
      0.027 + raised * edge + offset,
      depth * Math.cos(a),
    ];
  };
  const lip = [
    [0.361, -0.024],
    [0.44, -0.024],
    [0.55, -0.025],
    [0.642, -0.022],
    [0.677, -0.013],
    [0.68, 0.003],
    [0.673, 0.016],
    [0.63, 0.023],
    [0.55, 0.029],
    [0.501, 0.029],
    [0.441, 0.024],
    [0.365, 0.024],
    [0.362, -0.024],
  ];
  p.add(
    rings(lip.length, 80, (a, row) => brim(a, lip[row][0], lip[row][1])),
    0x123958,
    "wool",
  );
  for (const [r, h, size] of [
    [0.682, 0.003, 0.011],
    [0.621, 0.025, 0.005],
  ]) {
    const seam = Array.from({ length: 49 }, (_, i) =>
      brim(Math.PI + (tau * i) / 48, r, h),
    );
    p.cord(seam, size, gold, "gold", 6, 96);
  }
  for (let i = 0; i < 32; i++) {
    const a = (i * tau) / 32;
    const [x, y, z] = brim(a, 0.537, 0.033);
    p.jewel([x, y, z], i % 4 ? 0.017 : 0.036, a, -Math.PI * 0.5, 4);
  }
  p.add(
    lathe(
      [
        [0.045, 0.382],
        [0.09, 0.382],
        [0.145, 0.374],
        [0.207, 0.361],
      ],
      56,
    ),
    0xac2046,
    "wool",
  );
  for (const [y, r] of [
    [0.057, 0.385],
    [0.192, 0.369],
  ]) {
    p.add(
      lathe(
        [
          [y - 0.007, r],
          [y, r + 0.002],
          [y + 0.007, r],
        ],
        56,
      ),
      gold,
      "gold",
    );
  }
  for (let i = 1; i < 20; i++) {
    const a = (i * tau) / 20;
    p.jewel(
      [0.38 * Math.sin(a), 0.126, 0.38 * Math.cos(a)],
      i % 2 ? 0.017 : 0.029,
      a,
      -0.14,
      4,
      1.34,
    );
  }
  p.jewel([0, 0.149, 0.394], 0.133, 0, -0.149);
  p.oval([0, 0.149, 0.423], [0.047, 0.047, 0.023], gold, "gold");
  p.attach(hat);
}

function charm(hat: T.Group) {
  const hanging = new T.Group();
  const p = new Parts();
  p.oval([0, 0, 0], [0.036, 0.036, 0.036], 0xffc15d, "gold");
  p.cord(
    [
      [0, 0, 0],
      [0, -0.092, 0],
    ],
    0.006,
    0xffd371,
    "gold",
  );
  p.jewel([0, -0.151, 0], 0.078);
  p.attach(hanging);
  const gleam = lightSprite(0xffad39, 0.415, 0.42);
  gleam.position.set(0, -0.151, 0.025);
  hanging.add(gleam);
  hat.add(hanging);
  return hanging;
}

function sparks(hat: T.Group) {
  const count = 51;
  const geometry = new T.BufferGeometry();
  const centres = new T.BufferAttribute(new Float32Array(count * 3), 3);
  const brightness = new T.BufferAttribute(new Float32Array(count * 3), 3);
  geometry.setAttribute("position", centres);
  geometry.setAttribute("color", brightness);
  geometry.boundingSphere = new T.Sphere(vec(0, 0.54, 0), 1.3);
  const fire = new T.PointsMaterial({
    map: starMap,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  const stars = new T.Points(geometry, fire);
  hat.add(stars);
  return (time: number, magic: number, tint: T.Color) => {
    const visible = magic > 0 ? count : 19;
    fire.size = 0.061 + magic * 0.047;
    fire.color.copy(tint).multiplyScalar(3.2);
    geometry.setDrawRange(0, visible);
    for (let i = 0; i < visible; i++) {
      const t = (time * (0.216 + (i % 7) * 0.009) + 0.318 * i) % 1;
      const orbit = i * 2.35 + time * 0.63 + t;
      const r = 0.77 + 0.14 * Math.sin(i * 12) - 0.58 * t;
      const pulse = Math.sin(Math.PI * t) * (i < 19 ? 1 : magic);
      brightness.setXYZ(i, pulse, pulse, pulse);
      centres.setXYZ(
        i,
        Math.sin(orbit) * r,
        0.024 + t * 1.14,
        Math.cos(orbit) * r,
      );
    }
    centres.needsUpdate = true;
    brightness.needsUpdate = true;
  };
}

export function createHat() {
  const root = new T.Group();
  const hat = new T.Group();
  hat.position.y = 0.53;
  root.add(hat);
  chair(root);
  const shade = shadow(1.05, 0.88, 0.97);
  shade.position.y = 0.535;
  root.add(shade);
  brimAndBrooch(hat);
  const cone = velvetCone();
  cone.castShadow = true;
  cone.receiveShadow = true;
  hat.add(cone);
  const hanging = charm(hat);
  const glow = lightSprite(0xffb539, 0.71);
  glow.position.set(0, 0.149, 0.47);
  const jewel = new T.Mesh(
    new T.IcosahedronGeometry(0.034),
    lit(0xffc15d, 2.4),
  );
  jewel.position.set(0, 0.149, 0.439);
  hat.add(glow, jewel);
  const sparkle = sparks(hat);
  const tint = new T.Color();
  function animate(time: number, magic: number, colour: number) {
    const bend = 0.34 + 0.19 * Math.sin(2.61 * time) + magic * 0.43;
    cone.morphTargetInfluences![0] = bend;
    cone.material.emissiveIntensity = 0.97 + magic * 2.03;
    hanging.position.set(tip[0], tip[1], 0).addScaledVector(curl, bend);
    hanging.rotation.z = 0.19 * Math.sin(time * 2.61 - 0.8);
    hanging.rotation.y = 0.36 * Math.sin(time * 1.83);
    tint.setHex(colour);
    jewel.material.color.copy(tint).multiplyScalar(3.5);
    glow.material.color.copy(tint);
    glow.material.opacity = 0.48 + 0.12 * Math.sin(time * 3.1) + magic * 0.38;
    shade.material.opacity = 0.91 * (1 - magic);
    sparkle(time, magic, tint);
  }
  animate(0, 0, 0xffc45a);
  return { root, hat, animate };
}
