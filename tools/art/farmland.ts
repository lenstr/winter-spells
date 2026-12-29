import * as T from "three";
import { seasons } from "ref/calendar";
import { farmSites } from "ref/skyway/road";
import { farmLayout } from "ref/skyway/farmPlan";
import { cottage } from "ref/skyway/cottages";
import {
  pack,
  pasture,
  windmill,
  pastureGround,
  snow,
  tiles,
  chimneySmoke,
} from "ref/skyway/farms";
import { gardenGate, orchard, groundCover } from "ref/skyway/gardens";
import { harvest } from "ref/skyway/harvest";
import { groves } from "ref/skyway/groves";
import { herd } from "ref/skyway/herd";
import { bake } from "ref/rooms/workshop";
import { Pack } from "./pack";
import { marker } from "./towns";
import { localFrame } from "./estate";

declare function saveGuide(name: string, guide: object): Promise<void>;

async function house(kit: Pack, name: string, part: T.Group) {
  const roof = pack(part);
  await kit.model(name, part, { merge: true });
  if (roof) {
    roof.material = snow;
    await kit.model(name + "_winter", part, { merge: true });
    roof.material = tiles;
  }
}

async function mills(kit: Pack) {
  const wind: any[] = [];
  for (const angle of [0, Math.PI]) {
    for (const z of [-7, 8]) {
      const root = new T.Group();
      const moving = new T.Group();
      const wheel = windmill(root, moving, 0, z, -1.18 - angle);
      const model = "mill" + wind.length;
      const frame = marker("wheel", wheel);
      frame.position[2] -= z;
      wind.push({ model, z, angle, frame });
      const tower = localFrame(root, 0, 0, z);
      const shell = new T.Group();
      shell.add(tower);
      await house(kit, model, shell);
      if (wind.length === 1)
        await kit.model("wheel", wheel, { local: true, merge: true });
    }
  }
  return wind;
}

async function yards(kit: Pack) {
  const plan = [];
  const shapes = new Set<string>();
  for (const farm of farmSites) {
    const fixed = new T.Group();
    const layout = farmLayout(farm);
    pasture(fixed, farm, layout.side);
    const stall = fixed.children.at(-1)! as T.Group;
    stall.removeFromParent();
    const label = "stall" + farm.x;
    const sign = marker(label, stall);
    stall.position.set(0, 0, 0);
    await house(kit, label, stall);
    const id = layout.side > 0 ? "pen_right" : "pen_left";
    if (!shapes.has(id)) {
      shapes.add(id);
      pack(fixed);
      pastureGround.color.setHex(0x699e43);
      await kit.model(id, fixed, { merge: true });
      pastureGround.color.setHex(0xe9efff);
      await kit.model(id + "_winter", fixed, { merge: true });
    }
    const pastureAnimals = new T.Group();
    const animals: any[] = [];
    Object.assign(window, {
      livestock(items: any[]) {
        for (const animal of items)
          animals.push({ ...animal, tone: animal.tone.getHexString() });
      },
    });
    herd(pastureAnimals, farm.stock, farm.x);
    Reflect.deleteProperty(window, "livestock");
    if (!shapes.has(farm.stock)) {
      shapes.add(farm.stock);
      for (const [index, member] of pastureAnimals.children.entries()) {
        const mesh = member as T.InstancedMesh;
        const key = ["body", "head", "leg", "shadow"][index];
        await kit.model(
          farm.stock + "_" + key,
          new T.Mesh(mesh.geometry, mesh.material),
        );
      }
    }
    plan.push({ ...farm, ...layout, sign, animals });
  }
  return plan;
}

async function plants() {
  const kit = new Pack();
  const forest = groves();
  for (const bed of [false, true]) {
    const root = new T.Group();
    const garden = {
      gates: [],
      trees: bed ? [] : [{ x: 0, z: 0, scale: 1 }],
      beds: bed
        ? [{ x: 0, z: 0, flowers: [1.28, 1.43, 1.58, 1.35, 1.29, 1.51] }]
        : [],
    };
    const dress = orchard(root, forest, garden, 1);
    root.traverse((child) => child.layers.enable(0));
    for (const season of seasons) {
      forest.refresh(season);
      dress(season);
      await kit.model((bed ? "hedge_" : "apple_") + season, root, {
        merge: true,
      });
    }
  }
  const vegetables = new T.Group();
  const bales = new T.Group();
  Object.assign(window, {
    separateBales(field: T.Group) {
      for (const item of [...field.children]) bales.add(item);
    },
  });
  const seasonField = harvest(vegetables, 1, 0, 0);
  Reflect.deleteProperty(window, "separateBales");
  await kit.model("hay", bales.children[0], { local: true, merge: true });
  for (const season of seasons) {
    seasonField(season);
    await kit.model("grain_" + season, vegetables);
  }
  await kit.write("farmplants");
}

async function shadows(kit: Pack) {
  for (const [kind, z] of [
    ["house", -11],
    ["mill", 8],
    ["north", -7],
    ["apple", 0],
  ] as const) {
    const point = { x: 0, z };
    const shade = groundCover(
      277,
      kind === "house" ? [point] : [],
      kind === "apple" ? [point] : [],
      kind === "mill" || kind === "north" ? point : undefined,
    );
    const surface = new T.MeshBasicMaterial({
      map: shade,
      transparent: true,
      depthWrite: false,
      opacity: 0.99,
    });
    const half = kind === "apple" ? 4.4 : 10;
    const past = kind === "apple" ? half : Math.max(half, 1.9 - z);
    const from = kind === "apple" ? -half : Math.min(-half, -1.9 - z);
    const size = past - from;
    const center = (from + past) / 2;
    shade.repeat.set((2 * half * 6) / 512, (size * 6) / 256);
    shade.offset.set(
      0.5 - shade.repeat.x / 2,
      0.5 - ((z + center) * 6) / 256 - shade.repeat.y / 2,
    );
    const trail = new T.Mesh(new T.PlaneGeometry(half * 2, size), surface);
    trail.position.set(0, 0.031, center);
    trail.rotation.x = -Math.PI / 2;
    await kit.model("shadow_" + kind, trail);
  }
}

export async function farms() {
  const kit = new Pack();
  const chimneys = [];
  for (let i = 0; i < 4; i++) {
    const root = new T.Group();
    const tip = cottage(root, i);
    chimneys.push(tip.toArray());
    await house(kit, "house" + i, root);
  }
  await shadows(kit);
  const clouds = new T.Group();
  chimneySmoke(clouds, [new T.Vector3()]);
  const puff = clouds.children[0] as T.InstancedMesh;
  await kit.model("puff", new T.Mesh(puff.geometry, puff.material));
  const lamp = new T.Group();
  gardenGate(lamp, 0, 0);
  bake(lamp);
  await kit.model("garden_lamp", lamp, { merge: true });
  const wheels = await mills(kit);
  const sites = await yards(kit);
  await kit.write("farming");
  await saveGuide("farming", { wheels, sites, chimneys });
  await plants();
}
