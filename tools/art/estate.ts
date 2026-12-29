import * as T from "three";
import { Scenery, shadow, randomSequence } from "ref/art";
import { stoneCircle, crystalGrove, pathLights } from "ref/estate";
import { woodland } from "ref/estate/landscape";
import {
  trees,
  stones,
  lamps,
  crystals,
  elevation,
  trailSigns,
} from "ref/estate/layout";
import { forestWaymarks } from "ref/estate/wayfinding";
import { paving } from "ref/skyway/paving";
import { litterTexture, meadow } from "ref/estate/meadow";
import { verge } from "ref/estate/greenery";
import { nearbyTrees, setSpruceSeason } from "ref/estate/spruce";
import { plantGrove } from "ref/courtyardTrees";
import { Pack } from "./pack";
import { Gardens } from "./gardens";

declare function saveGuide(name: string, guide: object): Promise<void>;
const summer = ["autumn", "spring", "summer"] as const;

export function localFrame(
  part: T.Object3D,
  x: number,
  y: number,
  z: number,
  yaw = 0,
) {
  const local = new T.Group();
  local.add(part);
  local.applyMatrix4(
    new T.Matrix4().makeRotationY(yaw).setPosition(x, y, z).invert(),
  );
  return local;
}
function details(root: T.Object3D) {
  root.traverse((child) => child.layers.enable(0));
  return root;
}

export async function seasonal(
  pack: Pack,
  name: string,
  part: T.Object3D,
  merge = false,
) {
  const winter = (mesh: T.Mesh) => !!mesh.material.userData.snowCover;
  await pack.model(name, part, { filter: (mesh) => !winter(mesh), merge });
  await pack.model(name + "_snow", part, { filter: winter, merge });
}

async function roadside() {
  const pack = new Pack();
  const markers: object[] = [];
  const pieces = new Map<string, T.Object3D>();
  function roadPanel(
    key: string,
    set: Scenery,
    x: number,
    y: number,
    z: number,
    angle = 0,
  ) {
    const part = new T.Group();
    set.bake(part);
    let name = key;
    if (key.startsWith("pillar")) {
      name = "stone" + (Number(key.slice(6)) % 3);
    }
    if (!pieces.has(name)) {
      pieces.set(name, localFrame(part, x, y, z, angle));
    }
    markers.push({ name, x, y, z, angle });
  }
  Object.assign(globalThis, { roadPanel });
  const set = new Scenery();
  pathLights(set);
  stoneCircle(set);
  roadPanel("compass", set, 0, 0, 34);
  crystalGrove(set);
  forestWaymarks(set);
  const trail = new T.Group();
  set.bake(trail);
  delete globalThis.roadPanel;
  for (const [name, node] of pieces) {
    await seasonal(pack, name, node, true);
  }
  await seasonal(pack, "trail", trail, true);
  await pack.write("roadside");
  if (
    markers.length !==
    lamps.length + stones.length + crystals.length + trailSigns.length + 2
  ) {
    throw new Error("Missing objects along the estate paths");
  }
  await saveGuide("roadside", { markers, crystals });
}

async function plantingKit() {
  const pack = new Pack();
  for (let id = 0; id < 3; id++) {
    const group = new T.Group();
    group.userData.seed = 73948 + id * 1978;
    group.userData.tone = id;
    const setSeason = plantGrove(group, [[0, 0, 8, 0]], false);
    const shade = shadow(7.92, 6.18, 0.68);
    shade.position.y = 0.075;
    group.add(shade);
    for (const season of summer) {
      setSeason(season);
      await pack.model("tree" + id + "_" + season, details(group), {
        merge: true,
      });
    }
  }
  const conifer = new T.Group();
  nearbyTrees(conifer, [[0, 0, 8]]);
  const contact = shadow(6.6, 5.1, 0.73);
  contact.position.y = 0.075;
  conifer.add(contact);
  await pack.model("fir_winter", details(conifer), { merge: true });
  setSpruceSeason(conifer, "autumn");
  await pack.model("fir", conifer, { merge: true });
  await pack.write("wood");
}

async function treeline() {
  const pack = new Pack();
  let guide: object[] = [];
  const rand = randomSequence(2991);
  function planting(broadleaf: Set<number[]>) {
    guide = trees.map((entry) => {
      const [x, z, height] = entry;
      return {
        x,
        z,
        height,
        y: elevation(x, z),
        yaw: Math.PI * 2 * rand(),
        species: broadleaf.has(entry) ? Math.floor(rand() * 3) : -1,
      };
    });
  }
  Object.assign(globalThis, { planting });
  const woods = new T.Group();
  const foliage = woodland(woods);
  delete globalThis.planting;
  await saveGuide("wood", guide);
  const background = new T.Group();
  for (const child of [...woods.children]) {
    if (child.isInstancedMesh || child.type === "Mesh") {
      continue;
    }
    if (
      child.children.length > 0 &&
      child.children.every((item) => item.isMesh) &&
      child.children.length < 6
    ) {
      background.add(child);
    }
  }
  if (background.children.length) {
    await pack.model("horizon", details(background));
  }
  for (const season of ["winter", ...summer] as const) {
    foliage(season);
    setSpruceSeason(woods, season);
    await pack.model("treeline_" + season, details(woods), { cell: 64 });
  }
  await pack.write("hills");
}

async function roadsideFlowers() {
  const pack = new Pack();
  const beds = new Gardens();
  Object.assign(globalThis, { gardenBed: beds.capture });
  const flowers = new T.Group();
  const change = meadow(flowers);
  for (const season of summer) {
    change(season);
    await beds.season(season);
  }
  const winter = new T.Group();
  verge(winter);
  delete globalThis.gardenBed;
  await beds.write();
  // The writer deduplicates geometry across one open archive at a time.
  for (const season of summer) {
    change(season);
    await pack.model("flowers_" + season, details(flowers), { cell: 42 });
  }
  // The Godot path builds its own surface. Keep only the two maps from
  // the original brush, on a minimal sample, alongside the grass atlas.
  const tile = new T.PlaneGeometry(1, 1);
  for (const season of summer) {
    const litter = new T.MeshLambertMaterial({
      map: litterTexture(season),
      transparent: true,
      depthWrite: false,
    });
    await pack.model("litter_" + season, new T.Mesh(tile, litter));
  }
  for (const season of ["winter", "autumn"] as const) {
    const paint = new T.MeshLambertMaterial({
      map: paving(season === "winter"),
      transparent: true,
      depthWrite: false,
    });
    await pack.model("path_" + season, new T.Mesh(tile, paint));
  }
  await pack.write("verge");
}

export async function estate() {
  Object.assign(globalThis, { editablePaving: true });
  await roadside();
  await plantingKit();
  await treeline();
  await roadsideFlowers();
  delete globalThis.editablePaving;
}
