import * as T from "three";
import { Scenery } from "ref/art";
import { createHall } from "ref/hall";
import { buildHall } from "ref/rooms/hall";
import { palette } from "ref/rooms/materials";
import { setRoomSeason } from "ref/rooms/decor";
import { bells } from "ref/rooms/bells";
import { orrery } from "ref/rooms/orrery";
import { Pack } from "./pack";

// The source builds a single batch for the entire library. Empty the batch
// at each logical seam while the section is still in its own local frame.
async function readingRoom() {
  const pack = new Pack();
  const parts = new Map<string, T.Group>();
  function cut(name: string, batch: Scenery) {
    const group = parts.get(name) ?? new T.Group();
    batch.bake(group);
    parts.set(name, group);
  }
  Object.assign(globalThis, { cutLibrary: cut });
  const hall = createHall();
  delete globalThis.cutLibrary;
  for (const [name, group] of parts) {
    if (name === "medallion") {
      group.traverse((node) => {
        if (!(node instanceof T.Mesh)) return;
        // The same gold material appears on the ceiling and the floor.
        // Only the inlay belongs to the plane of the varnish.
        node.material = node.material.clone();
        node.material.userData.mirror = "wood";
      });
    }
    const repeated = ["chandelier", "candles", "medallion"].includes(name);
    await pack.model(name, group, { merge: !repeated });
  }
  const moving = hall.root.children[0];
  await pack.model("sliding", moving, { local: true, merge: true });
  moving.removeFromParent();
  for (const [i, book] of hall.targets.entries()) {
    const [, left, right] = book.children;
    for (const [side, part] of [left, right].entries()) {
      await pack.model("leaf" + i + "_" + side, part, {
        local: true,
        merge: true,
      });
      part.removeFromParent();
    }
    if (i === 0) {
      await pack.model("binding", book, { local: true, merge: true });
    }
    book.removeFromParent();
  }
  for (const node of hall.root.children) {
    if (node.geometry?.type === "CircleGeometry") {
      node.material.userData.mirror = "wood";
    }
  }
  await pack.model("floor", hall.root);
  await pack.write("hall");
}

export async function seasonalModel(
  pack: Pack,
  name: string,
  part: T.Object3D,
) {
  const trim = (mesh: T.Mesh) => Boolean(mesh.material.userData.snowCover);
  const vines = (mesh: T.Mesh) => Boolean(mesh.material.userData.vineTint);
  const options = { local: true, merge: true };
  let hasTrim = false;
  let hasVines = false;
  part.traverse((node) => {
    if (node.isMesh) {
      hasTrim ||= trim(node);
      hasVines ||= vines(node);
    }
  });
  await pack.model(name, part, {
    ...options,
    filter: (m) => !trim(m) && !vines(m),
  });
  if (hasTrim) {
    await pack.model(name + "_snow", part, { ...options, filter: trim });
  }
  if (hasVines) {
    for (const season of ["autumn", "spring", "summer"]) {
      setRoomSeason(part, season);
      await pack.model(name + "_" + season, part, {
        ...options,
        filter: vines,
      });
    }
  }
}

async function tower(chimes: boolean) {
  const key = chimes ? "bells" : "stars";
  const pack = new Pack();
  const materials = palette();
  const shell = new T.Group();
  buildHall(shell, materials, chimes);
  const decoration = new Map<string, T.Group>();
  const panels = shell.children.filter((obj) => obj.isGroup);
  if (panels.length !== 12) {
    throw new Error("Unrecognised tower geometry: " + panels.length);
  }
  for (const [i, panel] of panels.entries()) {
    const bay = panel.children[0];
    for (const item of [...bay.children]) {
      if (item.name) {
        decoration.set(item.name, item);
        item.removeFromParent();
      }
    }
    await seasonalModel(pack, "arch" + i, bay);
    panel.removeFromParent();
  }
  for (const [name, item] of decoration) {
    await seasonalModel(pack, name, item);
  }
  const floor = shell.children.find(
    (part) => part instanceof T.Mesh && part.material.userData.mirror === "wood",
  );
  if (!floor) throw new Error("Missing polished floor in " + key);
  await pack.model("floor", floor);
  floor.removeFromParent();
  await pack.model("roof", shell);
  const moving = new T.Group();
  const frame = new T.Group();
  if (chimes) {
    const chime = bells(moving, frame, materials);
    for (const [i, target] of chime.targets.entries()) {
      const clapper = target.children[1];
      if (i === 0) {
        await pack.model("clapper", clapper, { local: true, merge: true });
      }
      clapper.removeFromParent();
      // The expanding sound wave is animated separately on each strike.
      target.children.at(-1)!.visible = false;
      await pack.model("bell" + i, target, { local: true, merge: true });
    }
  } else {
    const system = orrery(moving, frame, materials);
    const [sun, ...others] = moving.children;
    await pack.model("sun", sun, { local: true, merge: true });
    for (let i = 0; i < 3; i++) {
      await pack.model("cog" + i, others[i], { local: true, merge: true });
      const planet = system.targets[i];
      planet.children.at(-1)!.visible = false;
      await pack.model("planet" + i, planet, { local: true, merge: true });
    }
  }
  await seasonalModel(pack, "instrument", frame);
  await pack.write(key);
}

export async function towers() {
  await readingRoom();
  await tower(true);
  await tower(false);
}
