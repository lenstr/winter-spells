import * as T from "three";
import { airCourse } from "./guidance";
import {
  ball,
  candle,
  gold,
  lightSprite,
  lit,
  ring,
  star,
  starMap,
  tau,
  vec,
} from "./art";
import type { Save } from "./rules";
import { beacons, distance, sites } from "./land";

export const course = [
  [0, 27, -4],
  [0, 38, -24],
  [0, 48, -51],
  [-39, 47, -46],
  [-54, 30, 1],
  [-29, 19, 45],
  [8, 19, 61],
  [42, 22, 32],
  [44, 29, -5],
].map(([x, y, z]) => vec(x, y, z));

const beaconPoints = [vec(0, 2.4, 63), vec(-52, 2.4, -25), vec(53, 2.4, -19.5)];
export const spirits = 7;
export const raceLimit = 95;
export const iceLimit = 30;
export type Event =
  "gate" | "finish" | "timeout" | "fled" | "ice" | "thaw" | "beacon" | "lit";

function archway() {
  const gate = new T.Group();
  const rim = new T.Mesh(new T.TorusGeometry(4.4, 0.12, 8, 96), gold);
  const core = new T.Mesh(
    new T.TorusGeometry(4.28, 0.047, 6, 96),
    lit(0xffc963, 5),
  );
  gate.add(rim, core);
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12;
    const gem = new T.Mesh(star, i % 3 ? candle : lit(0xceffff, 4));
    gem.position.set(4.4 * Math.cos(a), 4.4 * Math.sin(a), 0);
    gem.rotation.z = a;
    gem.scale.setScalar(i % 3 ? 0.21 : 0.54);
    gem.add(lightSprite(0xffc868, 6, 0.85));
    gate.add(gem);
  }
  return gate;
}

function fairy(i: number) {
  const root = new T.Group();
  const orb = new T.Mesh(ball, lit(0xe4fdff, 4));
  orb.scale.set(0.13, 0.28, 0.15);
  root.add(
    orb,
    lightSprite(0x54faff, 2.48, 1),
    lightSprite(0xfffffa, 0.79, 1, starMap),
  );
  const wings = new T.Group();
  for (const s of [-1, 1]) {
    const wing = new T.Group();
    for (const dir of [-1, 1]) {
      const petal = new T.Mesh(ball, lit(dir > 0 ? 0x49ddff : 0x9b85ff, 2.8));
      petal.scale.set(dir > 0 ? 0.17 : 0.13, dir > 0 ? 0.42 : 0.26, 0.049);
      petal.position.set(s * 0.3, dir > 0 ? 0.24 : -0.18, 0);
      petal.rotation.z = -s * dir * 0.85;
      wing.add(petal);
    }
    wings.add(wing);
  }
  root.add(wings);
  function update(t: number, camera: T.Camera) {
    const a = (i * tau) / spirits + t * 0.41;
    root.position.set(
      30 + 3.45 * Math.cos(a),
      2.14 + 1.23 * Math.sin(t * 1.94 + i * 4),
      42 + 4.3 * Math.sin(a),
    );
    const gap = root.position.distanceTo(camera.position);
    root.scale.setScalar(T.MathUtils.smoothstep(gap, 0.51, 2.978));
    root.quaternion.copy(camera.quaternion);
    wings.children[0].rotation.y = 0.25 + 0.93 * Math.sin(16 * t + i);
    wings.children[1].rotation.y = -wings.children[0].rotation.y;
  }
  return { root, update };
}

export function challenges(save: Save) {
  const root = new T.Group();
  const gate = archway();
  const track = airCourse(root);
  const fireflies = Array.from({ length: spirits }, (_, i) => fairy(i));
  const targets = fireflies.map((f) => f.root);
  const lanterns = beaconPoints.map((point) => {
    const lamp = new T.Group();
    lamp.position.copy(point);
    const gem = new T.Mesh(star, candle);
    gem.scale.setScalar(0.57);
    const band = new T.Mesh(ring, gold);
    band.scale.setScalar(0.82);
    lamp.add(gem, band, lightSprite(0xffb957, 3.8, 0.9));
    return lamp;
  });
  const icy = lit(0x65dfff, 2.9);
  root.add(gate, ...targets, ...lanterns);
  let mode: "race" | "lake" | undefined;
  let count = 0;
  let elapsed = 0;
  function cancel() {
    mode = undefined;
    gate.visible = false;
    for (const item of targets) {
      item.visible = false;
    }
  }
  cancel();
  function begin(next: "race" | "lake") {
    cancel();
    mode = next;
    elapsed = 0;
    count = 0;
    if (next === "lake") {
      for (const item of targets) {
        item.visible = true;
      }
    }
  }
  function strike(i: number): Event | undefined {
    if (mode !== "lake" || !targets[i]?.visible) {
      return;
    }
    targets[i].visible = false;
    count++;
    if (count === spirits) {
      save.lakeBest = Math.min(save.lakeBest || Infinity, elapsed);
      cancel();
      return "thaw";
    }
    return "ice";
  }
  function beacon(p: T.Vector3) {
    if (!save.errands) {
      return -1;
    }
    return beaconPoints.findIndex(
      (point, i) => !save.beacons.includes(i) && distance(p, point) < 9,
    );
  }
  function kindle(i: number): Event {
    save.beacons.push(i);
    return save.beacons.length === beacons.length ? "lit" : "beacon";
  }
  function tick(
    t: number,
    dt: number,
    p: T.Vector3,
    camera: T.Camera,
  ): Event | undefined {
    track.update(t, p, mode === "race" ? course[count] : undefined);
    lanterns.forEach((lamp, i) => {
      const lit = save.beacons.includes(i);
      lamp.visible = save.errands || lit;
      (lamp.children[0] as T.Mesh<T.BufferGeometry, T.Material>).material = lit
        ? candle
        : icy;
      (lamp.children[2] as T.Sprite).material.color.setHex(
        lit ? 0xffab45 : 0x3fdbfc,
      );
      lamp.rotation.y = t * 0.94;
      lamp.position.y = 2.4 + Math.sin(2 * t + i) * 0.23;
    });
    if (!mode) {
      return;
    }
    elapsed += dt;
    if (elapsed >= (mode === "race" ? raceLimit : iceLimit)) {
      cancel();
      return "timeout";
    }
    if (mode === "lake") {
      if (distance(p, sites.lake) > 22) {
        cancel();
        return "fled";
      }
      fireflies.forEach((f) => f.update(t, camera));
      return;
    }
    const current = course[count];
    gate.visible = true;
    gate.position.copy(current);
    gate.lookAt(camera.position);
    gate.rotateZ(t * 0.53);
    const gap = Math.hypot(
      current.x - p.x,
      current.z - p.z,
      current.y - p.y - 1.6,
    );
    if (gap < 4.38) {
      track.pass(t, gate);
      count++;
      if (count === course.length) {
        save.raceBest = Math.min(save.raceBest || Infinity, elapsed);
        cancel();
        return "finish";
      }
      return "gate";
    }
  }
  return {
    root,
    begin,
    tick,
    cancel,
    strike,
    beacon,
    kindle,
    lanterns,
    targets,
    get mode() {
      return mode;
    },
    get count() {
      return count;
    },
    get elapsed() {
      return elapsed;
    },
    get goal() {
      return mode === "race" ? course[count] : undefined;
    },
  };
}
