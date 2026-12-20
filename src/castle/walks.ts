import * as T from "three";
import { mist, randomSequence, starMap } from "../art";
import { bone, lathe, Parts, type Point } from "../character/model";
import { Details } from "./details";
import { makePaints } from "./paints";
import { Mason, paint } from "./stonework";

const axis = -15.3;
const halfWidth = 1.74;
const bay = 4.02;
const first = 9.87;
const end = 32.03;

function pier(d: Details) {
  const { m, p } = d;
  m.block(p.shadow, 0, 0.154, 0, 0.73, 0.312, 0.73);
  m.taper(p.pale, 0.31, 0.52, 0.417, 0.315, 8);
  m.taper(p.gold, 0.52, 0.59, 0.327, 0.327, 8);
  m.taper(p.wall, 0.59, 2.77, 0.278, 0.214, 12, 0.79, 1);
  m.taper(p.gold, 2.69, 2.77, 0.254, 0.254, 12);
  m.taper(p.moulding, 2.77, 2.98, 0.235, 0.412, 8);
  m.block(p.pale, 0, 3.012, 0, 0.742, 0.128, 0.742);
  for (let i = 0; i < 4; i++) {
    m.local(0, 0, 0, (i * Math.PI) / 2, () => {
      m.beam(p.gold, [0, 0.62, 0.271], [0, 2.698, 0.211], 0.032);
      d.sparkle(0, 1.19, 0.257, 0.118, true);
    });
  }
}

function arcade(d: Details, side: number) {
  const { m, p } = d;
  const start = 7.07;
  const width = end - start;
  const centre = (side * (end + start)) / 2;
  const runner = side < 0 ? p.navy : paint(p.navy.material, 0x12514e);
  m.local(centre, 4, axis, 0, () => {
    m.block(p.shadow, 0, -0.069, 0, width, 0.154, 3.62);
    m.block(runner, 0, 0.009, 0, width, 0.009, 2.71);
    for (const dir of [-1, 1]) {
      for (const z of [1.179, 1.286]) {
        m.block(p.gold, 0, 0.016, dir * z, width, 0.006, 0.026);
      }
      for (let j = 0; j < 20; j++) {
        m.local((j - 9.5) * 1.21, 0.019, 1.049 * dir, 0, () => {
          m.face(
            p.gold,
            [-0.088, 0, 0],
            [0, 0, 0.05],
            [0.088, 0, 0],
            [0, 0, -0.05],
          );
        });
      }
    }
  });
  for (let i = 0; i <= 5; i++) {
    const x = side * (first + i * bay);
    for (const flank of [-1, 1]) {
      m.local(x, 4, axis + flank * halfWidth, 0, () => pier(d));
    }
    // A transverse pair of Gothic ribs seen down the length of the walk.
    m.local(x, 4, axis, Math.PI / 2, () => {
      d.vault(p.moulding, 2.928, 1.16, 0.221, 3, -0.138, 0.276, 7, true);
      d.vault(p.gold, 2.854, 1.11, 0.039, 3, -0.151, 0.302, 7);
      m.block(p.shadow, 0, 4.244, 0, 3.97, 0.259, 0.373);
      d.sparkle(0, 4.109, -0.191 * side, 0.199, true);
    });
    if (i === 5) {
      continue;
    }
    const mid = x + (side * bay) / 2;
    for (const flank of [-1, 1]) {
      m.local(mid, 4, axis + flank * halfWidth, flank > 0 ? Math.PI : 0, () => {
        d.vault(p.pale, bay - 0.534, 1.123, 0.217, 3, -0.17, 0.34, 8, true);
        d.vault(p.gold, bay - 0.597, 1.09, 0.042, 3, -0.177, 0.354, 8);
        // The last northern bay opens onto the stair to the teaching wing.
        if (flank < 0 && i === 4) {
          m.block(p.iron, 0, 4.25, 0, bay, 0.248, 0.472);
          m.block(p.gold, 0, 4.1, 0.06, bay, 0.06, 0.19);
          return;
        }
        m.block(p.shadow, 0, 0.472, 0, bay, 0.944, 0.432, 0.66, 1);
        m.block(p.moulding, 0, 0.914, 0, bay, 0.147, 0.543);
        m.block(p.gold, 0, 0.835, 0, bay, 0.034, 0.466);
        m.block(p.snow, 0, 1.028, 0, bay, 0.11, 0.565);
        m.block(p.iron, 0, 4.25, 0, bay, 0.248, 0.472);
        m.block(p.gold, 0, 4.231, 0, bay, 0.051, 0.483);
        m.block(p.snow, 0, 4.421, 0, bay, 0.1, 0.508);
        if (flank < 0) {
          m.block(p.wall, 0, 2.378, -0.264, bay, 3.414, 0.33, 0.83, 0.72);
          for (const j of [-1, 0, 1]) {
            m.local(j * 0.921, 1.214, -0.094, 0, () =>
              d.lancet(0.633, j ? 1.95 : 2.461, 1),
            );
          }
        }
        // Lift the last three pairs of lights above the pots on the eastern rail.
        const hanging = side > 0 && i >= 2;
        if (hanging) {
          m.block(p.iron, 0, 3.967, 0.116, 0.043, 0.412, 0.043);
        }
        const light = hanging
          ? m.local(0, 3.212, 0.136, 0, () => d.lantern(0.652))
          : m.local(0, 1.084, 0.052, 0, () => d.lantern(0.896));
        light.glow(() => {
          if (!hanging) {
            d.panel(p.glow, 0, 1.48, 0.197, 2.52, 1.86, 0.25);
          }
          m.face(
            p.glow,
            [-1.395, 0.023, 1.66],
            [1.395, 0.023, 1.66],
            [1.395, 0.023, -0.52],
            [-1.395, 0.023, -0.52],
            1,
            1,
            0.229,
          );
        });
      });
    }
    if (i > 0) {
      const high = 9.37;
      for (const flank of [-1, 1]) {
        const edge = axis + flank * 2.084;
        m.face(
          p.roof,
          [mid - bay / 2, 8.35, edge],
          [mid + bay / 2, 8.35, edge],
          [mid + bay / 2, high, axis],
          [mid - bay / 2, high, axis],
          bay,
          2.292,
        );
        m.beam(p.gold, [x, 8.35, edge], [x, high, axis], 0.113);
        m.beam(p.snow, [x, 8.502, edge], [x + side * bay, 8.502, edge], 0.182);
      }
      m.block(p.gold, mid, high, axis, bay, 0.196, 0.264);
      m.block(p.snow, mid, high + 0.125, axis, bay, 0.11, 0.299);
    }
  }
}

function alcove(d: Details, west: boolean) {
  const { m, p } = d;
  const wood = paint(p.navy.material, 0x632f29);
  const dark = west ? p.navy : paint(p.navy.material, 0x104847);
  m.block(p.wall, 0, 2.18, -0.281, 4.13, 4.36, 0.561);
  m.block(dark, 0, 1.778, 0.049, 3.36, 3.56, 0.123);
  m.block(p.moulding, 0, 0.194, 0.13, 3.82, 0.388, 0.492);
  m.block(p.shadow, 0, 4.299, 1.015, 4.3, 0.222, 2.55);
  m.block(p.snow, 0, 4.46, 1.015, 4.352, 0.104, 2.61);
  d.vault(p.moulding, 3.164, 1.41, 0.279, 2.451, 0.11, 0.304, 9, true);
  d.vault(p.gold, 3.093, 1.379, 0.051, 2.451, 0.122, 0.311, 9);
  for (const s of [-1, 1]) {
    m.block(p.moulding, s * 1.718, 1.29, 0.244, 0.277, 2.609, 0.422);
    m.block(p.gold, s * 1.565, 1.29, 0.29, 0.053, 2.59, 0.31);
    const light = m.local(s * 1.758, 2.3, 0.866, 0, () => {
      m.beam(p.iron, [0, 0.588, -0.89], [0, 0.588, 0], 0.063);
      return d.lantern(0.761);
    });
    light.glow(() => {
      d.panel(p.glow, s * 1.661, 2.647, 0.915, 1.848, 1.976, 0.364);
    });
  }
  d.sparkle(0, 3.522, 0.27, 0.228, true);
  d.panel(p.glow, 0, 3.47, 0.378, 1.44, 1.641, 0.292);
  if (west) {
    // Individually framed roosts above the pigeonholes for outgoing mail.
    for (const j of [-1, 0, 1]) {
      const x = j * 1.037;
      const perch = j ? 1.28 : 1.733;
      m.local(x, perch, 0.129, 0, () => {
        m.block(p.iron, 0, 0.539, 0.017, 0.957, 1.32, 0.071);
        m.block(wood, 0, 0.494, 0.102, 0.93, 1.173, 0.134);
        m.block(p.dark, 0, 0.613, 0.19, 0.71, 0.953, 0.078);
        d.vault(p.gold, 0.765, 0.478, 0.067, 0.972, 0.165, 0.105, 6);
        for (const s of [-1, 1]) {
          m.block(p.gold, s * 0.416, 0.458, 0.206, 0.06, 1.011, 0.101);
          m.beam(
            wood,
            [s * 0.324, -0.48, 0.17],
            [s * 0.324, -0.12, 0.738],
            0.072,
          );
        }
        m.block(wood, 0, -0.092, 0.47, 1.025, 0.179, 0.829);
        m.block(p.gold, 0, -0.082, 0.891, 1.043, 0.041, 0.026);
      });
    }
    const envelope = paint(p.navy.material, 0xffddb4);
    for (let i = -2; i <= 2; i++) {
      const x = i * 0.586;
      m.block(wood, x, 0.452, 0.412, 0.566, 0.132, 0.58);
      m.block(p.gold, x, 0.478, 0.716, 0.493, 0.048, 0.03);
      m.block(envelope, x, 0.674, 0.537, 0.483, 0.312, 0.051);
      for (const s of [-1, 1]) {
        m.beam(wood, [x + s * 0.234, 0.842, 0.578], [x, 0.671, 0.578], 0.015);
      }
      m.block(p.carpet, x, 0.69, 0.584, 0.081, 0.082, 0.033);
    }
  } else {
    m.block(p.pale, 0, 0.177, 0.628, 3.409, 0.348, 0.719);
    m.block(p.gold, 0, 0.318, 0.625, 3.432, 0.051, 0.736);
    m.block(p.moulding, 0, 0.359, 0.622, 3.483, 0.061, 0.777);
    for (let j = -2; j <= 2; j++) {
      const h = 3.047 - Math.abs(j) * 0.327;
      m.local(j * 0.598, 0.431, 0.129, 0, () => d.lancet(0.462, h, 1));
    }
  }
}

export function owl(parent: T.Group, seat: number) {
  const spot = bone(parent, [seat * 1.037, seat ? 1.28 : 1.733, 0.754]);
  spot.scale.setScalar(seat ? 0.813 : 1);
  spot.rotation.y = -seat * 0.244;
  const plumage = seat < 0 ? 0xaf654a : seat > 0 ? 0x926b68 : 0xf5ebdf;
  const edge = seat ? 0x5b3931 : 0x9ca6c3;
  const body = new Parts();
  body.oval([0, 0.403, 0], [0.284, 0.382, 0.242], plumage);
  body.oval([0, 0.369, 0.117], [0.221, 0.291, 0.167], 0xffedcd);
  for (const s of [-1, 1]) {
    body.oval(
      [s * 0.253, 0.387, -0.032],
      [0.096, 0.274, 0.142],
      edge,
      "satin",
      s * 0.216,
    );
    for (let i = 0; i < 3; i++) {
      body.oval(
        [s * (0.208 + i * 0.027), 0.336, 0.089 - i * 0.043],
        [0.041, 0.149, 0.057],
        plumage,
        "satin",
        s * 0.223,
        8,
      );
      body.oval(
        [s * (0.073 + i * 0.041), 0.043, 0.117],
        [0.032, 0.045, 0.093],
        0xe9a33d,
        "satin",
        0,
        8,
      );
      body.oval(
        [s * 0.076, 0.251 + i * 0.074, 0.256],
        [0.045, 0.013, 0.021],
        edge,
        "satin",
        s * 0.435,
        8,
      );
    }
  }
  body.oval(
    [0, 0.574, 0.039],
    [0.319, 0.081, 0.245],
    seat ? 0x0f595f : 0xaf1930,
  );
  body.jewel([0, 0.551, 0.29], 0.083);
  body.attach(spot);
  const pivot = bone(spot, [0, 0.792, 0.038]);
  const head = new Parts();
  const pupils = bone(pivot, [0, 0.018, 0]);
  const eyes = new Parts();
  head.oval([0, 0, 0], [0.37, 0.303, 0.288], plumage, "satin", 0, 20);
  for (const s of [-1, 1]) {
    const x = s * 0.139;
    head.oval([x, -0.012, 0.189], [0.182, 0.191, 0.111], 0xfff3d9);
    head.cord(
      [
        [s * 0.06, 0.137, 0.087],
        [s * 0.243, 0.184, 0.046],
        [s * 0.336, 0.314, 0.013],
      ],
      [0.12, 0.097, 0.001],
      plumage,
    );
    head.oval(
      [s * 0.153, 0.159, 0.248],
      [0.139, 0.034, 0.04],
      edge,
      "satin",
      s * 0.213,
    );
    eyes.oval([x, 0, 0.286], [0.108, 0.112, 0.041], 0x341e27);
    eyes.oval([x, 0, 0.313], [0.094, 0.096, 0.033], 0xffb028);
    eyes.oval([x, 0, 0.336], [0.066, 0.078, 0.026], 0x190f25, "gloss");
    eyes.oval(
      [x - 0.02, 0.039, 0.364],
      [0.023, 0.023, 0.012],
      0xffffff,
      "satin",
      0,
      8,
    );
  }
  head.cord(
    [
      [0, -0.053, 0.227],
      [0, -0.08, 0.307],
      [0, -0.165, 0.32],
    ],
    [0.058, 0.041, 0.003],
    0xe48c29,
  );
  head.attach(pivot);
  eyes.attach(pupils);
  return (time: number) => {
    const phase = time + seat * 1.314;
    const turn = Math.sin(phase * 1.52) * 0.46 + Math.sin(phase * 0.71) * 0.44;
    pivot.rotation.y = turn;
    pivot.rotation.z = 0.135 * Math.sin(phase * 1.775);
    pivot.position.y = 0.792 + Math.sin(phase * 2.88) * 0.016;
    pupils.scale.y = Math.min(1, Math.abs(Math.cos(phase * 0.79)) * 16 + 0.03);
  };
}

function winterGarden(parent: T.Group) {
  const leaves = new Parts();
  const blossoms = new Parts();
  const rand = randomSequence(1933);
  const flowerColors = [0xf45284, 0xffb342, 0x88ecff, 0xd4a0ff];
  const pot = lathe(
    [
      [0, 0.23],
      [0.068, 0.246],
      [0.412, 0.331],
      [0.431, 0.37],
      [0.52, 0.366],
      [0.526, 0.002],
    ],
    16,
  );
  const rim = lathe(
    [
      [0.414, 0.378],
      [0.469, 0.378],
    ],
    16,
  );
  const pots: Point[] = [
    [-1.098, 0.386, 0.555],
    [0, 0.386, 0.555],
    [1.098, 0.386, 0.555],
  ];
  // Keep the doorway and the sight line from the opposite balustrade clear.
  for (let i = 1; i < 3; i++) {
    for (const side of [-1, 1]) {
      const lastBay = first + 4.5 * bay;
      pots.push([side * 1.647, 1.083, end - lastBay + i * bay]);
    }
  }
  for (const [index, point] of pots.entries()) {
    const [x, y, z] = point;
    leaves.add(pot.clone().translate(x, y, z), 0x226a73);
    leaves.add(rim.clone().translate(x, y, z), 0xfbbf53, "gold");
    leaves.jewel([x, y + 0.248, z + 0.291], 0.094);
    const tall = index === 1;
    for (let i = 0; i < 7; i++) {
      const a = i * 2.399;
      const radius = i ? 0.234 + rand() * 0.099 : 0;
      const tip: Point = [
        x + radius * Math.cos(a),
        y + (tall ? 2.16 : 1.62) - radius * 1.56 + rand() * 0.238,
        z + radius * Math.sin(a),
      ];
      leaves.cord(
        [
          [x, y + 0.489, z],
          [x + radius * Math.cos(a) * 0.34, y + 0.741, z],
          tip,
        ],
        [0.021, 0.012, 0.008],
        0x367450,
        "satin",
        5,
        4,
      );
      const leaf = new T.SphereGeometry(1, 8, 5);
      leaf
        .scale(0.081, 0.303, 0.039)
        .rotateX(0.944)
        .translate(0, 0.674, 0.216)
        .rotateY(a)
        .translate(x, y, z);
      leaves.add(leaf, i % 2 ? 0x378352 : 0x61b779);
      const tint = flowerColors[(index + i) % flowerColors.length];
      const size = i === 0 ? 0.136 : 0.087;
      for (let j = 0; j < 5; j++) {
        const petal = new T.SphereGeometry(1, 6, 4);
        petal.scale(size * 0.53, size * 0.94, size * 0.29);
        petal
          .rotateX(0.354)
          .translate(0, 0.752 * size, 0)
          .rotateZ(j * Math.PI * 0.4);
        petal
          .rotateY(Math.sin(a) * 0.63)
          .rotateX(-0.45)
          .translate(...tip);
        blossoms.add(petal, tint);
      }
      blossoms.oval(
        tip,
        [size * 0.451, size * 0.441, size * 0.49],
        0xffdd67,
        "gold",
        0,
        8,
      );
    }
  }
  leaves.attach(parent);
  blossoms.attach(parent);
  // A glass conservatory around the tallest of the winter flowers.
  const glass = new T.MeshPhysicalMaterial({
    color: 0x98f6f7,
    transparent: true,
    opacity: 0.165,
    metalness: 0.27,
    roughness: 0.1,
    depthWrite: false,
  });
  const cloche = new T.Mesh(
    lathe(
      [
        [0.011, 0.471],
        [2.153, 0.471],
        [2.35, 0.414],
        [2.506, 0.347],
        [2.586, 0.207],
        [2.62, 0.001],
      ],
      32,
    ),
    glass,
  );
  cloche.position.set(0, 0.391, 0.555);
  parent.add(cloche);
  const stand = new Parts();
  for (const h of [0.441, 1.004, 2.528]) {
    const band = new T.TorusGeometry(0.475, 0.021, 5, 36);
    stand.add(
      band.rotateX(Math.PI / 2).translate(0, h, 0.555),
      0xffbd68,
      "gold",
    );
  }
  stand.oval([0, 3.014, 0.555], [0.105, 0.128, 0.105], 0xffc15e, "gold");
  stand.attach(parent);
}

function sparkle(parent: T.Group) {
  const count = 82;
  const particles = new T.BufferGeometry();
  const points = new T.Float32BufferAttribute(new Float32Array(count * 3), 3);
  const colors = new T.Float32BufferAttribute(new Float32Array(count * 3), 3);
  particles.setAttribute("position", points);
  particles.setAttribute("color", colors);
  const material = new T.PointsMaterial({
    map: starMap,
    vertexColors: true,
    size: 0.166,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  const fireflies = new T.Points(particles, material);
  fireflies.frustumCulled = false;
  parent.add(fireflies);
  const halo = new T.Sprite(
    new T.SpriteMaterial({
      map: mist,
      color: 0xff9f50,
      blending: T.AdditiveBlending,
      depthWrite: false,
      opacity: 0.57,
    }),
  );
  halo.position.set(0, 2.701, 0.516);
  halo.scale.setScalar(1.69);
  parent.add(halo);
  return (time: number) => {
    for (let i = 0; i < count; i++) {
      const a = i * 1.867 + time * 0.43;
      const t = (i / count + time * 0.156) % 1;
      points.setXYZ(
        i,
        1.292 * Math.sin(a),
        0.742 + t * 2.547,
        0.884 + 0.496 * Math.cos(a),
      );
      const flash =
        Math.sin(t * Math.PI) * (0.5 + 0.5 * Math.sin(i + time * 3.23)) ** 4;
      colors.setXYZ(i, flash * 3.4, flash * 2.7, flash * 1.67);
    }
    points.needsUpdate = true;
    colors.needsUpdate = true;
  };
}

export function createWalks() {
  const m = new Mason();
  const paints = makePaints(() => m.random());
  const details = new Details(m, paints);
  const root = new T.Group();
  root.name = "Верхние галереи";
  const animations: ((time: number) => void)[] = [];
  for (const side of [-1, 1]) {
    const west = side < 0;
    const yaw = (-side * Math.PI) / 2;
    arcade(details, side);
    m.local(side * end, 4, axis, yaw, () => alcove(details, west));
    const display = bone(root, [side * end, 4, axis]);
    display.rotation.y = yaw;
    if (west) {
      for (const seat of [-1, 0, 1]) {
        animations.push(owl(display, seat));
      }
    } else {
      winterGarden(display);
      animations.push(sparkle(display));
    }
  }
  root.add(m.finish("Каменные своды и светильники", true));
  function update(time: number) {
    for (const tick of animations) {
      tick(time);
    }
  }
  update(0);
  return { root, update };
}
