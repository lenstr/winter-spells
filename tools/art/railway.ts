import * as T from "three";
import { Scenery } from "ref/art";
import { railway, viaductPiers } from "ref/land";
import { arcade, carriage, watchtower, tunnel } from "ref/estate/viaduct";
import {
  platform,
  pavilion,
  slidingDoor,
  staircase,
  landing,
  deck,
  canopy,
  clock,
  bench,
  beacons,
} from "ref/rail/platform";
import { coach, cabin, drapery, vestibule, partition } from "ref/rail/coach";
import { fittings, sofa, tea } from "ref/rail/coachDecor";
import { bake } from "ref/rooms/workshop";
import { seasons } from "ref/calendar";
import { Pack } from "./pack";
import { localFrame } from "./estate";

declare function saveGuide(name: string, placement: object): Promise<void>;

async function bridge(pack: Pack) {
  const sections = new Map<string, T.Group>();
  function railPart(key: string, set: Scenery) {
    const part = new T.Group();
    set.bake(part);
    part.applyMatrix4(set.frame.clone().invert());
    sections.set(key, part);
  }
  Object.assign(window, { railPart });
  arcade(new T.Group());
  const spanModels = new Map([
    ["pier", "pier"],
    ["span_-12", "arch"],
    ["span_0", "arch_west"],
    ["span_12", "arch_station"],
    ["span_24", "arch_east"],
  ]);
  for (const [key, name] of spanModels) {
    const group = sections.get(key);
    if (!group) {
      throw new Error("Missing rail section " + key);
    }
    await pack.model(name, group, { merge: true });
  }
  for (const height of [22.64, 24.56]) {
    const tower = new Scenery();
    const group = new T.Group();
    watchtower(tower, 0, height);
    tower.bake(group);
    group.position.z = railway.towerOffset;
    await pack.model(height === 22.64 ? "watch" : "high_watch", group, {
      merge: true,
    });
  }
  const arch = new Scenery();
  tunnel(arch, 1);
  railPart("tunnel", arch);
  await pack.model("tunnel", sections.get("tunnel")!, { merge: true });
  const car = carriage(false);
  for (const door of [...car.children]) {
    if (door.name.endsWith("-door")) {
      await pack.model("train_" + door.name, door, {
        local: true,
        merge: true,
      });
      car.remove(door);
    }
  }
  await pack.model("locomotive", carriage(true), { merge: true });
  await pack.model("carriage", car, { merge: true });
}

async function station(pack: Pack) {
  async function part(key: string, root: T.Group, x = 0, z = 0) {
    bake(root);
    await pack.model(key, localFrame(root, x, 0, z), { merge: true });
  }
  const hall = new T.Group();
  pavilion(hall);
  await part("entrance", hall, 25.5, 91.5);
  for (const side of [-1, 1]) {
    const door = new T.Group();
    const position = slidingDoor(door, side);
    position(0);
    await pack.model(side < 0 ? "left" : "right", door.children[0], {
      local: true,
      merge: true,
    });
  }
  const post = platform().root;
  await part("direction", post, post.position.x, post.position.z);
  const stairs = new T.Group();
  staircase(stairs);
  await part("staircase", stairs, 14, 94);
  const turn = new T.Group();
  landing(turn);
  await part("landing", turn, 3.37, 94);
  const pavement = new T.Group();
  deck(pavement);
  await part("platform", pavement, 13.75, 99);
  const roof = new T.Group();
  canopy(roof);
  const supports = roof.children.filter(
    (piece) => piece.name === "canopy_post",
  );
  if (supports.length !== 5) {
    throw new Error("Check canopy supports");
  }
  roof.remove(...supports);
  const support = supports[0] as T.Group;
  await part("support", support, support.position.x, support.position.z);
  await part("canopy", roof, 16.1, 97.58);
  const seat = new T.Group();
  bench(seat, 0);
  await part("bench", seat, 0, 96.7);
  const dial = new T.Group();
  clock(dial);
  await part("clock", dial, 9.725, 96.36);
  const signals = new T.Group();
  beacons(signals);
  const marks = signals.children[0].children;
  await pack.model("board", marks[0], { local: true, merge: true });
  return marks.map((mark) => [...mark.position.toArray(), mark.rotation.y]);
}

async function express(pack: Pack) {
  const fabrics = fittings();
  const folds = drapery();
  async function part(id: string, root: T.Group, x = 0, z = 0) {
    bake(root);
    await pack.model(id, localFrame(root, x, 0, z), { merge: true });
  }
  const lobby = new T.Group();
  vestibule(lobby, fabrics, folds);
  await part("vestibule", lobby);
  const wall = new T.Group();
  partition(wall, fabrics, 0);
  await part("divider", wall);
  const service = new T.Group();
  tea(service, fabrics);
  await part("tea", service, 0, 3.53);
  for (let i = 0; i < 3; i++) {
    const room = new T.Group();
    cabin(room, fabrics, folds, i);
    await part("compartment" + i, room, (i - 1) * 6);
    for (const side of [-1, 1]) {
      const couch = new T.Group();
      sofa(couch, fabrics, fabrics.velvet[i], side);
      await part(
        "sofa" + i + (side < 0 ? "_left" : "_right"),
        couch,
        side * 2.02,
        1.54,
      );
    }
  }
  const build = coach();
  let current = build.next();
  while (!current.done) {
    current = build.next();
  }
  const { root, update } = current.value;
  const [interior, trees, ...windows] = root.children;
  await pack.model("coach", interior, { merge: true });
  const span = trees.children[0].children[2].position.x;
  for (const season of seasons) {
    update(0, 0, season, 0);
    await pack.model("trees_" + season, trees, { local: true });
  }
  const outside = new T.Group();
  outside.add(...windows);
  await pack.model("mountains", outside, { merge: true });
  return span;
}

export async function railArt() {
  const pack = new Pack();
  await bridge(pack);
  const marks = await station(pack);
  await pack.write("railway");
  const interior = new Pack();
  const span = await express(interior);
  await interior.write("express");
  await saveGuide("railway", { marks, span, railway, viaductPiers });
  Reflect.deleteProperty(window, "railPart");
}
