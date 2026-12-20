import * as T from "three";
import {
  mist,
  pebble,
  plane,
  randomSequence,
  ring,
  rod,
  Scenery,
  star,
  tau,
  vec,
} from "../art";
import { lathe } from "../character/model";
import { reefFinish } from "./reef";
import { limestone, organPipes, staghorn, strataMap } from "./reefArt";
import { gate, passageWidth } from "./rescue";

const floor = -10.5;
const sides = [-1, 1];

// A continuous vaulted lining behind the rock shelves. Widen it just
// ahead of the swimmer near each bend so the camera never cuts a corner.
function vault() {
  const shape = new T.PlaneGeometry(1, 1, 32, 74);
  const position = shape.attributes.position;
  const colours = new T.BufferAttribute(
    new Float32Array(position.count * 3),
    3,
  );
  const tint = new T.Color();
  for (let i = 0; i < position.count; i++) {
    const arc = position.getX(i) * 2;
    const z = -41 - Math.floor(i / 33) * 0.5;
    const width = Math.max(passageWidth(z + 1), passageWidth(z - 1)) + 1.26;
    const crack =
      Math.sin(z * 1.35 + 6 * arc) + 0.53 * Math.cos(23 * arc + z * 2.7);
    const depth = 0.23 * crack;
    const side = Math.min(1, Math.abs(arc) * 2);
    const x = Math.sign(arc) * Math.sin((side * Math.PI) / 2) * (width + depth);
    const y =
      Math.abs(arc) > 0.5
        ? -1.2 - (Math.abs(arc) - 0.5) * 20
        : -1.2 + ((z < gate ? 4.9 : 4.05) + depth) * Math.cos(arc * Math.PI);
    position.setXYZ(i, x, y, z);
    shape.attributes.uv.setXY(i, (x + y * 0.82) * 0.17, (z + y * 0.57) * 0.18);
    const glow = 0.64 + 0.22 * crack + 0.44 * Math.cos((y + 3.1) * 0.71);
    tint.set(z < gate ? 0x4c4874 : 0x24577e).multiplyScalar(glow);
    colours.setXYZ(i, tint.r, tint.g, tint.b);
  }
  shape.setAttribute("color", colours);
  shape.computeVertexNormals();
  return shape;
}

// Deep, flared tunnels behind both dens. The square outer rings seal
// the far wall; the inner rings fade almost to black before the bend.
function den() {
  const sides = 32;
  const profile = [
    [-84.5, 0, 0.004],
    [-83, 2.67, 0.009],
    [-78, 3.04, 0.029],
    [-75.6, 3.22, 0.28],
    [-74.8, 3.61, 0.89],
    [-75.2, 4.2, 0.65],
    [-75.8, 6, 0.41],
  ];
  const shape = new T.PlaneGeometry(1, 1, sides, profile.length - 1);
  const position = shape.attributes.position;
  const colours = new T.BufferAttribute(
    new Float32Array(position.count * 3),
    3,
  );
  for (let i = 0; i < position.count; i++) {
    const a = position.getX(i) * tau;
    const row = Math.floor(i / (sides + 1));
    const [z, r, light] = profile[row];
    const c = Math.cos(a);
    const s = Math.sin(a);
    const edge = row === profile.length - 1;
    const radius = edge
      ? 6 / Math.max(Math.abs(c), Math.abs(s))
      : r * (1 + 0.05 * Math.sin(5 * a) + 0.04 * Math.cos(7 * a));
    position.setXYZ(
      i,
      c * radius,
      -4.15 + s * radius * (edge ? 1.48 : 0.85),
      z + 0.19 * Math.sin(3 * a + row),
    );
    shape.attributes.uv.setXY(i, (4 * a) / Math.PI, row * 0.7);
    colours.setXYZ(i, 0.12 * light, 0.106 * light, 0.33 * light);
  }
  shape.setAttribute("color", colours);
  shape.computeVertexNormals();
  return shape;
}

function crystal() {
  const cut = lathe(
    [
      [0, 0.52],
      [0.12, 0.86],
      [0.7, 1],
      [0.79, 0.96],
      [1, 0],
    ],
    6,
  ).toNonIndexed();
  const position = cut.attributes.position;
  const colours = new T.BufferAttribute(
    new Float32Array(position.count * 3),
    3,
  );
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i);
    const glow =
      (0.09 + 1.3 * y * y + 1.73 * y ** 7) *
      (0.82 + 0.2 * Math.sin(Math.floor(i / 6) * 3.11));
    colours.setXYZ(i, glow * glow, glow, glow + 0.22);
  }
  cut.computeVertexNormals();
  cut.setAttribute("color", colours);
  return cut;
}

function portcullis(layout: Scenery, gold: T.MeshStandardMaterial) {
  const root = new T.Group();
  root.name = "Лунная решётка";
  root.position.z = gate;
  const bars = new Scenery();
  const enamel = new T.MeshStandardMaterial({
    color: 0x193452,
    roughness: 0.21,
    metalness: 0.36,
  });
  const pearl = new T.MeshBasicMaterial({ color: 0xffe6a8 });
  const cap = lathe(
    [
      [0, 0.4],
      [0.1, 1],
      [0.24, 0.92],
      [0.3, 0.54],
      [0.49, 0.7],
      [0.67, 0.43],
      [0.89, 0.92],
      [1, 0.84],
    ],
    10,
  );
  for (let i = -6; i <= 6; i++) {
    const x = i * 0.704;
    const high = 0.15 - 1.11 * (i / 6) ** 2;
    const h = high - floor;
    const r = i % 3 ? 0.068 : 0.102;
    bars.put(rod, gold, x, high - h / 2, 0, r, h, r);
    for (const y of [-7.61, -2.14]) {
      bars.put(cap, gold, x, y - 0.31, 0, 0.156, 0.62, 0.156);
    }
    bars.put(pebble, pearl, x, high - 0.23, 0, 0.1, 0.16, 0.1);
    if (i < 6) {
      const next = 0.15 - 1.11 * ((i + 1) / 6) ** 2;
      bars.beam(vec(x, high, 0), vec(x + 0.704, next, 0), 0.137, gold);
    }
  }
  for (const y of [-7.66, -7.3, -2.41, -2.05]) {
    bars.put(rod, gold, 0, y, 0, 0.079, 9.3, 0.079, 0, 0, Math.PI / 2);
  }
  for (let i = -5; i <= 5; i += 2) {
    for (const y of [-6.44, -3.28]) {
      bars.put(ring, gold, i * 0.704, y, 0, 0.697, 0.87, 1.52);
      bars.put(pebble, gold, i * 0.704, y, 0, 0.169, 0.245, 0.169);
    }
  }
  bars.put(pebble, enamel, 0, -4.84, 0, 1.41, 1.41, 0.32);
  for (const r of [1.32, 1.5]) {
    bars.put(ring, gold, 0, -4.84, 0, r, r, 2.4);
  }
  for (const sign of sides) {
    bars.put(
      star,
      gold,
      0,
      -4.84,
      sign * 0.32,
      0.96,
      1.16,
      0.77,
      0,
      sign < 0 ? Math.PI : 0,
    );
    bars.put(pebble, pearl, 0, -4.84, sign * 0.41, 0.214);
    const x = sign * 5.31;
    layout.put(rod, enamel, x, -5.15, gate, 0.8, 11, 0.8);
    layout.put(cap, gold, x, -9.5, gate, 1.04, 1.93, 1.04);
    layout.put(cap, gold, x, -1.98, gate, 1.04, 1.93, 1.04);
    for (const y of [-7.4, -7.14, -2.43, -2.18]) {
      layout.put(rod, gold, x, y, gate, 0.866, 0.11, 0.866);
    }
    for (let i = 0; i < 6; i++) {
      const a = (i * tau) / 6;
      layout.put(
        rod,
        gold,
        x + 0.79 * Math.cos(a),
        -4.81,
        gate + 0.79 * Math.sin(a),
        0.039,
        4.68,
        0.039,
      );
    }
  }
  bars.bake(root);
  return root;
}

export function moonCavern() {
  const root = new T.Group();
  root.name = "Пещера лунного камня";
  const layout = new Scenery();
  const random = randomSequence(7451);
  const seconds = { value: 0 };
  const boulder = limestone();
  const branch = staghorn();
  const coral = organPipes();
  const quartz = crystal();
  const gold = new T.MeshStandardMaterial({
    color: 0xffae42,
    roughness: 0.25,
    metalness: 0.49,
    emissive: 0xd36812,
    emissiveIntensity: 0.49,
  });
  const door = portcullis(layout, gold);
  const shade = new T.MeshBasicMaterial({
    color: 0x09102a,
    map: mist,
    depthWrite: false,
    transparent: true,
    opacity: 0.87,
  });
  const ore = reefFinish(seconds);
  const slate = reefFinish(seconds);
  slate.map = strataMap();
  const lining = new T.MeshStandardMaterial({
    vertexColors: true,
    map: slate.map,
    side: T.DoubleSide,
    roughness: 0.86,
  });
  root.add(door, new T.Mesh(vault(), lining));
  const tunnel = den();
  const sparks: number[] = [];
  const colours: number[] = [];

  function halo(x: number, y: number, z: number, colour: number) {
    sparks.push(x, y, z);
    colours.push(...new T.Color(colour).toArray());
  }

  function rock(
    x: number,
    y: number,
    z: number,
    rx: number,
    ry: number,
    rz: number,
  ) {
    const tint = new T.Color(z < gate ? 0x584b80 : 0x365482);
    tint.multiplyScalar(0.65 + 0.52 * random());
    if (y === floor) {
      layout.put(
        plane,
        shade,
        x,
        floor + 0.031,
        z,
        rx * 4.38,
        rz * 4.38,
        1,
        -Math.PI / 2,
      );
    }
    layout.put(
      boulder,
      { material: slate, tint },
      x,
      y,
      z,
      rx,
      ry,
      rz,
      0,
      random() * tau,
    );
  }
  function cluster(
    x: number,
    y: number,
    z: number,
    h: number,
    colour: number,
    down = false,
  ) {
    const tint = new T.Color(colour);
    const sign = down ? -1 : 1;
    for (let i = -2; i <= 2; i++) {
      const height = h * (1 - 0.27 * Math.abs(i)) * (1.09 - random() * 0.19);
      const width = h * (0.092 + random() * 0.059);
      const twist = 0.312 * i + 0.09 * Math.sin(z);
      layout.put(
        quartz,
        { material: ore, tint },
        x + i * h * 0.08,
        y,
        z + 0.15 * h * Math.sin(i * 12.23),
        width,
        height,
        width,
        down ? Math.PI : 0,
        0.38,
        twist,
      );
    }
    halo(x, y + 0.74 * h * sign, z + 0.18, colour);
  }
  function colony(x: number, z: number, h: number) {
    const outer = z < gate;
    rock(x, floor, z, h * 1.23, h * 0.72, h);
    layout.put(
      branch,
      { material: ore, tint: new T.Color(outer ? 0xff6549 : 0xec5097) },
      x,
      floor + h * 0.48,
      z,
      h,
      h * 1.1,
      h,
      0,
      random() - 0.5,
    );
    layout.put(
      coral,
      { material: ore, tint: new T.Color(outer ? 0xf9ac34 : 0x6da6fb) },
      x * 0.88,
      floor + h * 0.38,
      z + 0.56 * h,
      h * 0.76,
    );
  }

  // Turquoise crystals mark the way out, amethysts the shark's territory.
  for (const sign of sides) {
    const mouth = new T.Mesh(tunnel, lining);
    mouth.position.x = sign * 5.2;
    root.add(mouth);
    for (let i = 0; i < 5; i++) {
      const x = sign * (7.53 + 2.42 * i);
      const z = -43.7 + 0.21 * i;
      rock(x, -4.62, z, 3.01, 8.52 + 0.7 * random(), 3.01);
      rock(x, -0.5, z, 3.18, 3.79, 3.35);
      rock(x, floor, z + 4, 3.53, 3.35, 3.9);
      cluster(x, -8.22, z + 5.4, 2.92, 0x45ffec);
    }
    for (let i = 0; i < 6; i++) {
      const x = sign * ((5.3 * i) / 5);
      rock(x, 1.8 - 0.032 * x * x, -40.46, 2.1, 2.44, 2.73);
      cluster(x, 0.42, -39.29, 0.8 + random() * 0.49, 0x82eafc, true);
    }
    colony(sign * 5.87, -35.12, 2.47);
    colony(sign * 3.86, -38.81, 1.61);
    for (let i = 0; i < 15; i++) {
      const z = -42 - 2.24 * i;
      const x =
        sign * (1.12 + Math.max(passageWidth(z + 1.6), passageWidth(z - 1.6)));
      const crystalColour = z < gate ? 0xd290ff : 0x5fffe3;
      rock(x + sign * 1.52, -3.69, z, 1.92, 7.53, 1.9);
      rock(x - sign * 0.52, floor, z, 2.66, 2.8, 2.44);
      rock(x * 0.83, 1.73, z, 2.48, 2.91, 2.69);
      if (i % 2 === 0) {
        cluster(x * 0.81, -8.72, z, 2.69, crystalColour);
        cluster(x * 0.6, 1.18, z, 1.84, crystalColour, true);
      } else {
        colony(x * 0.58, z, 1.28 + 0.88 * random());
      }
      for (let j = 0; j < 4; j++) {
        const s = random() * 0.8 + 0.23;
        rock(x * (0.2 + random() * 0.62), floor, z + random(), s, s * 0.82, s);
      }
    }
    for (let i = 0; i < 18; i++) {
      const angle = (i * tau) / 18;
      const x = sign * 5.2 + 4.09 * Math.sin(angle);
      const y = -4.15 + 3.46 * Math.cos(angle);
      rock(x, y, -75.37, 1.31, 1.12, 1.32);
      if (i % 3 === 0) {
        halo(x, y, -74.12, 0xa179ff);
      }
    }
    cluster(sign * 8.15, -7.91, -72.6, 1.91, 0xf076ff);
    colony(sign * 4.6, -71.22, 1.87);
  }
  cluster(0, -8.9, -72.11, 2.6, 0xff8670);
  for (let i = 0; i < 23; i++) {
    const z = -42 - i * 1.47;
    const x = (random() - 0.5) * passageWidth(z);
    rock(x, 3.3, z, 3.26, 2.53, 2.71);
    cluster(
      x,
      2.09,
      z,
      1.1 + random() * 1.42,
      z < gate ? 0xc579ff : 0x66e8f8,
      true,
    );
  }
  rock(0, 1.86, gate, 6.43, 2.66, 2.8);
  rock(0, floor, -72.2, 2.4, 2.15, 2.26);
  for (const sign of sides) {
    rock(8.15 * sign, floor, -72.6, 2.75, 3.27, 2.74);
    rock(sign * 4.52, 1.22, gate, 2.6, 2.26, 2.08);
  }
  layout.bake(root);
  root.traverse((part) => {
    part.castShadow = false;
    part.receiveShadow = false;
  });
  const lights = new T.BufferGeometry();
  lights.setAttribute("position", new T.Float32BufferAttribute(sparks, 3));
  lights.setAttribute("color", new T.Float32BufferAttribute(colours, 3));
  const shine = new T.PointsMaterial({
    vertexColors: true,
    size: 5.86,
    map: mist,
    depthWrite: false,
    transparent: true,
    blending: T.AdditiveBlending,
  });
  root.add(new T.Points(lights, shine));
  function update(time: number, opening: number) {
    seconds.value = time;
    shine.opacity = 0.54 + 0.095 * Math.sin(time * 1.31);
    door.position.y = -11.2 * T.MathUtils.smootherstep(opening, 0, 1);
    door.visible = opening < 1;
  }
  return { root, update };
}
