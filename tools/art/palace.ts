import * as T from "three";
import { pearlPalace } from "ref/friendship/palace";
import { royalDoors } from "ref/friendship/royalDoors";
import { palacePassage } from "ref/friendship/palacePassage";
import { wingMosaics } from "ref/friendship/wingPlan";
import { books, gems, whale } from "ref/friendship/wingMagic";
import { starBeacon } from "ref/friendship/watchArt";
import { Pack } from "./pack";
import { marker } from "./towns";

declare function saveData(name: string, content: string): Promise<void>;
declare function saveGuide(name: string, guide: object): Promise<void>;

type Part = ReturnType<typeof marker> & {
  kind: string;
  parent?: string;
  section?: string;
  width?: number;
  radius?: number;
  trigger?: string;
};

function shift(
  parent: T.Group,
  index: number,
  kind: string,
  x: number,
  y: number,
  z: number,
) {
  const part = new T.Group();
  part.position.set(x, y, z);
  part.userData.part = { kind };
  const items = parent.children.slice(index);
  parent.add(part);
  for (const item of items) part.attach(item);
}

// Match the glass inserts on both faces by their footprint. A rotated
// wall can then travel through the scene with its sconces and windows.
function setGlass(root: T.Group) {
  root.updateMatrixWorld(true);
  const walls: T.Object3D[] = [];
  const panes: T.Object3D[] = [];
  root.traverse((node) => {
    if (node.userData.part?.kind === "wall") walls.push(node);
    if (node.userData.inlay) panes.push(node);
  });
  for (const pane of panes) {
    const center = pane.getWorldPosition(new T.Vector3());
    let best: T.Object3D | undefined;
    let score = 0.8;
    for (const wall of walls) {
      const p = wall.worldToLocal(center.clone());
      const gap =
        Math.abs(p.z) +
        Math.max(0, Math.abs(p.x) - wall.userData.part.width / 2);
      if (gap < score) {
        best = wall;
        score = gap;
      }
    }
    if (best) best.attach(pane);
    else pane.userData.part = { kind: "window" };
  }
}

async function shell(pack: Pack) {
  const root = pearlPalace();
  setGlass(root);
  const parts: Part[] = [];
  const names: Map<T.Object3D, string> = new Map();
  const ids: Record<string, number> = {};
  root.traverse((node) => {
    const ref = node.userData.part;
    if (!ref) return;
    const kind: string = ref.kind;
    ids[kind] = (ids[kind] ?? 0) + 1;
    names.set(node, kind + ids[kind]);
  });
  for (const [node, name] of names) {
    const part: Part = { ...marker(name, node), ...node.userData.part };
    let parent = node.parent;
    while (parent && !names.has(parent) && parent.parent !== root)
      parent = parent.parent;
    if (parent && names.has(parent)) part.parent = names.get(parent);
    if (parent?.name === "Западное крыло") part.section = "west";
    if (parent?.name === "Восточное крыло") part.section = "east";
    if (part.kind === "rose") {
      const x = part.position[0],
        z = part.position[2];
      const id = wingMosaics.find(
        (p) => Math.abs(p.x - x) + Math.abs(p.z - z) < 0.02,
      )?.id;
      if (!id) throw new Error("Missing magic at " + x + "," + z);
      part.trigger = id;
    }
    parts.push(part);
  }
  for (const [node, name] of [...names].reverse()) {
    await pack.model(name, node, { local: true, merge: true });
    node.removeFromParent();
  }
  for (const wing of [...root.children]) {
    if (!wing.name.endsWith("крыло")) continue;
    const name = wing.name.startsWith("Запад") ? "west" : "east";
    await pack.model(name, wing, { merge: true });
    root.remove(wing);
  }
  await pack.model("centre", root, { merge: true });
  if (ids.wall !== 41)
    throw new Error("Unexpected independent walls " + ids.wall);
  return parts;
}

function lock(model: T.Group, stars: T.Material[]) {
  // The seals change colour separately for each visitor.
  for (const child of [...model.children]) {
    if (stars.includes((child as T.Mesh).material as T.Material))
      child.removeFromParent();
  }
}

async function doors(pack: Pack) {
  const root = new T.Group();
  const passage = palacePassage();
  royalDoors(root, passage);
  const count = passage.hatches.length;
  const shutters = root.children.slice(0, count);
  const plate = root.children[count];
  const frames = root.children[count + 1];
  const leaves = root.children.slice(count + 2);
  if (leaves.length !== 8 || frames.children.length !== 4)
    throw new Error("Incomplete royal gates");
  await pack.model("locks", plate, { local: true, merge: true });
  for (const [i, panel] of shutters.entries()) {
    if (passage.hatches[i].royal) {
      panel.remove(panel.children.at(-1)!);
      if (i === 0)
        await pack.model("grille", panel, { local: true, merge: true });
    } else if (i === 1)
      await pack.model("panel", panel, { local: true, merge: true });
  }
  for (const [i, portal] of passage.portals.entries()) {
    if (i === 3) continue;
    await pack.model("door" + i, frames.children[i], {
      local: true,
      merge: true,
    });
    for (const [hand, side] of ["left", "right"].entries()) {
      // Preserve the mirror in the mesh, including triangle order.
      const leaf = leaves[i * 2 + hand];
      leaf.position.setScalar(0);
      await pack.model(side + i, leaf, { merge: true });
    }
  }
  return {
    portals: passage.portals.map(({ x, z, radius }) => ({ x, z, radius })),
    hatches: passage.hatches.map(({ royal, wall }) => ({ royal, ...wall })),
  };
}

async function effects(pack: Pack) {
  const pattern: { outline: number[][]; links: number[] } = {
    outline: [],
    links: [],
  };
  const read = (outline: number[][], links: number[]) =>
    Object.assign(pattern, { outline, links });
  Object.assign(window, { pearlKit: { whale: read } });
  whale(new T.Group());
  await saveData("constellation.json", JSON.stringify(pattern, null, 2) + "\n");
  for (const [name, art] of Object.entries({ jewel: gems, leaf: books })) {
    const group = new T.Group();
    art(group);
    const mesh = group.children[0] as T.InstancedMesh;
    const item = new T.Mesh(mesh.geometry, mesh.material);
    await pack.model(name, item, { merge: true });
  }
  for (const side of [-1, 1]) {
    const group = new T.Group();
    starBeacon(group, side);
    await pack.model(side < 0 ? "whale" : "waltz", group.children[0], {
      local: true,
      merge: true,
    });
  }
}

export async function palace() {
  const pack = new Pack();
  Object.assign(window, { pearlKit: { shift, lock } });
  const parts = await shell(pack);
  const gates = await doors(pack);
  await effects(pack);
  Reflect.deleteProperty(window, "pearlKit");
  await pack.write("palace");
  await saveGuide("palace", { parts, ...gates });
}
