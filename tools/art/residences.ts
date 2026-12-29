import * as T from "three";
import { wing } from "ref/lounges/wing";
import { grove } from "ref/lounges/grove";
import { starLounge } from "ref/lounges/star";
import { tide } from "ref/lounges/tide";
import { room } from "ref/bedchambers";
import { secretDoors } from "ref/quarters";
import { Scenery } from "ref/art";
import { Pack } from "./pack";
import { clip } from "./motion";
import { marker } from "./academy";

declare function saveGuide(name: string, guide: object): Promise<void>;
const lounge = { wing, grove, tide, star: starLounge };
type House = (typeof secretDoors)[number]["house"];

async function bedroom(pack: Pack, house: House) {
  const parts = new Map<string, T.Group>();
  function roomSection(name: string, set: Scenery) {
    const model = parts.get(name) ?? new T.Group();
    set.bake(model);
    parts.set(name, model);
  }
  Object.assign(globalThis, { roomSection });
  const dorm = room(house);
  delete globalThis.roomSection;
  const cabinet = dorm.root.children.find(
    (child) => child.position.x === -4.36,
  )!;
  const fixed = parts.get("cabinet")!;
  cabinet.add(fixed);
  fixed.applyMatrix4(cabinet.matrix.clone().invert());
  await pack.model("cabinet", cabinet, { local: true, merge: true });
  cabinet.removeFromParent();
  const bed = parts.get("bed0")!;
  for (const node of [...dorm.root.children]) {
    if (node.position.z === -5.95) {
      if (node.position.x === 0) {
        bed.add(node);
      } else {
        node.removeFromParent();
      }
    }
  }
  bed.position.z = 5.95;
  await pack.model("bed", bed, { merge: true });
  dorm.root.add(parts.get("shell")!);
  await pack.model("dormitory", dorm.root, { merge: true });
}

async function furnish(house: House) {
  const pack = new Pack();
  const items: T.Object3D[] = [];
  function furnishings(room: T.Group) {
    for (const node of [...room.children]) {
      if (node.name === "seat" || node.name === "stair") {
        items.push(node);
        node.removeFromParent();
      }
    }
  }
  Object.assign(globalThis, { furnishings });
  const model = lounge[house.id](house);
  delete globalThis.furnishings;
  const placement = items.map((node) => marker(node.name, node));
  const seen = new Set<string>();
  for (const node of items) {
    if (seen.has(node.name)) {
      continue;
    }
    seen.add(node.name);
    if (node.name === "stair") {
      await pack.model("stair", node, { merge: true });
    } else {
      await pack.model(node.name, node, { local: true, merge: true });
    }
  }
  const fire = new T.Group();
  for (const node of [...model.root.children]) {
    if (node.name === "hearth" || node.name === "embers") {
      fire.add(node);
      if (node.name === "embers") {
        placement.push(marker("embers", node));
        const flames = node.children[0] as T.InstancedMesh;
        await pack.model(
          "flame",
          new T.Mesh(flames.geometry, flames.material),
          { merge: true },
        );
        flames.removeFromParent();
      }
    }
    if (node.name === "swarm") {
      await pack.model("butterfly", new T.Mesh(node.geometry, node.material), {
        merge: true,
      });
      node.removeFromParent();
    }
    if (node.name === "voyage" || node.name === "comet") {
      const effect = new T.Group();
      effect.add(node);
      for (const mesh of [...node.children]) {
        if (mesh.isInstancedMesh) {
          mesh.removeFromParent();
        }
      }
      function spell(t: number) {
        model.update(t, Math.max(0.0001, 1 - t / 6));
      }
      await clip(pack, node.name, effect, spell, 6, 24, { sequence: true });
    }
    if (node.name === "shoal" || node.name === "bubbles") {
      const fish = node as T.InstancedMesh;
      await pack.model(node.name, new T.Mesh(fish.geometry, fish.material), {
        merge: true,
      });
      node.removeFromParent();
    }
  }
  const door = secretDoors.find((item) => item.house.id === house.id)!;
  const warmth = door.layout;
  fire.position.set(warmth.stairs * 4.8, 0, warmth.hearth);
  await pack.model("fireplace", fire, { merge: true });
  const shell = model.root.children[0];
  await pack.model("room", shell, { merge: true });
  shell.removeFromParent();
  if (house.id === "wing" || house.id === "tide") {
    await clip(pack, "decor", model.root, (t) => model.update(t, 0), 6, 24, {
      active: (t) => model.update(t, Math.max(0, 1 - t / 6)),
    });
  } else {
    await clip(pack, "decor", model.root, (t) => model.update(t, 0), 16, 16);
  }
  await bedroom(pack, house);
  await pack.write("lounge_" + house.id);
  await saveGuide("lounge_" + house.id, placement);
}

export async function residences() {
  for (const door of secretDoors) {
    await furnish(door.house);
  }
}
