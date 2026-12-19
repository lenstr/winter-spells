import * as T from "three";
import { block, lit, paint, Scenery, shadow, starMap, tau } from "./art";
import { lathe, Parts } from "./character/model";
import { houses, type House } from "./houses";

const timber = 0x7d3522;
const brass = 0xe59a42;
const porcelain = 0xe3c8ad;
const bench = 0.96;
const top = 0.875;
const settings = [0.48, -0.48, 1.46, -1.46];

function positionOf(house: House) {
  const index = houses.indexOf(house);
  const side = index % 2 ? 1 : -1;
  return { side, x: side * 5.85, z: index < 2 ? 4.55 : 10.25 };
}

export function tableSeat(house: House, position: number) {
  const table = positionOf(house);
  const x = table.x + table.side * bench;
  const z = table.z + Math.sign(6.17 - table.z) * settings[position];
  const yaw =
    position === 0 ? Math.atan2(x, z - 6.17) : (table.side * Math.PI) / 2;
  return { x, z, yaw };
}

function placard(house: House) {
  const board = document.createElement("canvas");
  board.width = 896;
  board.height = 256;
  const pen = board.getContext("2d")!;
  const path = new Path2D(
    "M21 128Q56 93 58 51H838Q840 93 875 128Q840 163 838 205H58Q56 163 21 128Z",
  );
  const edge = pen.createLinearGradient(0, 40, 0, 211);
  edge.addColorStop(0, "#ffeaa9");
  edge.addColorStop(0.5, "#ed9e3b");
  edge.addColorStop(1, "#ffe4a3");
  const velvet = pen.createLinearGradient(0, 48, 0, 205);
  velvet.addColorStop(0, house.velvet);
  velvet.addColorStop(1, "#1c1431");
  pen.fillStyle = velvet;
  pen.fill(path);
  pen.lineJoin = "round";
  pen.strokeStyle = "#512338";
  pen.lineWidth = 19;
  pen.stroke(path);
  pen.lineWidth = 11;
  pen.strokeStyle = edge;
  pen.stroke(path);
  pen.save();
  pen.translate(63, 24);
  pen.scale(3.2, 3.2);
  const shield = new Path2D(
    "M2 5Q15 7 28 1Q41 7 54 5V34Q54 51 28 64Q2 51 2 34Z",
  );
  pen.fillStyle = house.velvet;
  pen.fill(shield);
  pen.lineWidth = 2.4;
  pen.strokeStyle = "#ffe391";
  pen.stroke(shield);
  pen.translate(4, 6);
  pen.fillStyle = "#fff1bd";
  pen.fill(new Path2D(house.sign));
  pen.restore();

  function caption() {
    pen.clearRect(253, 62, 563, 133);
    pen.fillStyle = velvet;
    pen.fillRect(253, 62, 563, 133);
    pen.fillStyle = "#fff5d5";
    pen.textBaseline = "alphabetic";
    pen.textAlign = "center";
    pen.font = "720 108px Alegreya, Georgia, serif";
    pen.fillText(house.name, 532, 160, 549);
  }
  caption();
  const map = new T.CanvasTexture(board);
  map.colorSpace = T.SRGBColorSpace;
  // The font is embedded but may still be decoding over the first frame.
  if (!document.fonts.check(pen.font, house.name)) {
    document.fonts
      .load(pen.font, house.name)
      .then(() => {
        caption();
        map.needsUpdate = true;
      })
      .catch(() => {
        // The title was already drawn in the system serif.
      });
  }
  const material = new T.MeshBasicMaterial({ map, alphaTest: 0.41 });
  return new T.Mesh(new T.PlaneGeometry(2.94, 0.84), material);
}

function damask(house: House) {
  const map = paint(512, (ctx) => {
    ctx.fillStyle = house.velvet;
    ctx.fillRect(0, 0, 512, 512);
    ctx.scale(8, 8);
    ctx.strokeStyle = "#f5ba59";
    ctx.lineWidth = 1.3;
    ctx.strokeRect(2, 3, 60, 58);
    ctx.lineWidth = 0.5;
    ctx.setLineDash([1.2, 0.8]);
    ctx.strokeRect(4, 5, 56, 54);
    ctx.fillStyle = "#ffdc8d";
    for (const x of [8, 56]) {
      ctx.beginPath();
      ctx.moveTo(x, 25);
      ctx.lineTo(x + 2, 32);
      ctx.lineTo(x, 39);
      ctx.lineTo(x - 2, 32);
      ctx.fill();
    }
    ctx.translate(10, 9);
    ctx.scale(0.92, 0.92);
    ctx.fill(new Path2D(house.sign));
  });
  const mat = new T.MeshStandardMaterial({
    map,
    emissiveMap: map,
    emissive: 0xffffff,
    emissiveIntensity: 0.26,
    side: T.DoubleSide,
  });
  mat.userData.fabric = true;
  const cloth = new T.PlaneGeometry(0.86, 0.61, 32, 12);
  const points = cloth.getAttribute("position");
  for (let i = 0; i < points.count; i++) {
    const u = points.getX(i);
    const fall = 0.305 - points.getY(i);
    const flutter = Math.cos(18 * u) * 0.024 + Math.sin(31 * u) * 0.018;
    points.setY(i, top - fall * (1 - 0.65 * u * u));
    points.setZ(i, 0.628 + fall * (0.12 + flutter * 2));
  }
  cloth.computeVertexNormals();
  cloth.rotateY(-Math.PI / 2);
  const strip = new T.InstancedMesh(cloth, mat, 5);
  const loop = new T.Matrix4();
  for (let i = 0; i < strip.count; i++) {
    strip.setMatrixAt(i, loop.makeTranslation(0, 0, (i - 2) * 0.86));
  }
  return { strip, mat };
}

function placeSetting(p: Parts, z: number) {
  const china = lathe(
    [
      [0, 0.001],
      [0.001, 0.135],
      [0.024, 0.19],
      [0.038, 0.192],
      [0.036, 0.167],
      [0.017, 0.126],
      [0.017, 0.001],
    ],
    24,
  );
  p.add(china.translate(0.369, top, z), porcelain);
  const rim = lathe(
    [
      [0.028, 0.193],
      [0.039, 0.194],
      [0.04, 0.178],
    ],
    24,
  );
  p.add(rim.translate(0.369, top, z), brass, "gold");
  p.jewel([0.369, top + 0.019, z], 0.07, 0, -Math.PI / 2);
  const cup = lathe(
    [
      [0, 0.066],
      [0.012, 0.065],
      [0.025, 0.017],
      [0.097, 0.013],
      [0.105, 0.046],
      [0.151, 0.072],
      [0.198, 0.069],
      [0.198, 0.058],
      [0.174, 0.055],
    ],
    12,
  );
  p.add(cup.translate(0.186, top, z + 0.296), brass, "gold");
  p.oval(
    [0.186, top + 0.178, z + 0.296],
    [0.058, 0.018, 0.058],
    0xc91c44,
    "gloss",
    0,
    10,
  );
  for (const side of [-1, 1]) {
    const at = z + 0.252 * side;
    p.cord(
      [
        [0.296, top + 0.009, at],
        [0.525, top + 0.009, at],
      ],
      0.012,
      brass,
      "gold",
      6,
      1,
    );
    p.oval(
      [0.291, top + 0.009, at],
      [0.047, 0.008, 0.023],
      brass,
      "gold",
      0,
      8,
    );
  }
}

function dessert(p: Parts, z: number, berry: boolean) {
  const stand = lathe(
    [
      [0, 0.135],
      [0.016, 0.135],
      [0.048, 0.053],
      [0.084, 0.065],
      [0.116, 0.253],
      [0.138, 0.262],
      [0.14, 0.001],
    ],
    24,
  );
  const x = -0.224;
  p.add(stand.translate(x, top, z), brass, "gold");
  const cream = 0xffe4aa;
  const cake = lathe(
    [
      [0, 0.221],
      [0.098, 0.219],
      [0.114, 0.208],
      [0.114, 0.001],
    ],
    28,
  );
  p.add(cake.translate(x, top + 0.14, z), berry ? 0xa03429 : 0xde712e);
  if (berry) {
    const icing = lathe(
      [
        [0, 0.225],
        [0.035, 0.225],
        [0.055, 0.211],
        [0.055, 0.001],
      ],
      28,
    );
    p.add(icing.translate(x, top + 0.205, z), cream);
  } else {
    for (let i = -2; i <= 2; i++) {
      const d = i * 0.07;
      const r = Math.sqrt(0.21 ** 2 - d * d);
      p.cord(
        [
          [x - r, top + 0.254, z + d],
          [x + r, top + 0.254, z + d],
        ],
        0.012,
        0xffbc53,
        "satin",
        6,
        1,
      );
      p.cord(
        [
          [x + d, top + 0.255, z - r],
          [x + d, top + 0.255, z + r],
        ],
        0.012,
        0xffcb72,
        "satin",
        6,
        1,
      );
    }
  }
  for (let i = 0; i < 16; i++) {
    const a = (tau * i) / 16;
    const r = berry ? 0.158 : 0.196;
    const posX = x + Math.sin(a) * r;
    const posZ = z + Math.cos(a) * r;
    p.oval(
      [posX, top + 0.264, posZ],
      [0.038, 0.029, 0.038],
      berry && i % 2 ? 0xa60630 : berry ? cream : 0xf59a36,
      "satin",
      0,
      8,
    );
  }
}

function fruit(p: Parts, z: number, apple: boolean) {
  const bowl = lathe(
    [
      [0, 0.104],
      [0.021, 0.112],
      [0.107, 0.216],
      [0.15, 0.233],
      [0.153, 0.18],
      [0.086, 0.001],
    ],
    22,
  );
  p.add(bowl.translate(-0.219, top, z), brass, "gold");
  for (let i = 0; i < 8; i++) {
    const a = (tau * i) / 6;
    const x = -0.219 + Math.sin(a) * (i < 6 ? 0.139 : 0.05);
    const depth = z + Math.cos(a) * (i < 6 ? 0.139 : 0.05);
    const y = top + (i < 6 ? 0.175 : 0.256);
    const colour = apple
      ? i % 2
        ? 0xbf1028
        : 0xff7c14
      : i % 2
        ? 0xffbe30
        : 0x9eca42;
    p.oval([x, y, depth], [0.075, 0.074, 0.075], colour, "gloss", 0, 10);
    p.oval(
      [x + 0.023, y + 0.072, depth],
      [0.049, 0.016, 0.024],
      0x277641,
      "satin",
      0.37,
      8,
    );
  }
}

function tableware() {
  const dishes = new T.Group();
  const p = new Parts();
  const box = (
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    depth: number,
    colour: number,
  ) => {
    const shape = new T.BoxGeometry(width, height, depth);
    p.add(
      shape.translate(x, y, z),
      colour,
      colour === brass ? "gold" : "satin",
    );
  };
  box(0, 0.784, 0, 1.21, 0.14, 4.27, timber);
  box(0, 0.818, 0, 1.23, 0.018, 4.29, brass);
  box(0, 0.856, 0, 1.24, 0.035, 4.3, porcelain);
  for (const stripe of [-0.523, 0.056]) {
    box(stripe, 0.88, 0, 0.013, 0.003, 4.291, brass);
  }
  for (const x of [-0.38, 0.38, bench]) {
    for (const z of [-1.903, 1.903]) {
      const foot = x === bench ? 0.432 : 0.744;
      const leg = lathe(
        [
          [0, 0.077],
          [0.036, 0.09],
          [0.112, 0.06],
          [foot * 0.52, 0.047],
          [foot - 0.1, 0.081],
          [foot, 0.084],
        ],
        10,
      );
      p.add(leg.translate(x, 0, z), timber);
      p.oval([x, 0.061, z], [0.092, 0.019, 0.092], brass, "gold", 0, 10);
    }
    box(x, 0.137, 0, 0.061, 0.069, 3.8, timber);
  }
  box(bench, 0.425, 0, 0.423, 0.104, 4.25, timber);
  box(bench, 0.446, 0, 0.433, 0.018, 4.257, brass);
  for (const z of settings) {
    placeSetting(p, z);
  }
  dessert(p, -1.46, true);
  dessert(p, 0.48, false);
  fruit(p, -0.48, false);
  fruit(p, 1.46, true);

  // The candles sit between places so they never hide a child's face.
  const flames = new Scenery();
  const wax = lit(0xffc257, 3.9);
  const flame = new T.SphereGeometry(1, 8, 6);
  for (const z of [-1.97, -0.96, 0, 0.96, 1.97]) {
    const x = -0.424;
    const height = z === 0 ? 0.46 : 0.32;
    const stem = lathe(
      [
        [0, 0.092],
        [0.017, 0.09],
        [0.045, 0.033],
        [0.158, 0.021],
        [0.187, 0.067],
        [0.21, 0.07],
        [0.21, 0.001],
      ],
      12,
    );
    p.add(stem.translate(x, top, z), brass, "gold");
    const candle = lathe(
      [
        [0.189, 0.045],
        [height, 0.045],
        [height + 0.006, 0.001],
      ],
      12,
    );
    p.add(candle.translate(x, top, z), porcelain);
    flames.put(flame, wax, x, top + height + 0.073, z, 0.026, 0.069, 0.026);
  }
  flames.bake(dishes);
  p.attach(dishes);
  const shade = shadow(3.75, 6.37, 0.89);
  shade.position.set(0.14, 0.016, 0);
  dishes.add(shade);
  return dishes;
}

function table(house: House, dishes: T.Group) {
  const { x, z, side } = positionOf(house);
  const frame = new T.Group();
  frame.position.set(x, 0, z);
  frame.rotation.y = side < 0 ? Math.PI : 0;
  const { strip, mat } = damask(house);
  const card = placard(house);
  card.position.set(0, 2.4, 0);
  frame.add(dishes.clone(), strip, card);
  const colour = new T.MeshStandardMaterial({ color: house.velvet });
  const fabric = new Scenery();
  fabric.put(block, colour, -0.233, top, 0, 0.632, 0.01, 4.314);
  for (const offset of settings) {
    fabric.put(block, colour, bench, 0.502, offset, 0.404, 0.056, 0.869);
  }
  fabric.bake(frame);

  const sparks = new T.BufferGeometry();
  const count = 21;
  const points = new T.BufferAttribute(new Float32Array(count * 3), 3);
  const glints = new T.BufferAttribute(new Float32Array(count * 3), 3);
  sparks.setAttribute("position", points);
  sparks.setAttribute("color", glints);
  sparks.boundingSphere = new T.Sphere(new T.Vector3(0, 1.75, 0), 2.52);
  const light = new T.PointsMaterial({
    map: starMap,
    vertexColors: true,
    blending: T.AdditiveBlending,
    transparent: true,
    depthWrite: false,
    color: house.tint,
  });
  const stars = new T.Points(sparks, light);
  frame.add(stars);
  const tint = new T.Color(house.tint);
  const centre = new T.Vector3(x, 2.4, z);
  const inverse = new T.Quaternion().copy(frame.quaternion).invert();
  function update(time: number, camera: T.PerspectiveCamera, selected?: House) {
    const active = house === selected;
    const t = time + z + side;
    card.position.y = 2.4 + 0.037 * Math.sin(t * 1.5);
    card.quaternion.copy(inverse).multiply(camera.quaternion);
    const distance = centre.distanceTo(camera.position);
    card.scale.setScalar(T.MathUtils.smoothstep(distance, 0.95, 3.65));
    card.visible = distance > 0.95;
    card.material.color.setScalar(active ? 1.26 : 1.04);
    mat.emissiveIntensity = active ? 0.53 : 0.23;
    light.size = active ? 0.109 : 0.05;
    light.color.copy(tint).multiplyScalar(active ? 3 : 1.69);
    for (let i = 0; i < count; i++) {
      const progress = (time * 0.289 + i * 0.381) % 1;
      const angle = t * 0.71 + i * 6.79;
      const fade = Math.sin(progress * Math.PI);
      glints.setXYZ(i, fade, fade, fade);
      points.setXYZ(
        i,
        0.301 * Math.sin(angle),
        1.08 + progress * 1.134,
        Math.cos(angle) * 1.68,
      );
    }
    points.needsUpdate = true;
    glints.needsUpdate = true;
  }
  return { frame, update };
}

export function banquet() {
  const root = new T.Group();
  root.name = "Праздничные столы";
  const dishes = tableware();
  const tables = houses.map((house) => table(house, dishes));
  for (const item of tables) {
    root.add(item.frame);
  }
  function update(time: number, camera: T.PerspectiveCamera, house?: House) {
    for (const item of tables) {
      item.update(time, camera, house);
    }
  }
  return { root, update };
}
