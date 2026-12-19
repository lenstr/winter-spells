import { Group, MathUtils, Mesh, Vector3 } from "three";
import { bone, morphBinding, Parts, type Point } from "../character/model";
import { plume, type Dyes } from "./plumage";

const up: Point = [0, 1, 0];
const bindWing = morphBinding();
export const outerTip = new Vector3(3.21, 0.025, 0.24);

// The outer quills radiate from the hand, the inner row fans from the arm.
function flightFeathers(parts: Parts, dyes: Dyes) {
  for (let i = 0; i < 10; i++) {
    const t = i / 9;
    const reach =
      3.2 +
      0.153 * Math.sin(4.1 * t) -
      1.14 * t * t +
      0.043 * Math.sin(i * 3.48);
    const sweep = 0.24 + 1.24 * Math.sin(1.62 * t);
    plume(
      parts,
      [1.32 + (1 - t) * 0.34, 0.028, -0.22 + 0.36 * t],
      [reach, 0.031 - 0.18 * t, sweep],
      0.145 + 0.056 * t,
      dyes.outer[i % 3],
      up,
      -0.026 + 0.05 * t,
      true,
      dyes.tip,
    );
  }
  for (let i = 0; i < 11; i++) {
    const t = i / 10;
    plume(
      parts,
      [1.36 * t, 0.104 - 0.09 * t, 0.01],
      [
        0.18 + 1.63 * t,
        -0.142,
        1.22 + 0.29 * Math.sin(t * 2.45) + 0.061 * Math.cos(i * 4.37),
      ],
      0.168,
      dyes.inner[i % 3],
      up,
      0.025,
      true,
      dyes.tip,
    );
  }
}

function coverts(parts: Parts, face: number, dyes: Dyes) {
  // Overlapping rows of short, pale down hide the roots of the long quills.
  const normal: Point = [0, face, 0];
  for (let row = 0; row < 3; row++) {
    const count = 15 - row;
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const x = t * (1.84 - 0.116 * row);
      const z = -0.04 - 0.31 * Math.sin(1.48 * t);
      const extra = face * 0.045 * row;
      const base = 0.106 - 0.084 * t + face * 0.067;
      const reach = 1 - row * 0.273;
      const tip = 0.75 + 0.67 * Math.sin(t * Math.PI) - 0.625 * t;
      const tone = [dyes.accent, dyes.light, dyes.soft, dyes.pearl][
        row + (i % 3 === 0 ? 1 : 0)
      ];
      plume(
        parts,
        [x - 0.1, base, z + 0.05],
        [
          x + reach * (0.32 + t * t * 0.78),
          base - 0.103 * reach + extra,
          z + reach * (0.39 + tip * 0.72),
        ],
        0.144 - 0.009 * row,
        tone,
        normal,
        face === 1 ? 0.058 + row * 0.023 : 0.061,
      );
    }
  }
}

function wingGeometry(dyes: Dyes) {
  const parts = new Parts();
  const wing = new Group();
  flightFeathers(parts, dyes);
  coverts(parts, 1, dyes);
  coverts(parts, -1, dyes);
  parts.cord(
    [
      [-0.09, 0, 0.02],
      [0.36, 0.097, -0.04],
      [1.34, 0.055, -0.292],
      [1.87, 0.007, -0.269],
      [2.67, 0.05, 0.19],
    ],
    [0.21, 0.188, 0.146, 0.086, 0.002],
    dyes.soft,
    "satin",
    12,
    22,
  );
  for (let i = 0; i < 10; i++) {
    const t = i / 9;
    plume(
      parts,
      [1.33 * t, 0.174 - 0.09 * t, -0.18 - 0.26 * t],
      [0.47 + 1.59 * t, 0.238 - 0.19 * t, 0.136 - 0.34 * t],
      0.114,
      i % 2 ? dyes.pearl : dyes.shoulder,
      up,
      0.068,
    );
  }
  parts.oval([0.031, 0.014, -0.009], [0.284, 0.224, 0.25], dyes.soft);
  parts.attach(wing);
  const mesh = wing.children[0] as Mesh;

  // One shared mesh. Its two morphs let the fingers lag behind the arm on
  // both strokes, with far less deformation close to the joint.
  const geometry = mesh.geometry;
  for (const sign of [-1, 1]) {
    const bent = geometry.clone();
    const vertices = bent.getAttribute("position");
    for (let i = 0; i < vertices.count; i++) {
      const x = vertices.getX(i);
      const z = vertices.getZ(i);
      const arm = MathUtils.smoothstep(x, 0.72, 3.8);
      vertices.setY(i, vertices.getY(i) + sign * (0.7 * arm + z * 0.11));
      vertices.setX(i, x - 0.125 * arm);
    }
    bent.computeVertexNormals();
    (geometry.morphAttributes.position ??= []).push(
      bent.getAttribute("position"),
    );
    (geometry.morphAttributes.normal ??= []).push(bent.getAttribute("normal"));
  }
  bindWing(mesh);
  return mesh;
}

export function wings(body: Group, dyes: Dyes) {
  const source = wingGeometry(dyes);
  return [-1, 1].map((side) => {
    const shoulder = bone(body, [0.32 * side, 1.335, -0.46]);
    shoulder.scale.x = side;
    const wing = source.clone();
    wing.customDepthMaterial = source.customDepthMaterial;
    shoulder.add(wing);
    function beat(
      time: number,
      phase: number,
      flight: number,
      power: number,
      bank: number,
    ) {
      const fold = 1 - MathUtils.smootherstep(flight, 0.02, 0.89);
      const flex = -Math.cos(phase) * power;
      const stroke = Math.sin(phase) * power;
      const rest = 0.014 * Math.cos(time * 2.34);
      shoulder.position.x = side * (0.305 + fold * 0.152);
      wing.rotation.set(
        1.4 * fold - flight * 0.086,
        -1.511 * fold - 0.054 * flight,
        rest -
          fold * 0.104 +
          flight * (0.125 + stroke * 0.68 - side * bank * 0.126),
        "YZX",
      );
      wing.scale.set(1 - 0.49 * fold, 1 - 0.28 * fold, 1 - 0.44 * fold);
      const weights = wing.morphTargetInfluences!;
      weights[0] = Math.max(0, -flex * flight);
      weights[1] = Math.max(0, flex * flight);
    }
    return { wing, beat };
  });
}
