import * as T from "three";
import { seasons } from "ref/calendar";
import { garden } from "ref/rail/garden";
import { festival } from "ref/rail/balloons";
import { market } from "ref/rail/market";
import { paintVillage } from "ref/rail/villageCraft";
import { bake } from "ref/rooms/workshop";
import { finish, marker, TownKit } from "./towns";

declare function saveGuide(name: string, placement: object): Promise<void>;

function collect(source: T.Group, x: number, z: number) {
  const part = new T.Group();
  part.position.set(x, 0, z);
  for (const child of [...source.children]) {
    child.position.sub(part.position);
    part.add(child);
  }
  bake(part);
  return part;
}

async function booths(kit: TownKit) {
  const root = new T.Group();
  const fixed = new T.Group();
  const stalls: T.Object3D[] = [];
  const rows: T.Group[] = [];
  Object.assign(window, {
    separateStalls() {
      stalls.push(...fixed.children);
      fixed.clear();
    },
    festoonRow(z: number) {
      rows.push(collect(fixed, -37, z));
    },
  });
  finish(market(root, fixed, kit.palette));
  Reflect.deleteProperty(window, "separateStalls");
  Reflect.deleteProperty(window, "festoonRow");
  if (stalls.length !== 12 || rows.length !== 3) {
    throw new Error("Market grouping changed");
  }
  for (const [i, child] of stalls.entries()) {
    bake(child as T.Group);
    await kit.capture(i < 6 ? "booth" + i : "cart" + (i - 6), child);
  }
  for (const [i, group] of rows.entries()) {
    await kit.capture("festoon" + i, group);
  }
  await kit.capture("market_sign", collect(fixed, -27.75, -1));
  await kit.capture("bunch", root.children[0], false);
}

async function parterre(kit: TownKit) {
  const root = new T.Group();
  const fixed = new T.Group();
  const update = finish(garden(root, fixed, kit.palette));
  const parts = fixed.children.slice();
  const pavilion = parts[18];
  for (const post of parts.slice(19)) {
    pavilion.attach(post);
  }
  for (const [i, child] of fixed.children.entries()) {
    const id =
      i < 11
        ? "bed" + i
        : i === 11
          ? "garden_gate"
          : i < 14
            ? "arch"
            : i < 17
              ? "bench"
              : i === 17
                ? "pond"
                : "pavilion";
    bake(child as T.Group);
    if (i < 11) {
      kit.points.push(marker(id, child));
      for (const season of seasons) {
        kit.palette.season(season);
        update(0, season);
        await kit.pack.model(id + "_" + season, child, {
          local: true,
          merge: true,
        });
      }
    } else {
      await kit.capture(id, child);
    }
  }
  const swarm = root.children[0] as T.InstancedMesh;
  const singleWing = new T.Mesh(swarm.geometry, swarm.material);
  await kit.capture("wing", singleWing, false, false);
}

async function aerodrome(kit: TownKit) {
  const ground = new T.Group();
  const parts: T.Group[] = [];
  const masts: T.Group[] = [];
  Object.assign(window, {
    separateTreeLine(parent: T.Group) {
      parts.push(...(parent.children as T.Group[]));
      parent.clear();
    },
    separatePole(parent: T.Group, x: number, z: number) {
      masts.push(collect(parent, x, z));
    },
  });
  finish(festival(ground, kit.palette));
  Reflect.deleteProperty(window, "separateTreeLine");
  Reflect.deleteProperty(window, "separatePole");
  const [, balloon, shadow, ...fleet] = ground.children;
  await kit.capture("basket", balloon, false, false);
  await kit.capture("shade", shadow, false, false);
  for (const airship of fleet) {
    kit.points.push(marker("basket", airship));
  }
  for (const [i, model] of parts.entries()) {
    bake(model);
    await kit.capture(i < 16 ? "tree" + i : "dais", model);
  }
  for (const group of masts) {
    await kit.capture(group.position.z < -47 ? "pole" : "lanterns", group);
  }
  if (masts.length !== 16 || parts.length !== 17) {
    throw new Error("Unexpected festival layout");
  }
}

export async function flowerFair() {
  const village = paintVillage(false, new T.MeshStandardMaterial());
  const kit = new TownKit(village);
  await booths(kit);
  await parterre(kit);
  await aerodrome(kit);
  await kit.pack.write("festival");
  await saveGuide("festival", { points: kit.points });
}
