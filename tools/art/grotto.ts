import * as T from "three";
import { type Scenery } from "ref/art";
import { moonCavern } from "ref/friendship/cavern";
import { reefCrab, reefShark } from "ref/friendship/beasts";
import { gate, passageWidth } from "ref/friendship/rescue";
import { Pack } from "./pack";
import { marker } from "./towns";

declare function saveGuide(name: string, guide: object): Promise<void>;

export async function grotto() {
  const pack = new Pack();
  const fixed = new T.Group();
  const gateposts = new T.Group();
  gateposts.position.z = gate;
  const crystals: { group: T.Group; colour: number; offset: number }[] = [];
  Object.assign(window, {
    grotto: {
      posts(layout: Scenery) {
        const both = new T.Group();
        layout.bake(both);
        gateposts.attach(both);
      },
      begin(layout: Scenery) {
        layout.bake(fixed);
      },
      column(
        layout: Scenery,
        x: number,
        y: number,
        z: number,
        colour: number,
        offset: number,
      ) {
        const item = new T.Group();
        layout.bake(item);
        const group = new T.Group();
        group.position.set(x, y, z);
        group.attach(item);
        crystals.push({ group, colour, offset });
      },
    },
  });
  const cave = moonCavern();
  Reflect.deleteProperty(window, "grotto");
  const [bars, vault, left, right, glow] = cave.root.children;
  await pack.model("gate", bars, { local: true, merge: true });
  await pack.model("posts", gateposts, { local: true, merge: true });
  await pack.model("vault", vault);
  await pack.model("rock", fixed, { cell: 18 });
  const mouths = [];
  for (const mouth of [left, right]) {
    const node = new T.Group();
    node.position.set(mouth.position.x, -4.15, -74.12);
    node.attach(mouth);
    mouths.push(marker("den", node));
    if (mouth === left) await pack.model("den", node, { local: true });
  }
  const parts = [];
  for (const [index, { group, colour, offset }] of crystals.entries()) {
    const name = "crystal" + index;
    await pack.model(name, group, { local: true, merge: true });
    parts.push({ ...marker(name, group), colour, offset });
  }
  const specks = [];
  const dots = (glow as T.Points).geometry.attributes.position;
  for (let i = 0; i < dots.count; i++) {
    if (dots.getZ(i) < -74) {
      specks.push([dots.getX(i), dots.getY(i), dots.getZ(i)]);
    }
  }
  const profile = [];
  for (let i = 0; i <= 136; i++) {
    const z = -39 - i * 0.25;
    profile.push({ z, width: passageWidth(z) });
  }
  for (let i = 0; i < 3; i++) {
    const crab = reefCrab(i);
    await pack.model("crab" + i, crab.root, { rig: true });
  }
  await pack.model("shark", reefShark().root, { rig: true });
  await pack.write("grotto");
  await saveGuide("grotto", { gate, parts, mouths, profile, specks });
}
