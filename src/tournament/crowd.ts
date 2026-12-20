import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { randomSequence } from "../art";
import { lathe, Parts } from "../character/model";
import { houses, type House } from "../houses";
import { pitch, stands } from "../pitchPlan";
import { gilt, ink, leather, linen } from "../people/rig";

function merged(parts: Parts) {
  const shapes = Array.from(parts.take().values()).flat();
  return mergeGeometries(shapes.map((piece) => piece.geometry));
}

// The origin is the top of a cushion. Keep the legs folded over the lip
// and the shoulder free so a gesture never lifts a spectator out of a seat.
function supporter(house: House, variant: number) {
  const parts = new Parts();
  const coat = new T.Color(house.velvet).getHex();
  const trim = house.tint;
  const skin = [0xffc48f, 0x9d5739, 0xe59a69][variant];
  const hair = [0x702d1d, 0x251628, 0xb45421][variant];
  parts.add(
    lathe(
      [
        [0, 0.261],
        [0.19, 0.233],
        [0.488, 0.21],
        [0.54, 0.143],
      ],
      9,
    ),
    variant === 1 ? trim : coat,
  );
  parts.add(
    lathe(
      [
        [0.49, 0.23],
        [0.549, 0.251],
        [0.62, 0.21],
      ],
      9,
    ),
    variant === 1 ? coat : trim,
  );
  parts.add(
    lathe(
      [
        [0.53, 0.255],
        [0.553, 0.255],
      ],
      9,
    ),
    linen,
  );
  for (const s of [-1, 1]) {
    const x = s * 0.12;
    parts.cord(
      [
        [x, 0.1, 0],
        [x, 0.102, -0.293],
        [x, -0.186, -0.302],
      ],
      [0.1, 0.102, 0.072],
      ink,
      "satin",
      6,
      4,
    );
    parts.oval(
      [x, -0.187, -0.349],
      [0.097, 0.09, 0.141],
      leather,
      "satin",
      0,
      7,
      4,
    );
    parts.oval(
      [x, 0.804, -0.253],
      [0.034, 0.044, 0.023],
      ink,
      "satin",
      0,
      5,
      3,
    );
    parts.oval(
      [s * 0.233, 0.788, 0.051],
      [0.081, 0.177, 0.132],
      hair,
      "satin",
      0,
      7,
      4,
    );
  }
  parts.cord(
    [
      [-0.215, 0.474, 0],
      [-0.279, 0.252, -0.099],
      [-0.144, 0.209, -0.306],
    ],
    [0.094, 0.084, 0.067],
    coat,
    "satin",
    6,
    4,
  );
  parts.oval(
    [-0.146, 0.208, -0.291],
    [0.071, 0.071, 0.081],
    trim,
    "satin",
    0,
    6,
    3,
  );
  parts.oval([0, 0.833, -0.039], [0.25, 0.261, 0.24], skin, "satin", 0, 10, 6);
  parts.oval([0, 0.874, 0.035], [0.298, 0.287, 0.248], hair, "satin", 0, 9, 5);
  parts.oval(
    [0, 0.711, -0.25],
    [0.052, 0.026, 0.014],
    0x7d2933,
    "satin",
    0,
    6,
    3,
  );
  if (variant === 2) {
    parts.oval(
      [0.071, 1.052, -0.124],
      [0.224, 0.13, 0.174],
      hair,
      "satin",
      -0.34,
      8,
      4,
    );
    parts.oval([0, 1.209, 0.11], [0.148, 0.159, 0.146], hair, "satin", 0, 7, 4);
  } else {
    const witch = variant === 0;
    parts.add(
      lathe(
        [
          [0.94, witch ? 0.431 : 0.304],
          [0.973, witch ? 0.438 : 0.31],
          [0.995, 0.295],
          [1.12, 0.238],
          [witch ? 1.439 : 1.24, 0.003],
        ],
        10,
      ),
      coat,
    );
    parts.add(
      lathe(
        [
          [0.994, 0.301],
          [1.061, 0.274],
        ],
        10,
      ),
      trim,
    );
    if (!witch) {
      parts.oval([0, 1.241, 0], [0.096, 0.093, 0.096], linen, "satin", 0, 6, 3);
    }
  }
  return merged(parts);
}

function raisedArm(house: House, flag: boolean) {
  const sleeve = new Parts();
  const coat = new T.Color(house.velvet).getHex();
  sleeve.add(
    lathe(
      [
        [-0.068, 0.035],
        [0, 0.094],
        [0.328, 0.069],
      ],
      7,
    ),
    coat,
  );
  sleeve.add(
    lathe(
      [
        [0.285, 0.076],
        [0.319, 0.075],
      ],
      7,
    ),
    linen,
  );
  sleeve.oval(
    [0, 0.37, 0],
    [0.071, 0.088, 0.079],
    house.tint,
    "satin",
    0,
    7,
    4,
  );
  if (flag) {
    sleeve.add(
      lathe(
        [
          [0.249, 0.014],
          [0.871, 0.014],
        ],
        5,
      ),
      gilt,
    );
    const pennant = new T.ConeGeometry(0.152, 0.463, 4)
      .rotateZ(-Math.PI / 2)
      .scale(1, 1, 0.18)
      .translate(0.232, 0.698, 0);
    sleeve.add(pennant, house.tint);
    sleeve.jewel([0.101, 0.703, -0.024], 0.079);
  }
  return merged(sleeve);
}

interface Seat {
  base: T.Matrix4;
  phase: number;
}

export function crowd(root: T.Group) {
  const cloth = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.8,
  });
  const random = randomSequence(1102);
  const perch = new T.Object3D();
  const shoulder = new T.Matrix4().makeTranslation(0.214, 0.444, 0);
  const waving: { mesh: T.InstancedMesh; seats: Seat[]; flag: boolean }[] = [];
  function group(geometry: T.BufferGeometry, seats: Seat[]) {
    const mesh = new T.InstancedMesh(geometry, cloth, seats.length);
    mesh.name = "Болельщики";
    seats.forEach(({ base }, i) => mesh.setMatrixAt(i, base));
    mesh.receiveShadow = true;
    root.add(mesh);
    return mesh;
  }
  for (const [section, house] of houses.entries()) {
    // Each bank occupies three collision disks. Use the central one as
    // the bench origin and leave the middle aisle between the cushions.
    const end = section % 2 ? 1 : -1;
    const side = section < 2 ? -1 : 1;
    const [, [seatX, seatZ]] = stands.filter(
      ([x, z]) => x * end > 0 && z * side > 0,
    );
    const outfits: Seat[][] = [[], [], []];
    const hands: Seat[] = [];
    const pennants: Seat[] = [];
    for (let row = 0; row < 5; row++) {
      for (let col = -5; col <= 5; col++) {
        if (!col || random() < 0.13) {
          continue;
        }
        const x = seatX + col * 1.025 + 0.12 * (random() - 0.5);
        const z = seatZ - side * (2.31 - 1.12 * row);
        perch.position.set(pitch.x + x, 1.66 + row * 0.66, pitch.z + z);
        perch.rotation.y = Math.atan2(x * 0.74, z) + (random() - 0.5) * 0.33;
        perch.scale.setScalar(0.81 + 0.23 * random());
        perch.updateMatrix();
        const base = perch.matrix.clone();
        const phase = random() * Math.PI * 2;
        outfits[Math.floor(random() * 3)].push({ base, phase });
        const fans = random() < 0.24 ? pennants : hands;
        fans.push({ base: base.clone().multiply(shoulder), phase });
      }
    }
    outfits.forEach((seats, i) => group(supporter(house, i), seats));
    for (const seats of [pennants, hands]) {
      const flag = seats === pennants;
      const mesh = group(raisedArm(house, flag), seats);
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      mesh.computeBoundingSphere();
      mesh.boundingSphere!.radius += 1.7;
      waving.push({ mesh, seats, flag });
    }
  }

  const wave = new T.Matrix4();
  const angle = new T.Euler();
  return (time: number, cheer: number) => {
    for (const { mesh, seats, flag } of waving) {
      for (let i = 0; i < seats.length; i++) {
        const { base, phase } = seats[i];
        const swing = Math.sin(time * 4.7 + phase);
        const lift = flag ? 1 : 0.027 * (1 + swing) + 0.946 * cheer;
        angle.set(
          -2.39 + 2.12 * lift,
          0,
          -0.174 + lift * (0.32 * swing - 0.21),
          "ZXY",
        );
        wave.makeRotationFromEuler(angle).premultiply(base);
        mesh.setMatrixAt(i, wave);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
  };
}
