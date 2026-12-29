import * as T from "three";
import { storefront } from "ref/rail/cottages";
import { paintVillage, prepareStreet } from "ref/rail/villageCraft";
import { promenade } from "ref/harbour/quay";
import { bazaar, coralGarden } from "ref/harbour/quayFestival";
import {
  reefs,
  stalls,
  harbourLights,
  beaconFoot,
  pearlDais,
  benches,
} from "ref/harbour/quayPlan";
import { bake } from "ref/rooms/workshop";
import { TownKit, finish } from "./towns";

declare function saveGuide(name: string, placement: object): Promise<void>;

function take(group: T.Group, from = 0, x = 0, z = 0) {
  const piece = new T.Group();
  piece.position.set(x, 0, z);
  for (const item of group.children.slice(from)) {
    item.position.sub(piece.position);
    piece.add(item);
  }
  return piece;
}

async function shop(kit: TownKit, side: number) {
  const pieces = new Map<string, T.Group>();
  const moving = new T.Group();
  const fixed = new T.Group();
  const prefix = side < 0 ? "tea_" : "wonder_";
  Object.assign(window, {
    splitShop(room: T.Group, key: string) {
      const piece = take(room, 0, 0, key === "counter" ? -4.95 : 0);
      pieces.set(key, piece);
    },
  });
  const update = storefront(moving, fixed, kit.palette, side);
  Reflect.deleteProperty(window, "splitShop");
  update(0);
  const shell = fixed.children[0] as T.Group;
  const [magic, left, right] = moving.children[0].children;
  await kit.capture(prefix + "charm", magic, false, false);
  const leaf = new T.Group();
  left.position.set(0, 0, 0);
  leaf.add(left);
  await kit.capture(prefix + "door", leaf, false, false);
  right.removeFromParent();
  for (const [key, piece] of pieces) {
    bake(piece);
    await kit.capture(prefix + key, piece, true, false);
  }
  const furniture = new T.Group();
  for (const child of [...shell.children]) {
    if (child.name) {
      furniture.add(child);
    }
  }
  for (const thing of [...furniture.children]) {
    for (const seat of [...thing.children]) {
      if (!seat.name.startsWith("stool_")) continue;
      bake(seat as T.Group);
      await kit.capture(seat.name, seat, false, false);
      thing.remove(seat);
    }
    bake(thing as T.Group);
    await kit.capture(thing.name, thing, thing.name === "cake");
  }
  const desk = take(shell, 0, 0, -4.95);
  bake(desk);
  await kit.capture(prefix + "goods", desk, true, false);
}

export async function boutiques() {
  const p = paintVillage(false, new T.MeshStandardMaterial());
  const kit = new TownKit(p);
  await shop(kit, -1);
  await shop(kit, 1);
  await kit.pack.write("boutiques");
  await saveGuide("boutiques", { points: kit.points });
}

export async function waterfront() {
  const street = prepareStreet("quay");
  const p = paintVillage(true, new T.MeshStandardMaterial());
  const kit = new TownKit(p);
  const fixed = new T.Group();
  const pieces = new Map<string, T.Group>();
  finish(street.finish());
  const origins: Record<string, number[]> = {
    pier: [13, -25],
    bridge: [-10, -25],
    stone: [-10, -34],
  };
  function quaySplit(name: string, group: T.Group) {
    const origin = origins[name] ?? [0, 0];
    pieces.set(name, take(group, 0, origin[0], origin[1]));
  }
  Object.assign(window, { quaySplit });
  finish(promenade(fixed, p, street.material()));
  Reflect.deleteProperty(window, "quaySplit");
  quaySplit("stone", fixed);
  for (const [key, root] of pieces) {
    if (key === "benches" || key === "lights") {
      for (const object of root.children) {
        bake(object as T.Group);
        await kit.capture(key, object, false);
      }
    } else {
      bake(root);
      await kit.capture(key, root, false);
    }
  }
  const bazaarMotion = new T.Group();
  bazaar(bazaarMotion, fixed, p);
  for (const [i, piece] of fixed.children.entries()) {
    bake(piece as T.Group);
    const id = i < 4 ? "stall" + i : i === 4 ? "shell_gate" : "pearl";
    await kit.capture(id, piece, i < 4);
  }
  await kit.capture("gem", bazaarMotion.children[0], false);
  fixed.clear();
  const reefMotion = new T.Group();
  const glow: T.Group[] = [];
  Object.assign(window, {
    reefMotes(group: T.Group) {
      for (const reef of reefs) {
        const patch = new T.Group();
        for (const mote of group.children.slice(0, 14)) {
          mote.position.x -= reef.x;
          mote.position.z -= reef.z;
          patch.add(mote);
        }
        glow.push(patch);
      }
    },
  });
  coralGarden(reefMotion, fixed, p);
  Reflect.deleteProperty(window, "reefMotes");
  for (const [i, piece] of fixed.children.entries()) {
    bake(piece as T.Group);
    await kit.capture(i < 5 ? "reef" + i : "coral_gate", piece, false);
    if (i < 5) await kit.capture("motes" + i, glow[i], false, false);
  }
  await kit.capture("satellites", reefMotion.children[0], false);
  await kit.pack.write("waterfront");
  await saveGuide("waterfront", {
    points: kit.points,
    reefs,
    stalls,
    harbourLights,
    benches,
    beaconFoot,
    pearlDais,
  });
}
