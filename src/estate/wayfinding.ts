import * as T from "three";
import {
  block,
  bronze,
  gold,
  lantern,
  pebble,
  plane,
  snow,
  timber,
  randomSequence,
  type Scenery,
} from "../art";
import { floorHeight, sites } from "../land";
import { gridIndex, smoothNormals } from "../geometry";
import { paving } from "../skyway/paving";
import type { Season } from "../calendar";
import { painting } from "../rooms/workshop";
import { trailSigns, meadowRoads } from "./layout";

// Keep the low-resolution earth in the two landscape atlases. At walking
// distance the stone joints need a finer texture, shared with the river road.
export function meadowPaving(root: T.Group) {
  const stone = new T.MeshLambertMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const columns = 8;
  for (const route of meadowRoads) {
    const shape = new T.BufferGeometry();
    const count = route.length * (columns + 1);
    const vertex = new T.BufferAttribute(new Float32Array(count * 3), 3);
    const uv = new T.BufferAttribute(new Float32Array(count * 2), 2);
    const tint = new T.BufferAttribute(new Float32Array(count * 4), 4);
    let length = 0;
    for (const [i, point] of route.entries()) {
      const before = route[Math.max(0, i - 1)];
      const after = route[Math.min(i + 1, route.length - 1)];
      const tangent = after.clone().sub(before).normalize();
      length += point.distanceTo(before);
      const end = Math.min(i, route.length - 1 - i);
      const fade = T.MathUtils.smoothstep(end, 2, 8);
      for (let j = 0; j <= columns; j++) {
        const across = j / columns;
        const offset = (across - 0.5) * 3.16;
        const x = point.x + tangent.z * offset;
        const z = point.z - tangent.x * offset;
        const index = i * (columns + 1) + j;
        vertex.setXYZ(index, x, floorHeight(x, z) - 0.016, z);
        tint.setXYZW(index, 1, 1, 1, j === 0 || j === columns ? 0 : fade);
        uv.setXY(index, across, length / 6.32);
      }
    }
    shape.setAttribute("position", vertex);
    shape.setAttribute("color", tint);
    shape.setAttribute("uv", uv);
    shape.setIndex(gridIndex(columns, route.length - 1));
    smoothNormals(shape);
    const path = new T.Mesh(shape, stone);
    path.receiveShadow = true;
    path.renderOrder = -3;
    root.add(path);
  }
  return (season: Season) => {
    stone.map = paving(season === "winter");
  };
}

function wayboard(title: string, direction: number) {
  const map = painting(
    640,
    144,
    (ctx) => {
      const grain = randomSequence(563);
      ctx.fillStyle = "#25394a";
      ctx.fillRect(0, 0, 640, 144);
      for (let i = 0; i < 300; i++) {
        ctx.fillStyle = i % 2 ? "#12091644" : "#cbaa6a20";
        ctx.fillRect(grain() * 640, grain() * 144, grain() * 133, grain() * 3);
      }
      ctx.strokeStyle = "#dfa453";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(6, 6, 628, 132, 20);
      ctx.stroke();
      const left = direction < 0;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "bold 74px Alegreya, Georgia, serif";
      ctx.fillStyle = "#fff2ca";
      ctx.fillText(title, left ? 370 : 270, 73, 480);
      ctx.translate(left ? 71 : 569, 72);
      ctx.rotate(direction === 0 ? -Math.PI / 2 : left ? Math.PI : 0);
      ctx.fillStyle = "#ffc466";
      ctx.fill(new Path2D("M-38 -7L2 -7L-6 -29L40 0L-6 29L2 7L-38 7Z"));
    },
    `wayboard-${title}-${direction}`,
  );
  return new T.MeshBasicMaterial({ map });
}

export function forestWaymarks(set: Scenery) {
  for (const { x, z, destination, turn } of trailSigns) {
    set.frame.makeTranslation(x, floorHeight(x, z), z);
    set.put(block, timber, 0, 1.24, 0, 0.24, 3.2, 0.24);
    for (const h of [0.25, 1.15, 2.77]) {
      set.put(block, gold, 0, h, 0, 0.28, 0.082, 0.28);
    }
    set.put(block, timber, 0, 2, 0, 3.61, 0.9, 0.31);
    set.put(block, snow, 0, 2.45, 0, 3.57, 0.085, 0.31);
    lantern(set, 0, 3.22, 0, 1.36);
    for (const side of [-1, 1]) {
      const title = turn === 0 && side > 0 ? "Замок" : sites[destination].title;
      const face = wayboard(title, turn * side);
      set.put(
        plane,
        face,
        0,
        2,
        side * 0.158,
        3.49,
        0.79,
        1,
        0,
        side > 0 ? 0 : Math.PI,
      );
    }
    set.frame.identity();
  }
  const rand = randomSequence(321);
  for (const route of meadowRoads) {
    for (let i = 1; i < route.length; i++) {
      const { x, z } = route[i];
      if (z < 72) {
        continue;
      }
      const dx = x - route[i - 1].x;
      const dz = z - route[i - 1].z;
      const shift =
        ((1.57 + 0.38 * rand()) * (i % 2 ? 1 : -1)) / Math.hypot(dx, dz);
      const px = x + dz * shift;
      const pz = z - dx * shift;
      if (Math.abs(pz - sites.forest.z) < 2 && px < 1.6 && px > -2) {
        continue;
      }
      const size = 0.065 + 0.125 * rand();
      const h = floorHeight(px, pz);
      set.put(
        pebble,
        bronze,
        px,
        h - 0.046,
        pz,
        size,
        size * 0.51,
        size * 1.39,
        0,
        rand() * Math.PI,
      );
      if (i % 3 === 0) {
        set.put(pebble, snow, px, h, pz, size * 1.2, 0.06, size * 1.34);
      }
    }
  }
}
