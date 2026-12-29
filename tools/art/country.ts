import * as T from "three";
import { seasons } from "ref/calendar";
import { groveMaps } from "ref/courtyardTrees";
import { bake } from "ref/rooms/workshop";
import { groves } from "ref/skyway/groves";
import { riverMesh, valleyTile, fieldMaterial } from "ref/skyway/landscape";
import { section, trailPalette, lantern } from "ref/skyway/trail";
import { gates, roadAt } from "ref/skyway/road";
import { crags, dressVerges, roadside } from "ref/skyway/roadside";
import { localFrame } from "./estate";
import { finish, marker } from "./towns";
import { Pack } from "./pack";

declare function saveGuide(name: string, value: object): Promise<void>;
declare function saveBlocks(value: string[]): Promise<string[]>;
declare function savePack(name: string, value: object): Promise<void>;

type Point = { x: number; y: number; z: number };
type Sapling = { matrix: T.Matrix4; leaf: number; light: number };

function partAt(root: T.Group, point: Point) {
  const part = new T.Group();
  part.position.set(point.x, point.y, point.z);
  for (const item of [...root.children]) {
    item.position.sub(part.position);
    part.add(item);
  }
  bake(part);
  return part;
}

function trackRow(row: Point[], origin: Point) {
  return row.map(({ x, y, z }) =>
    [x - origin.x, y - origin.y, z - origin.z].map(
      (value) => Math.round(value * 100000) / 100000,
    ),
  );
}

export async function stoneRoad() {
  const kit = new Pack();
  const palette = trailPalette();
  const road: Record<string, number[][]> = {};
  const models: { key: string; model: T.Object3D }[] = [];
  const sections: object[] = [];
  const lanterns: Point[] = [];
  const posts: object[] = [];
  const lights: Point[] = [];
  const verges: object[] = [];
  let serial = 0;
  Object.assign(window, {
    bridgeLamp(x: number, y: number, z: number) {
      lanterns.push({ x, y, z });
      return true;
    },
    roadRibbon(root: T.Group, row: Point[], bridge: boolean) {
      const midpoint = row[Math.floor(row.length / 2)];
      const key = (bridge ? "bridge" : "lane") + serial++;
      const part = partAt(root, midpoint);
      models.push({ key, model: part });
      road[key] = trackRow(row, midpoint);
      const points = lanterns.splice(0, lanterns.length);
      sections.push({
        ...marker(key, part),
        bridge,
        lights: trackRow(points, midpoint),
      });
    },
    signpost(root: T.Group, point: Point) {
      if (!root.children.length) return;
      const model = partAt(root, point);
      const key = "sign" + posts.length;
      posts.push(marker(key, model));
      models.push({ key, model });
    },
    passLamp(root: T.Group, x: number, y: number, z: number) {
      const model = partAt(root, { x, y, z });
      if (!lights.length) models.push({ key: "lamp", model });
      lights.push({ x, y, z });
    },
  });
  const lamp = new T.Group();
  lantern(lamp, [], 0, 0, 0);
  bake(lamp);
  models.push({ key: "lantern", model: lamp });
  for (const [first, last] of [
    [48, gates.west.x],
    [gates.east.x, gates.harbour.x],
  ]) {
    let from = first;
    while (from < last) {
      let end = Math.min(last, from + 160);
      while (end < last && roadAt(end).bridge) end++;
      const fixed = new T.Group();
      section(fixed, from, end, palette);
      const center = (from + end) / 2;
      const verge = localFrame(roadside(from, end), center, 0, 0);
      const key = "edge" + verges.length;
      verges.push({ key, center });
      for (const season of seasons) {
        dressVerges(season);
        await kit.model(key + "_" + season, verge, { cell: 72 });
      }
      from = end;
    }
  }
  for (const name of ["bridgeLamp", "passLamp", "roadRibbon", "signpost"])
    Reflect.deleteProperty(window, name);
  for (const { key, model } of models) {
    await kit.model(key, model, { local: true, merge: true });
  }
  const crag = crags(48, 198)!;
  await kit.model("rock", new T.Mesh(crag.geometry, crag.material));
  const rocks: object[] = [];
  for (let i = 0; i < crag.count; i++) {
    const pose = new T.Object3D();
    crag.getMatrixAt(i, pose.matrix);
    pose.matrix.decompose(pose.position, pose.quaternion, pose.scale);
    rocks.push(marker("rock", pose));
  }
  await kit.write("hillroad", { road });
  await saveGuide("hillroad", {
    sections,
    posts,
    lights,
    verges,
    rocks,
    gates,
  });
}

function treesFrom(woods: Sapling[][], center: number) {
  const brush: T.Object3D = new T.Object3D();
  const rows: number[][] = [];
  for (const stand of woods) {
    for (const tree of stand) {
      tree.matrix.decompose(brush.position, brush.quaternion, brush.scale);
      const angle = new T.Euler().setFromQuaternion(brush.quaternion, "YXZ").y;
      const { x, y, z } = brush.position;
      rows.push(
        [
          x - center,
          y,
          z,
          angle,
          brush.scale.x,
          brush.scale.y,
          tree.leaf,
          tree.light,
        ].map((v) => Math.round(v * 100000) / 100000),
      );
    }
  }
  return rows;
}

function swatch(map: T.Texture) {
  return new T.Mesh(new T.PlaneGeometry(), new T.MeshBasicMaterial({ map }));
}

export async function countryFields() {
  const forest = groves();
  const ground = fieldMaterial();
  const kit = new Pack();
  const river = riverMesh();
  await kit.model("river", river);
  await kit.model("bark", swatch(groveMaps.bark));
  await kit.model("grass", swatch(ground.userData.detail));
  for (const season of seasons) {
    forest.refresh(season);
    for (const [index, geometry] of forest.shapes.entries()) {
      const tree = new T.Mesh(geometry, forest.materials[index]);
      await kit.model((index ? "maple_" : "pine_") + season, tree);
    }
  }
  await kit.write("countryside");
  const heights: Float32Array[] = [];
  let last: Sapling[][] = [];
  Object.assign(window, {
    canopyMap(woods: Sapling[][], geometry: T.BufferGeometry) {
      last = woods;
      const points = geometry.attributes.position;
      const grid = new Float32Array(points.count);
      for (let i = 0; i < grid.length; i++)
        grid[i] = Math.round(points.getY(i) * 4096) / 4096;
      heights.push(grid);
    },
  });
  for (let i = 0; i < 12; i++) {
    const start = 96 + i * 180;
    const center = start + 90;
    const tile = finish(valleyTile(start, ground, forest));
    const surface = tile.root.children.find(
      (child) => (child as T.Mesh).material === ground,
    );
    if (!surface) throw new Error("Missing field " + i);
    const pack = new Pack();
    const local = localFrame(surface, center, 0, 0);
    for (const season of seasons) {
      tile.refresh(season);
      await pack.model("soil_" + season, local);
    }
    if (!i) {
      await pack.model(
        "shade",
        localFrame(tile.root.children[0], center, 0, 0),
      );
    }
    const trees = treesFrom(last, center);
    console.log(
      "Field",
      i,
      "canopy",
      trees.length,
      "walkable",
      trees.filter((row) => Math.abs(row[2]) <= 120).length,
    );
    await pack.write("fields" + i);
    await saveGuide("trees" + i, { center, trees });
  }
  Reflect.deleteProperty(window, "canopyMap");
  const layers = await saveBlocks(
    heights.map((grid) => new Uint8Array(grid.buffer).toBase64()),
  );
  const water = river.geometry.attributes.position;
  const count = water.count / 7;
  const margins = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    margins.set(
      [water.getX(i), water.getY(i), water.getZ(i), water.getZ(i + count * 6)],
      i * 4,
    );
  }
  const [banks] = await saveBlocks([new Uint8Array(margins.buffer).toBase64()]);
  await savePack("heights", { layers, banks });
}
