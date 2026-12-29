import * as T from "three";
import { keepers, challengers, inhabit } from "ref/estate/centaurs";
import { rivals } from "ref/estate/rivals";
import { seal } from "ref/estate/duelEffects";
import { seasons } from "ref/calendar";
import { ancientTree, arch } from "ref/estate/forest";
import { forestTrees, forestFloor } from "ref/estate/forestFlora";
import { shadow } from "ref/art";
import { Pack } from "./pack";
import { finish, marker } from "./academy";
import { localFrame } from "./estate";

declare function saveGuide(name: string, guide: object): Promise<void>;
declare function saveData(name: string, content: string): Promise<void>;

async function guardians() {
  const pack = new Pack();
  const poses: object[] = [];
  const roster: object[] = [];
  const duel = { rival: -1, attack: 0, hit: 0, defeated: 0 };
  for (const [index, keeper] of [...keepers, ...challengers].entries()) {
    let dressed;
    Object.assign(globalThis, {
      keeperArt: (_model, outfit) => {
        dressed = outfit;
      },
    });
    const { model } = finish(inhabit(keeper, index, duel));
    const { name, lines, colours } = keeper;
    poses.push({ ...marker(name, model), index });
    let tip = [0, 0, 0];
    model.traverse((child) => {
      if (child.isSprite && child.parent.userData.joint === "tool") {
        tip = child.position.toArray();
      }
    });
    roster.push({ name, lines, tip, glow: colours.glow, job: colours.job });
    for (const season of seasons) {
      dressed.setSeason(season);
      await pack.model(index + "_" + season, model, {
        rig: true,
        filter: (mesh) => mesh.isSkinnedMesh,
      });
    }
  }
  delete globalThis.keeperArt;
  await pack.write("centaurs");
  await saveGuide("centaurs", poses);
  await saveData(
    "forest.json",
    JSON.stringify({ roster, rivals }, null, 2) + "\n",
  );
}

function specimen(
  instances: T.InstancedMesh,
  index: number,
  inverse: T.Matrix4,
) {
  const part = new T.Mesh(instances.geometry, instances.material.clone());
  const matrix = new T.Matrix4();
  instances.getMatrixAt(index, matrix);
  part.applyMatrix4(matrix.premultiply(inverse));
  if (instances.instanceColor) {
    const tint = new T.Color();
    instances.getColorAt(index, tint);
    part.material.color.multiply(tint);
  }
  return part;
}

async function thickets() {
  const pack = new Pack();
  const kit = new Map();
  Object.assign(globalThis, {
    forestPart: (kind, trunks, leaves, trees) =>
      kit.set(kind, { trunks, leaves, trees }),
  });
  const colour = forestTrees(new T.Group(), new T.Group());
  delete globalThis.forestPart;
  const plants: object[] = [];
  let base = 0;
  const { trunks: brush, leaves: shrub } = kit.get("ground");
  for (const [kind, { trunks, leaves, trees }] of kit) {
    if (kind === "ground") continue;
    const patterns = kind === "oak" ? 3 : 2;
    for (const [i, tree] of trees.entries()) {
      const pose = new T.Object3D();
      trunks.getMatrixAt(i, pose.matrix);
      pose.matrix.decompose(pose.position, pose.quaternion, pose.scale);
      const key = kind + (i % patterns);
      plants.push({
        key,
        position: pose.position.toArray(),
        angle: tree.angle,
        scale: pose.scale.x,
      });
      if (i >= patterns) continue;
      const inverse = pose.matrix.clone().invert();
      const oak = new T.Group();
      oak.add(specimen(trunks, i, inverse));
      const shade = shadow(6.7, 6.43, 0.64);
      shade.position.y = 0.075;
      oak.add(shade);
      await pack.model(key, oak, { merge: true });
      for (const season of seasons) {
        colour(season);
        const canopy = new T.Group();
        if (leaves) canopy.add(specimen(leaves, i, inverse));
        for (let j = 0; j < 4; j++) {
          canopy.add(specimen(brush, (base + i) * 4 + j, inverse));
        }
        canopy.add(specimen(shrub, base + i, inverse));
        await pack.model(key + "_" + season, canopy, { merge: true });
      }
    }
    base += trees.length;
  }
  await pack.write("thickets");
  await saveGuide("thickets", plants);
}

export async function forest() {
  const pack = new Pack();
  const entry = new T.Group();
  arch(entry);
  const gate = entry.children[0];
  const oak = new T.Group();
  const light = ancientTree(oak);
  const trunk = oak.children[0];
  await saveGuide("elders", [marker("gate", gate), marker("heart", trunk)]);
  await pack.model("gate", gate, { local: true });
  const trails = new T.Group();
  Object.assign(globalThis, { separateGroundShade: true });
  const dress = forestFloor(trails);
  // Keep the contact shade with the moveable trunk. The light patterns
  // painted into the ground remain part of the woodland atmosphere.
  trails.position.y = 0.071;
  const floor = localFrame(trails, -60, 0, 270);
  for (const season of seasons) {
    light(season);
    await pack.model("heart_" + season, trunk, { local: true });
    finish(dress(season));
    await pack.model("ground_" + season, floor, { merge: true });
  }
  delete globalThis.separateGroundShade;
  await pack.model("counter", seal(true));
  await pack.model("sigil", seal(false));
  await pack.write("grove");
  await thickets();
  await guardians();
}
