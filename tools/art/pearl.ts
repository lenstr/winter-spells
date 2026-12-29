import * as T from "three";
import { type Scenery } from "ref/art";
import { coralReef } from "ref/friendship/reef";
import { pearlVillage } from "ref/friendship/village";
import { lakeStreets, rearStair } from "ref/friendship/lakeStreets";
import {
  court,
  pillars,
  towerSites,
  lakeWalls,
  entrance,
  palaceBlocks,
} from "ref/friendship/kingdomPlan";
import { wingMosaics, wingBlocks, wingWalls } from "ref/friendship/wingPlan";
import {
  cottageWalls,
  tables,
  villageBlocks,
  openCottages,
} from "ref/friendship/cottagePlan";
import { shoals } from "ref/friendship/shoals";
import { merfolk } from "ref/friendship/merfolk";
import { routes } from "ref/friendship/mermaidSwim";
import { pearlGuard } from "ref/friendship/pearlGuards";
import { Pack } from "./pack";
import { marker } from "./towns";

declare function saveGuide(name: string, guide: object): Promise<void>;

type Point = ReturnType<typeof marker> & {
  radius?: number;
  offset?: number;
  parent?: string;
};

function lower(root: T.Group, x = 0, y = 0, z = 0, yaw = 0) {
  const part = new T.Group();
  part.position.set(x, y, z);
  part.rotation.y = yaw;
  part.attach(root);
  return part;
}

async function reef() {
  const pack = new Pack();
  const items: {
    name: string;
    root: T.Group;
    radius: number;
    offset: number;
  }[] = [];
  let previous = { name: "shelves", x: 0, z: 0, radius: 0, yaw: 0, offset: 0 };
  const names: Record<string, number> = {};
  function reefPart(
    layout: Scenery,
    group: string,
    x: number,
    z: number,
    radius = 0,
    yaw = 0,
    offset = 0,
  ) {
    const node = new T.Group();
    layout.bake(node);
    const point = previous;
    const root = lower(node, point.x, -10.5, point.z, point.yaw);
    items.push({
      name: point.name,
      root,
      radius: point.radius,
      offset: point.offset,
    });
    names[group] = (names[group] ?? 0) + 1;
    previous = { name: group + names[group], x, z, radius, yaw, offset };
  }
  Object.assign(window, { reefPart });
  const built = coralReef();
  Reflect.deleteProperty(window, "reefPart");
  const parts: Point[] = [];
  for (const item of items) {
    const { name, root, radius, offset } = item;
    parts.push({ ...marker(name, root), radius, offset });
    await pack.model(name, root, {
      local: true,
      merge: name !== "shelves" && !name.startsWith("arch"),
    });
  }
  if (built.rocks.length !== parts.filter((p) => p.radius).length) {
    throw new Error("Missing reef obstacle");
  }
  await pack.write("reef");
  return parts;
}

function regroup(
  home: T.Group,
  start: number,
  count: number,
  id: string,
  center?: T.Vector3,
) {
  const items = home.children.slice(start, start + count);
  const piece = new T.Group();
  piece.position.copy(center ?? items[0].position);
  piece.name = id;
  home.add(piece);
  for (const part of items) piece.attach(part);
}

async function homes(pack: Pack) {
  const points: Point[] = [];
  const shellWalls = (home: T.Group) => {
    if (!home.parent || home.parent.children.length > 2) return;
    const labels = ["sideL", "frontL", "sideR", "frontR", "back"];
    for (let i = labels.length - 1; i >= 0; i--) {
      regroup(home, i + 1, 1, labels[i]);
    }
  };
  const shellRoof = (home: T.Group) => {
    home.userData.roof = home.children.length;
  };
  Object.assign(window, { pearlKit: true, shellWalls, shellRoof });
  const town = pearlVillage();
  const named = new Set<string>();
  for (const [index, entry] of town.children.entries()) {
    const home = entry as T.Group;
    const name = "home" + index;
    if (index < 2) {
      const first = home.userData.roof;
      const end = home.children.findIndex(
        (part, i) => i >= first && part.name === "floorBase",
      );
      regroup(
        home,
        first,
        (end < 0 ? home.children.length : end) - first,
        "roof",
        new T.Vector3(0, 5.2, 0),
      );
      for (const fixture of [...home.children]) {
        if (!fixture.name) continue;
        if (fixture.name === "floorBase") continue;
        const id = name + "_" + fixture.name;
        home.remove(fixture);
        points.push({ ...marker(id, fixture), parent: name });
        if (named.has(id)) throw new Error("Duplicate cabin fitting: " + id);
        named.add(id);
        await pack.model(id, fixture, { local: true, merge: true });
      }
    }
    await pack.model(name, home, { local: true, merge: true });
    points.push(marker(name, home));
  }
  const streets = lakeStreets();
  await pack.model("square", streets);
  const steps = new T.Group();
  rearStair(steps, 0);
  await pack.model("rear", steps, { merge: true });
  for (const key of ["pearlKit", "shellWalls", "shellRoof"])
    Reflect.deleteProperty(window, key);
  return points;
}

async function cast(pack: Pack) {
  for (const [index, person] of court.entries()) {
    const puppet =
      index < 4 ? merfolk(index) : pearlGuard(Math.sign(person.position.x));
    await pack.model("citizen" + index, puppet.root, { rig: true });
  }
}

async function shoal(pack: Pack) {
  const swarm: { jelly: object[]; fish: object[]; pearls: number[][] } = {
    jelly: [],
    fish: [],
    pearls: [],
  };
  Object.assign(window, {
    jellySeeds: (data: object[]) => (swarm.jelly = data),
    fishSeeds: (data: object[]) => (swarm.fish = data),
  });
  const scene = new T.Group();
  const drift = shoals(scene);
  drift(0);
  const [cap, threads, pearls, , fish] = scene.children as T.InstancedMesh[];
  for (const [name, source] of Object.entries({
    cap,
    threads,
    fish,
    pearl: pearls,
  })) {
    const item = new T.Mesh(source.geometry, source.material);
    await pack.model(name, item, { merge: true });
  }
  const dummy = new T.Matrix4();
  for (let i = 0; i < pearls.count; i++) {
    pearls.getMatrixAt(i, dummy);
    swarm.pearls.push(new T.Vector3().setFromMatrixPosition(dummy).toArray());
  }
  for (const key of ["jellySeeds", "fishSeeds"])
    Reflect.deleteProperty(window, key);
  return swarm;
}

export async function pearllake() {
  const pack = new Pack();
  const gardens = await reef();
  const houses = await homes(pack);
  await cast(pack);
  const swarm = await shoal(pack);
  await pack.write("pearllake");
  await saveGuide("pearllake", {
    entrance,
    gardens,
    houses,
    swarm,
    court,
    routes,
    cottageWalls,
    tables,
    openCottages,
    villageBlocks,
    pillars,
    towerSites,
    lakeWalls,
    palaceBlocks,
    wingBlocks,
    wingWalls,
    wingMosaics,
  });
}
