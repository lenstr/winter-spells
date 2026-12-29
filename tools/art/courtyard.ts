import * as T from "three";
import { Pack } from "./pack";
import {
  createGrounds,
  courtLanterns,
  courtyardTrees,
  setCourtyardSeason,
} from "ref/grounds";
import { createWalks } from "ref/castle/walks";
import { Mason } from "ref/castle/stonework";
import { Details } from "ref/castle/details";
import { makePaints } from "ref/castle/paints";
import { buildClock } from "ref/castle/dial";
import { buildStairs } from "ref/castle/stairs";
import { buildSpires } from "ref/castle/spires";
import { ramparts, terrace } from "ref/castle/ramparts";
import { rotundas, skyline } from "ref/castle/skyline";
import { college } from "ref/castle/college";
import { secretDoors } from "ref/quarters";
import { subjects, northDoor } from "ref/academic/plan";
import { plantGrove } from "ref/courtyardTrees";
import { plantFlowers } from "ref/courtyardFlowers";
import { plantLawn } from "ref/courtyardPath";
import { seasonalDecor } from "ref/courtyardDecor";
import { nearbyTrees, setSpruceSeason } from "ref/estate/spruce";
import { Scenery, block, snow, ivory, masonry, lantern, shadow } from "ref/art";

type Source = T.Object3D | Scenery | Mason;
const panels = new Map<string, T.Group>();

// Called at logical boundaries in the procedural reference before its
// scenery is flattened. Coordinates in the resulting models are local.
function collect(key: string, ...sources: Source[]) {
  if (!panels.has(key)) {
    panels.set(key, new T.Group());
  }
  const group = panels.get(key)!;
  for (const source of sources) {
    if (source instanceof Scenery) {
      source.bake(group);
    } else if (source instanceof Mason) {
      group.add(source.finish(key, true));
    } else {
      group.add(source);
    }
  }
}

function normalized(source: T.Object3D, x = 0, y = 0, z = 0, yaw = 0) {
  const local = new T.Group();
  local.add(source);
  const inverse = new T.Matrix4()
    .makeRotationY(yaw)
    .setPosition(x, y, z)
    .invert();
  local.applyMatrix4(inverse);
  const pivot = new T.Group();
  pivot.add(local);
  return pivot;
}

async function island(
  pack: Pack,
  id: string,
  group: T.Object3D,
  merge = false,
) {
  const winter = (mesh: T.Mesh) => !!mesh.material.userData.snowCover;
  await pack.model(id, group, { filter: (mesh) => !winter(mesh), merge });
  await pack.model(id + "_snow", group, { filter: winter, merge });
}

async function furniture() {
  const pack = new Pack();
  const bench = normalized(
    panels.get("bench_-1_-6.38")!,
    -12.33,
    0,
    -6.38,
    Math.PI / 2,
  );
  const base = shadow(6.7, 2.1, 0.64);
  base.position.set(0, 0.014, 0);
  bench.add(base);
  await island(pack, "bench", bench, true);
  const lamp = normalized(panels.get("lantern")!, -5.9, 0, 8.5);
  lamp.add(normalized(panels.get("holly")!, -5.9, 0, 8.5));
  const footprint = shadow(2.83, 2.43, 0.7);
  footprint.position.y = 0.014;
  lamp.add(footprint);
  await island(pack, "lantern", lamp, true);
  await pack.model("handrail", panels.get("handrail")!);
  const forWall = new Scenery();
  forWall.put(block, masonry(1.6, 1.95), 0, 1.04, 0, 3, 2.18, 0.85);
  forWall.put(block, snow, 0, 2.19, 0, 3.06, 0.23, 0.96);
  const segment = new T.Group();
  forWall.bake(segment);
  await island(pack, "parapet", segment, true);
  lantern(forWall, 0, 0, 0, 1.46);
  const luminous = new T.Group();
  forWall.bake(luminous);
  await pack.model("sconce", luminous, { merge: true });
  await pack.model("gate", normalized(panels.get("gate")!, 0, 0, 18.86), {
    filter: (m) => !m.material.userData.snowCover,
  });
  await pack.model("gate_snow", normalized(panels.get("gate")!, 0, 0, 18.86), {
    filter: (m) => !!m.material.userData.snowCover,
  });
  await pack.write("furniture");
}

async function trees() {
  const pack = new Pack();
  for (const [i, [x, z, h]] of courtyardTrees.entries()) {
    const group = new T.Group();
    group.userData.seed = 73948 + [0, 0, 641, 1742, 3329][i];
    group.userData.tone = [0, 0, 1, 1, 2][i];
    const change = plantGrove(group, [[0, 0, h]], true, i === 0);
    const patch = shadow(h * 0.99, h * 0.78, 0.72);
    patch.position.y = 0.012;
    group.add(patch);
    for (const month of ["autumn", "spring", "summer"]) {
      change(month);
      await pack.model("tree" + i + "_" + month, group);
    }
    const pine = new T.Group();
    if (i === 0) {
      pine.add(normalized(panels.get("pine")!, x, 0, z));
      pine.add(normalized(panels.get("gifts")!, x, 0, z));
    } else {
      nearbyTrees(pine, [[0, 0, h]]);
    }
    pine.add(normalized(panels.get("bank_" + x)!, x, 0, z));
    pine.add(patch.clone());
    await pack.model("tree" + i + "_winter", pine);
  }
  const spruce = new T.Group();
  nearbyTrees(spruce, [[0, 0, 7.5]]);
  await pack.model("spruceWinter", spruce);
  setSpruceSeason(spruce, "autumn");
  await pack.model("spruce", spruce);
  await pack.write("canopy");
}

// Keep the carved lantern and its small companion gourds together.
// The four arrangements have independent pivots and switches in Godot.
async function harvest(pack: Pack) {
  const groups = [
    { name: "pumpkins", x: 4.47, z: 5.23 },
    { name: "gourdsTree", x: 7.05, z: 6.32 },
    { name: "gourdsStairs", x: -8.04, z: -4.15 },
    { name: "gourdsMaple", x: -6.74, z: 8.86 },
  ];
  try {
    for (const point of groups) {
      const row = new T.Group();
      const selectHarvest = (x: number, z: number) =>
        Math.hypot(x - point.x, z - point.z) < 0.96;
      Object.assign(window, { selectHarvest });
      seasonalDecor(row)("autumn");
      await pack.model(
        point.name,
        normalized(row.children[0], point.x, 0, point.z),
      );
    }
  } finally {
    Reflect.deleteProperty(window, "selectHarvest");
  }
}

async function ground(reference: T.Group) {
  const pack = new Pack();
  const floor = new T.Group();
  const flowers = new T.Group();
  const lawn = plantLawn(floor);
  const scatter = plantFlowers(flowers, courtyardTrees, floor);
  await harvest(pack);
  for (const season of ["autumn", "spring", "summer"]) {
    lawn(season);
    scatter(season);
    await pack.model("lawn_" + season, floor);
    await pack.model("flowers_" + season, flowers);
  }
  const dial = new T.Group();
  seasonalDecor(dial)("spring");
  await pack.model("dial", normalized(dial, 4.47, 0, 5.23));
  await pack.model(
    "snowman",
    normalized(panels.get("snowman")!, 4.47, 0, 5.23),
  );
  setCourtyardSeason(reference, "winter");
  await pack.model("lawn_winter", reference.children[0].children[0]);
  await pack.model("banks", panels.get("banks")!);
  await pack.write("lawns");
}

async function galleries() {
  const pack = new Pack();
  for (const side of [-1, 1]) {
    const yaw = (-side * Math.PI) / 2;
    for (let i = -2; i <= 2; i++) {
      const room = panels.get("gallery_" + side + "_" + i)!;
      const label = (side === -1 ? "west" : "east") + (i + 2);
      const along = i === -2 * side ? i * 6.6 * 0.72 - side * 2.772 : i * 6.6;
      const local = normalized(room, side * 14.55, 0, 1.5 + along * side, yaw);
      await island(pack, label, local, true);
    }
  }
  await pack.write("arcades");
}

async function masonryParts() {
  const mason = new Mason();
  const paints = makePaints(() => mason.random());
  const d = new Details(mason, paints);
  const pack = new Pack();
  const clock = buildClock(d);
  await island(
    pack,
    "clock",
    normalized(mason.finish("clock", true), 0, 4, -19.35),
  );
  await pack.model("hour", clock.hour, { local: true });
  await pack.model("minute", clock.minute, { local: true });
  buildStairs(d);
  await island(pack, "stairs", mason.finish("stairs", true));
  buildSpires(d);
  for (const side of [-1, 1]) {
    for (const [x, z] of [
      [5.09, -19.91],
      [11.88, -15.3],
    ]) {
      const group = panels.get("spire_" + side * x)!;
      const label = (x > 8 ? "outer" : "inner") + (side < 0 ? "West" : "East");
      await island(
        pack,
        label,
        normalized(group, side * x, x > 8 ? 0 : 3.85, z),
      );
    }
  }
  ramparts(d);
  for (const side of [-1, 1]) {
    await island(
      pack,
      side < 0 ? "westWall" : "eastWall",
      normalized(panels.get("wall_" + side)!, side * 14, 0, -20.49),
    );
  }
  terrace(d);
  await island(pack, "terrace", mason.finish("terrace", true));
  rotundas(d);
  skyline();
  for (const id of ["stars", "bells"]) {
    const x = id === "stars" ? -26 : 26;
    const hall = panels.get("rotunda_" + x)!;
    await island(pack, id + "Base", normalized(hall, x, 0, 1.5));
    const top = panels.get(id === "stars" ? "observatory" : "belfry")!;
    await island(pack, id + "Roof", normalized(top, x, 8.23, 1.5));
  }
  const turret = normalized(panels.get("flank_1")!, 15.46, 0, 17.92);
  await island(pack, "southTurret", turret, true);
  college(d);
  await island(
    pack,
    "library",
    normalized(panels.get("library")!, 0, 4, -37.4),
  );
  for (const door of secretDoors) {
    const model = "facade_" + door.house.id;
    const at = door.world(0, 0);
    await island(
      pack,
      model,
      normalized(panels.get(model)!, at.x, at.y, at.z, -door.angle),
    );
  }
  for (const room of subjects) {
    const part = "classFacade" + room.index;
    await island(
      pack,
      part,
      normalized(panels.get(part)!, room.side * 11, room.y, room.z, room.angle),
    );
  }
  await island(
    pack,
    "academicSpine",
    normalized(panels.get("academicSpine")!, 0, 4, northDoor),
  );
  await island(
    pack,
    "gardenRoof",
    normalized(mason.finish("gardenRoof"), 0, 14, northDoor - 48),
  );
  await pack.write("stonework");
}

export async function pieces() {
  Object.assign(window, { cutCourt: collect });
  const reference = createGrounds();
  await furniture();
  await trees();
  await ground(reference);
  await galleries();
  await masonryParts();
  console.log("Finished", panels.size, "groups");
  delete window.cutCourt;
}
