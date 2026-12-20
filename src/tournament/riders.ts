import * as T from "three";
import { vec } from "../art";
import { Parts, lathe, rings, tau } from "../character/model";
import type { House } from "../houses";
import { palette, type Swatch } from "../people/palette";
import { Puppet, gilt, ink, leather } from "../people/rig";
import { team, teamSize } from "./match";

export interface RiderPose {
  position: T.Vector3;
  yaw: number;
  visible: boolean;
  carrying?: boolean;
  slowed?: number;
}

const skins = [0xffc28c, 0xbc7449, 0xffc69f, 0x99533b, 0xe79762];
const locks = [0x43222c, 0xd57328, 0xffc572, 0x371b1f, 0x983621, 0x5e3421];

function colours(house: House, index: number) {
  return palette({
    job: "pupil",
    coat: new T.Color(house.velvet).getHex(),
    trim: house.tint,
    scarf: index % teamSize === 0 ? gilt : house.tint,
    skin: skins[index % skins.length],
    hair: locks[index % locks.length],
    eyes: index % 2 ? 0x44685c : 0x71412a,
  });
}

// A narrow racing broom. Its centre sits at the same height as the player's
// saddle. The shoulders and the grip share this frame even on steep turns.
function racingBroom(parts: Parts<Swatch>) {
  parts.cord(
    [
      [0, 0.63, -1.16],
      [0, 0.56, -0.59],
      [0, 0.475, 0],
      [0, 0.44, 0.77],
    ],
    [0.072, 0.039, 0.05, 0.106],
    0x9e4823,
    "gloss",
    9,
    12,
  );
  parts.oval([0, 0.63, -1.16], [0.073, 0.074, 0.094], gilt, "gold");
  for (let i = 0; i < 10; i++) {
    const a = (i * tau) / 10;
    const c = Math.cos(a);
    const s = Math.sin(a);
    parts.cord(
      [
        [0.068 * c, 0.44 + 0.068 * s, 0.59],
        [0.109 * c, 0.41 + 0.091 * s, 0.86],
        [0.133 * c, 0.4 + 0.128 * s, 1.16],
        [0.101 * c, 0.54 + 0.126 * s, 1.64 + 0.084 * s],
      ],
      [0.047, 0.068, 0.093, 0.002],
      [0x8c3918, 0xc76c29, 0xf29936][i % 3],
      "satin",
      5,
      5,
    );
  }
  parts.add(
    new T.CylinderGeometry(0.165, 0.116, 0.24, 10)
      .rotateX(Math.PI / 2)
      .translate(0, 0.437, 0.745),
    "coat",
  );
  for (const [radius, z] of [
    [0.119, 0.62],
    [0.169, 0.865],
  ]) {
    parts.add(
      new T.TorusGeometry(radius, 0.021, 5, 12).translate(0, 0.44, z),
      gilt,
      "gold",
    );
  }
}

function uniform(parts: Parts<Swatch>) {
  parts.add(
    lathe(
      [
        [0, 0.08],
        [0.03, 0.28],
        [0.27, 0.222],
        [0.48, 0.249],
        [0.579, 0.14],
      ],
      16,
    )
      .rotateX(-0.49)
      .translate(0, 0.53, 0),
    "coat",
    "wool",
  );
  parts.add(
    lathe(
      [
        [0, 0.25],
        [0.065, 0.245],
      ],
      16,
    )
      .rotateX(-0.49)
      .translate(0, 0.659, -0.069),
    leather,
  );
  parts.oval([0, 1.05, -0.275], [0.246, 0.093, 0.22], "scarf", "wool");
  for (const s of [-1, 1]) {
    const x = 0.197 * s;
    parts.oval([x, 0.993, -0.23], [0.154, 0.111, 0.161], "trim");
    parts.oval([x, 0.965, -0.23], [0.157, 0.064, 0.165], gilt, "gold");
    parts.cord(
      [
        [0.124 * s, 0.631, 0],
        [x, 0.389, -0.166],
        [x, 0.221, 0.094],
      ],
      [0.131, 0.109, 0.08],
      ink,
      "satin",
      8,
      6,
    );
    parts.oval([x, 0.385, -0.186], [0.112, 0.121, 0.087], leather);
    parts.oval([x, 0.38, -0.233], [0.073, 0.081, 0.051], gilt, "gold");
    parts.cord(
      [
        [x, 0.323, -0.064],
        [x, 0.185, 0.121],
        [x, 0.088, 0.034],
      ],
      [0.107, 0.103, 0.058],
      leather,
    );
    parts.oval([x, 0.11, 0.057], [0.098, 0.064, 0.156], ink);
  }
  // The left glove stays on the handle. Only the free arm needs joints.
  parts.cord(
    [
      [-0.221, 0.956, -0.237],
      [-0.256, 0.741, -0.341],
      [-0.05, 0.578, -0.588],
    ],
    [0.121, 0.102, 0.054],
    "coat",
  );
  parts.oval([-0.052, 0.58, -0.597], [0.089, 0.078, 0.088], leather);
}

function flyingCap(rig: Puppet, head: T.Bone) {
  const cap = new Parts<Swatch>();
  const eyes = new Parts<Swatch>();
  const lids = rig.joint(head, [0, -0.017, 0]);
  cap.oval([0, 0, 0], [0.287, 0.304, 0.276], "face", "satin", 0, 18, 12);
  cap.oval([0, 0.025, 0.076], [0.319, 0.28, 0.252], "hair");
  cap.oval([0, 0.153, 0.021], [0.332, 0.24, 0.336], "coat", "satin", 0, 18, 10);
  cap.add(
    lathe(
      [
        [0.115, 0.331],
        [0.152, 0.34],
        [0.182, 0.332],
      ],
      20,
    ).translate(0, 0, 0.021),
    leather,
  );
  cap.cord(
    Array.from({ length: 9 }, (_, i) => {
      const angle = (Math.PI * i) / 8;
      return [
        0,
        0.164 + 0.233 * Math.sin(angle),
        0.021 - 0.335 * Math.cos(angle),
      ];
    }),
    0.022,
    "trim",
    "satin",
    5,
    10,
  );
  for (const s of [-1, 1]) {
    cap.oval([0.284 * s, 0.006, -0.037], [0.057, 0.154, 0.115], leather);
    cap.oval([0.325 * s, 0.012, -0.037], [0.029, 0.085, 0.076], gilt, "gold");
    cap.oval([0.262 * s, -0.118, 0.098], [0.065, 0.122, 0.081], "glint");
    // Tinted goggles pushed up above the eyes.
    cap.oval([0.118 * s, 0.18, -0.292], [0.11, 0.091, 0.045], gilt, "gold");
    cap.oval(
      [0.114 * s, 0.185, -0.313],
      [0.087, 0.071, 0.037],
      0x163758,
      "gloss",
    );
    cap.oval(
      [0.114 * s - 0.022, 0.209, -0.345],
      [0.031, 0.009, 0.005],
      0x85e2ff,
      "gloss",
      0.32,
      6,
      3,
    );
    const x = s * 0.106;
    eyes.oval(
      [x, 0, -0.25],
      [0.063, 0.074, 0.028],
      0xfffaeb,
      "satin",
      0,
      10,
      6,
    );
    eyes.oval([x, 0, -0.267], [0.047, 0.057, 0.021], ink, "gloss", 0, 10, 6);
    eyes.oval(
      [x - 0.015, 0.016, -0.286],
      [0.013, 0.013, 0.005],
      0xffffff,
      "gloss",
      0,
      6,
      3,
    );
  }
  cap.cord(
    [
      [-0.061, -0.122, -0.246],
      [0, -0.144, -0.248],
      [0.061, -0.122, -0.246],
    ],
    [0.003, 0.012, 0.003],
    0x832832,
    "satin",
    4,
    5,
  );
  rig.dress(head, cap);
  rig.dress(lids, eyes);
  return lids;
}

function kit(beater: boolean) {
  const rig = new Puppet();
  const base = rig.joint(null, [0, 0, 0]);
  const parts = new Parts<Swatch>();
  racingBroom(parts);
  uniform(parts);
  rig.dress(base, parts);

  const cape = rig.joint(base, [0, 1.031, -0.186]);
  const cloth = (start: number, end: number) =>
    rings(3, 18, (angle, row) => {
      const u = T.MathUtils.lerp(end, start, row / 2);
      return [
        Math.sin(angle) * (0.214 + 0.213 * u),
        -0.192 * Math.sin(u * 2.26) + Math.cos(angle) * 0.038,
        u * (1.14 + 0.086 * Math.cos(4 * angle)),
      ];
    });
  parts.add(cloth(0, 0.83), "coat", "wool");
  parts.add(cloth(0.83, 0.926), "trim");
  parts.add(cloth(0.926, 0.96), gilt, "gold");
  parts.add(cloth(0.96, 1), "coat");
  parts.jewel([0, -0.118, 0.633], 0.159, 0, -1.45);
  rig.dress(cape, parts);
  const head = rig.joint(base, [0, 1.324, -0.348]);
  const eyes = flyingCap(rig, head);
  const sleeve = rig.joint(base, [0.215, 0.959, -0.23]);
  parts.add(
    lathe(
      [
        [-1, 0.092],
        [-0.19, 0.117],
        [0, 0.111],
      ],
      10,
    ),
    "coat",
  );
  parts.add(
    lathe(
      [
        [-1, 0.096],
        [-0.867, 0.102],
      ],
      10,
    ),
    "trim",
  );
  rig.dress(sleeve, parts);
  const gauntlet = rig.joint(base, [0, 0, 0]);
  parts.add(
    lathe(
      [
        [-1, 0.059],
        [-0.31, 0.084],
        [0, 0.087],
      ],
      10,
    ),
    leather,
  );
  parts.add(
    lathe(
      [
        [-0.9, 0.068],
        [-0.83, 0.07],
      ],
      10,
    ),
    gilt,
    "gold",
  );
  rig.dress(gauntlet, parts);
  const hand = rig.joint(base, [0, 0, 0]);
  parts.oval([0, 0, 0], [0.09, 0.094, 0.101], leather);
  if (beater) {
    parts.add(
      lathe(
        [
          [-0.167, 0.009],
          [-0.14, 0.055],
          [-0.07, 0.036],
          [0.179, 0.034],
          [0.397, 0.086],
          [0.68, 0.109],
          [0.76, 0.077],
          [0.773, 0.001],
        ],
        12,
      ),
      0x9d542e,
      "gloss",
    );
    for (const y of [0.522, 0.673]) {
      parts.add(
        lathe(
          [
            [y, 0.112],
            [y + 0.049, 0.112],
          ],
          12,
        ),
        gilt,
        "gold",
      );
    }
  }
  rig.dress(hand, parts);
  const fit = rig.seasonalGeometry();
  return { rig, fit, head, eyes, cape, sleeve, gauntlet, hand };
}

const down = vec(0, -1, 0);
const jointAxis = vec();
function connect(bone: T.Bone, to: T.Vector3) {
  jointAxis.subVectors(to, bone.position);
  bone.scale.y = jointAxis.length();
  bone.quaternion.setFromUnitVectors(down, jointAxis.normalize());
}

// One shared rig pattern per kit, one draw per moving rider. The palette
// can change between matches without allocating another set of skeletons.
export function teams(root: T.Group, home: House, away: House) {
  const player = kit(false);
  const beater = kit(true);
  return Array.from({ length: 2 * teamSize }, (_, index) => {
    const role = index % teamSize;
    const batting = role === 4 || role === 5;
    const outfit = batting ? beater : player;
    const uniforms = new Map<House, T.BufferGeometry>();
    function uniformFor(house: House) {
      let geometry = uniforms.get(house);
      if (!geometry) {
        geometry = outfit.fit(colours(house, index)).geometry;
        uniforms.set(house, geometry);
      }
      return geometry;
    }
    const initial = uniformFor(team(index) === 0 ? home : away);
    const { mesh, bone } = outfit.rig.instantiate(initial);
    mesh.name = [
      "Ловец",
      "Охотник",
      "Охотник",
      "Охотник",
      "Загонщик",
      "Загонщик",
      "Вратарь",
    ][role];
    mesh.boundingSphere = new T.Sphere(vec(0, 0.82, 0), 1.96);
    mesh.visible = false;
    root.add(mesh);
    const head = bone(outfit.head);
    const eyes = bone(outfit.eyes);
    const hand = bone(outfit.hand);
    const sleeve = bone(outfit.sleeve);
    const gauntlet = bone(outfit.gauntlet);
    const cape = bone(outfit.cape);
    let last = -Infinity;
    let reach = 0;
    let bank = 0;
    let rise = 0;
    function dress(house: House) {
      mesh.geometry = uniformFor(house);
      last = -Infinity;
    }
    function update(
      time: number,
      pose: RiderPose | undefined,
      balls: readonly T.Vector3[],
    ) {
      mesh.visible = !!pose?.visible;
      if (!pose?.visible) {
        last = -Infinity;
        return;
      }
      const t = time + index * 2.48;
      const dt = time - last;
      const turning = pose.yaw - mesh.rotation.y;
      const continuous = dt >= 0 && dt < 0.25;
      if (dt === 0) {
        return;
      }
      const turn = continuous
        ? Math.atan2(Math.sin(turning), Math.cos(turning)) / dt
        : 0;
      const climb = continuous ? (pose.position.y - mesh.position.y) / dt : 0;
      const blend = continuous ? 1 - Math.exp(-dt * 6) : 1;
      last = time;
      bank = T.MathUtils.lerp(
        bank,
        T.MathUtils.clamp(turn * 0.115, -0.4, 0.4),
        blend,
      );
      rise = T.MathUtils.lerp(
        rise,
        T.MathUtils.clamp(climb * 0.043, -0.34, 0.34),
        blend,
      );
      mesh.position.copy(pose.position);
      // Keep the glove under the ball in steep climbs. A bludger hit
      // briefly rocks the player back before they right the broom.
      const steady = pose.carrying ? 0.18 : 1;
      const stagger = pose.slowed ?? 0;
      mesh.rotation.set(
        rise * steady + 0.14 * stagger * Math.sin(9 * stagger),
        pose.yaw,
        bank * steady + 0.23 * stagger * Math.sin(12 * stagger),
        "YXZ",
      );
      head.rotation.set(
        0.03 * Math.sin(t * 2.6) - rise,
        bank * 0.62,
        -bank * 0.46,
      );
      eyes.scale.y = Math.min(1, 0.03 + 16 * Math.abs((t % 4) - 1.45));
      cape.rotation.x = -0.063 - Math.sin(t * 6.3) * 0.059;

      if (batting) {
        const near = Math.min(
          balls[1].distanceTo(pose.position),
          balls[2].distanceTo(pose.position),
        );
        const swing = 1 - T.MathUtils.smoothstep(near, 0.7, 3.6);
        gauntlet.position.set(0.455, 0.821, -0.21);
        hand.position.set(0.596, 0.93, -0.391);
        hand.rotation.set(0.51 - swing * 1.92, 0, -0.58, "ZXY");
      } else {
        const target = role === 0 ? balls[3] : balls[0];
        const saving = role === 6 || role === 0;
        const near =
          1 - T.MathUtils.smoothstep(target.distanceTo(pose.position), 1, 4);
        const raised = pose.carrying ? 1 : saving ? 0.32 + near * 0.68 : 0;
        reach = T.MathUtils.lerp(reach, raised, blend);
        gauntlet.position.set(
          0.257 + 0.11 * reach,
          0.742 + 0.085 * reach,
          -0.335,
        );
        hand.position.set(
          0.053 + 0.45 * reach,
          0.592 + (saving ? 0.72 : 0.32) * reach,
          -0.524,
        );
      }
      connect(sleeve, gauntlet.position);
      connect(gauntlet, hand.position);
    }
    return { dress, update };
  });
}
