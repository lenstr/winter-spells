import * as T from "three";
import { seasons } from "ref/calendar";
import {
  prepareStreet,
  paintVillage,
  hillside,
  type Paint,
} from "ref/rail/villageCraft";
import { streets, outskirts, skyline } from "ref/rail/villageHouses";
import { alpine, harbour } from "ref/rail/villageSights";
import { landmarks } from "ref/rail/townPlan";
import { harbourStops } from "ref/harbour/plan";
import { bake, panel, block } from "ref/rooms/workshop";
import { rearWindows } from "ref/harbour/quay";
import { Pack } from "./pack";

declare function saveGuide(name: string, placement: object): Promise<void>;

export function finish<T>(job: Generator<void, T>) {
  let part = job.next();
  while (!part.done) {
    part = job.next();
  }
  return part.value;
}

function fixed(value: number) {
  return Math.round(value * 100000) / 100000;
}

export function marker(model: string, node: T.Object3D) {
  node.updateWorldMatrix(true, false);
  const position = new T.Vector3(),
    rotation = new T.Quaternion(),
    scale = new T.Vector3();
  node.matrixWorld.decompose(position, rotation, scale);
  const angles = new T.Euler().setFromQuaternion(rotation, "YXZ");
  return {
    model,
    position: position.toArray().map(fixed),
    rotation: angles.toArray().slice(0, 3).map(fixed),
    scale: scale.toArray().map(fixed),
  };
}

export class TownKit {
  pack = new Pack();
  art = new Set<string>();
  points: ReturnType<typeof marker>[] = [];
  constructor(readonly palette: Paint) {}

  async capture(
    name: string,
    group: T.Object3D,
    seasonal = true,
    at = true,
    merge = true,
  ) {
    if (at) this.points.push(marker(name, group));
    if (this.art.has(name)) return;
    this.art.add(name);
    if (seasonal) {
      for (const season of seasons) {
        this.palette.season(season);
        await this.pack.model(name + "_" + season, group, {
          local: true,
          merge,
        });
      }
    } else {
      await this.pack.model(name, group, { local: true, merge });
    }
  }
}

async function square(kit: TownKit) {
  const p = kit.palette;
  const root = new T.Group();
  let start = 0;
  let lamp: T.Group;
  Object.assign(window, {
    startLamp(parent: T.Group, x: number, z: number) {
      start = parent.children.length;
      lamp = new T.Group();
      lamp.name = "square_lamp";
      lamp.position.set(x, 0, z);
    },
    finishLamp(parent: T.Group) {
      for (const child of parent.children.slice(start)) {
        child.position.sub(lamp.position);
        lamp.add(child);
      }
      parent.add(lamp);
    },
  });
  streets(root, p);
  if (p.sea) {
    const rear = new T.Group();
    rearWindows(rear, p);
    for (const wall of [...rear.children]) {
      const facade = root.children.find(
        (c) =>
          c.name.startsWith("house_") &&
          Math.abs(c.position.z - wall.position.z) < 0.001 &&
          c.position.x * wall.position.x > 0,
      );
      if (!facade) throw new Error("Missing seafront chalet");
      facade.attach(wall);
    }
  }
  Reflect.deleteProperty(window, "startLamp");
  Reflect.deleteProperty(window, "finishLamp");
  for (const [index, part] of root.children.entries()) {
    if (!(part instanceof T.Group)) {
      throw new Error("Unassigned street detail " + index);
    }
    const model = part.name || "road_gate";
    bake(part);
    await kit.capture(model, part);
  }
  if (!p.sea) {
    const border = new T.Group();
    finish(outskirts(border, p));
    let count = 0;
    for (const row of border.children) {
      if (!row.name) {
        for (const piece of [...row.children]) {
          if (piece.name === "apple" || piece.name.startsWith("high_")) {
            bake(piece as T.Group);
            await kit.capture(piece.name, piece);
            row.remove(piece);
          }
        }
      }
      bake(row as T.Group);
      await kit.capture(row.name || "fence" + count++, row, false);
    }
  }
}

async function streetscape(kit: TownKit, avenue: T.Material) {
  const p = kit.palette;
  const base = new T.Group();
  const length = p.sea ? 200 : 360;
  const meadow = panel(
    base,
    p.lawn,
    0,
    p.sea ? -0.16 : -0.017,
    180 - length / 2,
    360,
    length,
  );
  meadow.rotation.x = -Math.PI / 2;
  if (!p.sea) {
    p.lawn.map = hillside();
    panel(base, avenue, 0, -0.006, -28, 112, 96).rotation.x = -Math.PI / 2;
    block(base, p.stone, 0, -0.32, -1, 40, 0.58, 38);
  }
  panel(base, p.pavingStone, 0, 0, 0, 36, 36).rotation.x = -Math.PI / 2;
  await kit.capture("ground", base, true, false);
  const ridge = new T.Group();
  finish(skyline(ridge, p));
  await kit.capture("ridge", ridge, false, false, false);
  await square(kit);
}

async function monuments(kit: TownKit) {
  const p = kit.palette;
  const moving = new T.Group();
  const fixed = new T.Group();
  if (p.sea) {
    const update = harbour(moving, fixed, p);
    update(0);
    const water = fixed.children.at(-1)!;
    const lighthouse = fixed.children.at(-2)! as T.Group;
    await kit.capture("ocean", water, false);
    bake(lighthouse);
    await kit.capture("lighthouse", lighthouse, false);
    fixed.remove(lighthouse, water);
    await kit.capture("moon_base", fixed, false);
    const [dial, beam, ...ships] = moving.children;
    await kit.capture("moon", dial, false);
    await kit.capture("beam", beam, false);
    for (const [i, ship] of ships.entries()) {
      await kit.capture("sail" + i, ship, false);
    }
  } else {
    alpine(moving, fixed, p);
    const mill = fixed.children.at(-1)! as T.Group;
    bake(mill);
    await kit.capture("mill", mill);
    fixed.remove(mill);
    bake(fixed);
    await kit.capture("fountain", fixed);
    const [rotor, spray] = moving.children;
    await kit.capture("rotor", rotor, false);
    await kit.capture("spray", spray, false);
  }
}

export async function townArt() {
  for (const sea of [false, true]) {
    const id = sea ? "seafront" : "highland";
    const square = prepareStreet(sea ? "port" : "market");
    const road = prepareStreet(sea ? "quay" : "avenue");
    const p = paintVillage(sea, square.material());
    const kit = new TownKit(p);
    finish(square.finish());
    if (!sea) finish(road.finish());
    await streetscape(kit, road.material());
    await monuments(kit);
    await kit.pack.write(id);
    await saveGuide(id, {
      points: kit.points,
      destinations: sea ? harbourStops : landmarks,
    });
  }
}
