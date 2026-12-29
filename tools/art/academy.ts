import * as T from "three";
import { classroom } from "ref/academic/classes";
import { gallery } from "ref/academic/gallery";
import { playhouse } from "ref/academic/fireflies";
import { Pack } from "./pack";
import { clip } from "./motion";

declare function saveGuide(name: string, guide: object): Promise<void>;

export function finish<T>(generator: Generator<unknown, T>) {
  let result = generator.next();
  while (!result.done) {
    result = generator.next();
  }
  return result.value;
}

export function marker(key: string, group: T.Object3D) {
  const values = (parts: number[]) =>
    parts.map((value) => Math.round(value * 1e5) / 1e5);
  return {
    key,
    at: values(group.position.toArray()),
    spin: values(group.rotation.toArray().slice(0, 3)),
    size: values(group.scale.toArray()),
  };
}

async function stairway() {
  const pack = new Pack();
  const model = gallery();
  model.update(0, 0);
  const hall = model.root.children[0];
  const guides: object[] = [];
  const fixtures = new Map<string, T.Object3D>();
  for (const section of [...hall.children]) {
    const key = section.name;
    if (!key) {
      continue;
    }
    const items = [];
    for (const block of [...section.children]) {
      if (block.name) {
        const name = block.name;
        if (!fixtures.has(name)) {
          fixtures.set(name, block);
        }
        items.push(marker(name, block));
        block.removeFromParent();
      }
    }
    guides.push({ ...marker(key, section), items });
    await pack.model(key, section, { merge: true, local: true });
    section.removeFromParent();
  }
  for (const [name, part] of fixtures) {
    await pack.model(name, part, { merge: true, local: true });
  }
  await pack.model("exits", hall, { local: true, merge: true });
  await pack.write("gallery");
  await saveGuide("gallery", guides);
}

async function study(index: number) {
  const pack = new Pack();
  const room = finish(classroom(index));
  room.update(0, 0);
  const fixed = room.root.children[0];
  const guide = [];
  const sections = new Map<string, T.Object3D>();
  for (const child of [...fixed.children]) {
    if (!child.name) {
      continue;
    }
    const parts = [];
    for (const detail of [...child.children]) {
      if (!detail.name) {
        continue;
      }
      sections.set(detail.name, detail);
      parts.push(marker(detail.name, detail));
      detail.removeFromParent();
    }
    sections.set(child.name, child);
    guide.push({ ...marker(child.name, child), parts });
    child.removeFromParent();
  }
  for (const [name, section] of sections) {
    await pack.model(name, section, { local: true, merge: true });
  }
  await pack.model("structure", fixed, { local: true, merge: true });
  const exhibit = room.root.children[1];
  guide.push(marker("exhibit", exhibit));
  await clip(pack, "exhibit", exhibit, (t) => room.update(t, 0));
  await pack.write("class" + index);
  await saveGuide("class" + index, guide);
}

async function playroom() {
  const pack = new Pack();
  const room = finish(playhouse());
  const [glass, rainbow, ...plants] = room.root.children;
  await pack.model("house", glass, { local: true, merge: true });
  await pack.model("rainbow", rainbow, { local: true, merge: true });
  for (let i = 0; i < 5; i++) {
    const [bug, stem, flower] = plants.slice(i * 3, i * 3 + 3);
    const [, left, right] = bug.children;
    if (i === 0) {
      await pack.model("left", left, { local: true, merge: true });
      await pack.model("right", right, { local: true, merge: true });
      await pack.model("stem", stem, { local: true, merge: true });
    }
    left.removeFromParent();
    right.removeFromParent();
    await pack.model("bug" + i, bug, { local: true, merge: true });
    await pack.model("flower" + i, flower, { local: true, merge: true });
  }
  await pack.write("glasshouse");
}

export async function academy() {
  Object.assign(globalThis, { keepAcademy: true });
  await stairway();
  for (let i = 0; i < 4; i++) {
    await study(i);
  }
  await playroom();
  delete globalThis.keepAcademy;
}
