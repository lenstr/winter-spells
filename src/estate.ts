import * as T from "three";
import {
  Scenery,
  block,
  bronze,
  candle,
  cone,
  gold,
  lantern,
  lit,
  masonry,
  mist,
  pebble,
  randomSequence,
  rod,
  snow,
  star,
  starMap,
  tau,
} from "./art";
import { wildlife } from "./estate/wildlife";
import { createPitch } from "./pitchArt";
import { pitch } from "./pitchPlan";
import { viaduct } from "./estate/viaduct";
import { Journey } from "./rail/journey";
import { platform } from "./rail/platform";
import { verge } from "./estate/greenery";
import { apothecary } from "./estate/apothecary";
import { cottage, porchLamp } from "./estate/buildings";
import { windmill } from "./estate/mill";
import { millCentre } from "./mill";
import { lanternHalos } from "./lanterns";
import { terrain, woodland } from "./estate/landscape";
import { crystals, lamps, roads, stones } from "./estate/layout";
import { lake } from "./estate/lake";
import { landingStage } from "./estate/pier";
import { meadow } from "./estate/meadow";
import { forestWaymarks, meadowPaving } from "./estate/wayfinding";
import type { Season } from "./calendar";

export { estateBlocks } from "./estate/layout";

const ring = new T.TorusGeometry(1, 0.035, 4, 24);
const moonGlow = lit(0x74eaff, 3.34);
const moonRock = masonry(0.43, 1.42, 0x909bc3);
const frozenGlass = new T.MeshStandardMaterial({
  color: 0x548df1,
  emissive: 0x185088,
  roughness: 0.19,
  metalness: 0.3,
  flatShading: true,
});
const prism = new T.CylinderGeometry(0.75, 1, 1, 6);
const point = new T.ConeGeometry(0.75, 1, 6);

function stoneCircle(set: Scenery) {
  for (const [i, [x, z]] of stones.entries()) {
    const h = 2.4 + (i % 3) * 0.6;
    set.frame.makeRotationY(Math.atan2(-x, 63 - z)).setPosition(x, 0, z);
    set.put(block, moonRock, 0, h * 0.5, 0, 1.21, h, 0.99);
    set.put(block, bronze, 0, h - 0.17, 0, 1.33, 0.135, 1.13);
    set.put(pebble, snow, 0, h + 0.017, 0, 0.806, 0.22, 0.681);
    for (const side of [-1, 1]) {
      const rotation = side === 1 ? 0 : Math.PI;
      set.put(
        ring,
        gold,
        0,
        h - 0.97,
        side * 0.5,
        0.46,
        0.46,
        0.8,
        0,
        rotation,
      );
      set.put(
        star,
        moonGlow,
        0,
        h - 0.97,
        side * 0.533,
        0.327,
        0.41,
        0.3,
        0,
        rotation,
      );
      set.put(pebble, gold, 0, h - 1.639, side * 0.492, 0.062, 0.14, 0.06);
    }
  }
  set.frame.identity();
  const orbit = new T.TorusGeometry(1, 0.006, 5, 100);
  for (const r of [4.93, 5.2]) {
    set.put(orbit, gold, 0, 0.001, 63, r, r, 1, Math.PI / 2);
  }
  set.put(star, gold, 0, -0.009, 63, 2.66, 2.66, 0.17, -Math.PI / 2);
  set.put(rod, moonRock, 0, -0.046, 34, 1.879, 0.081, 1.879);
  set.put(orbit, gold, 0, 0.002, 34, 1.761, 1.761, 1, Math.PI / 2);
  set.put(star, gold, 0, -0.002, 34, 1.569, 1.569, 0.062, -Math.PI / 2);
}

function crystalGrove(set: Scenery) {
  const rand = randomSequence(18424);
  for (const [x, z, r] of crystals) {
    for (let i = 0; i < 8; i++) {
      const a = (tau * i) / 7;
      const tilt = i ? rand() * 0.59 + 0.16 : 0;
      const length = i ? r * (0.72 + rand() * 0.88) : r * 2.4;
      const width = r * (i ? 0.124 + rand() * 0.16 : 0.33);
      const offset = i ? r * 0.48 : 0;
      set.frame.makeRotationY(a).setPosition(x, 0, z);
      set.frame.multiply(new T.Matrix4().makeTranslation(0, -0.23, offset));
      set.frame.multiply(new T.Matrix4().makeRotationX(tilt));
      set.put(prism, frozenGlass, 0, length * 0.5, 0, width, length, width);
      set.put(
        point,
        i % 3 ? frozenGlass : moonGlow,
        0,
        length + width * 0.72,
        0,
        width,
        width * 1.44,
        width,
      );
      set.put(pebble, snow, 0, 0.23, 0.135, width * 1.54, 0.336, width * 1.56);
    }
  }
  set.frame.identity();
}

const pathBulbs = lamps.map(([x, z]) => new T.Vector3(x, 2.265, z));

function pathLights(set: Scenery) {
  for (const center of pathBulbs) {
    const { x, z } = center;
    set.put(pebble, snow, x, -0.003, z, 0.69, 0.218, 0.67);
    set.put(rod, moonRock, x, 0.28, z, 0.318, 0.68, 0.318);
    set.put(rod, bronze, x, 1.065, z, 0.103, 1.85, 0.103);
    for (const y of [0.61, 0.88, 1.78]) {
      set.put(rod, gold, x, y, z, 0.172, 0.084, 0.172);
    }
    lantern(set, x, center.y, z, 1.449);
    set.put(cone, snow, x, 2.875, z, 0.43, 0.24, 0.43);
    set.bulb(pebble, candle, x, 3.056, z, 0.079, 0.079, 0.079, center);
  }
}

function lights(root: T.Group, cabin: T.Group) {
  const centers = [...pathBulbs];
  const halos = [...pathBulbs];
  cabin.updateMatrix();
  const mill = new T.Matrix4().makeTranslation(millCentre.x, 0, millCentre.z);
  for (const door of [cabin.matrix, mill]) {
    for (const side of [-1, 1]) {
      const bulb = porchLamp(side);
      // The porch glow sits just in front of the glass.
      const halo = bulb.clone();
      halo.z += 0.21;
      centers.push(bulb.applyMatrix4(door));
      halos.push(halo.applyMatrix4(door));
    }
  }
  const geometry = lanternHalos(centers, halos);
  const glow = new T.PointsMaterial({
    map: mist,
    size: 5.2,
    color: 0xff9f40,
    vertexColors: true,
    transparent: true,
    blending: T.AdditiveBlending,
    opacity: 0.72,
    depthWrite: false,
  });
  root.add(new T.Points(geometry, glow));
  const puffs = new T.BufferAttribute(new Float32Array(14 * 3), 3);
  const smoke = new T.BufferGeometry();
  smoke.setAttribute("position", puffs);
  const steam = new T.Points(
    smoke,
    new T.PointsMaterial({
      size: 3.74,
      color: 0xfedbeb,
      map: mist,
      transparent: true,
      opacity: 0.129,
      depthWrite: false,
    }),
  );
  steam.position.set(-25.26, 8.53, 40.063);
  steam.frustumCulled = false;
  root.add(steam);
  return (time: number) => {
    glow.opacity = 0.71 + Math.sin(time * 2.4) * 0.059;
    for (let i = 0; i < puffs.count; i++) {
      const t = (time * 0.19 + i / puffs.count) % 1;
      puffs.setXYZ(
        i,
        t * (2.31 + Math.sin(i + time)),
        6.6 * t,
        0.49 * t * Math.cos(i + time),
      );
    }
    puffs.needsUpdate = true;
  };
}

function motes(root: T.Group) {
  const rand = randomSequence(331854);
  const origin: number[] = [];
  for (const route of roads) {
    for (const { x, z } of route) {
      origin.push(
        x + rand() * 3 - 1.5,
        0.15 + rand() * 0.52,
        z + rand() * 3 - 1.5,
      );
    }
  }
  const warm = origin.length / 3;
  for (const [x, z, r] of [
    [30, 42, 11],
    [-52, -25, 7],
    [0, 63, 6],
  ]) {
    for (let i = 0; i < 136; i++) {
      const radius = r * Math.sqrt(rand());
      origin.push(
        x + radius * Math.cos(i),
        0.24 + rand() * 1.56,
        z + radius * Math.sin(i),
      );
    }
  }
  const geometry = new T.BufferGeometry();
  const positions = new T.Float32BufferAttribute(origin, 3);
  const colors = new T.BufferAttribute(new Float32Array(origin.length), 3);
  geometry.setAttribute("position", positions);
  geometry.setAttribute("color", colors);
  const sparks = new T.PointsMaterial({
    size: 0.53,
    vertexColors: true,
    map: starMap,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
  root.add(new T.Points(geometry, sparks));
  return (time: number) => {
    for (let i = 0; i < positions.count; i++) {
      const phase = i * 0.971 + time;
      const pulse = Math.max(0, Math.sin(phase * 2.07)) ** 12 * 4.7;
      positions.setY(i, origin[3 * i + 1] + Math.sin(phase) * 0.118);
      if (i < warm) {
        colors.setXYZ(i, pulse, pulse * 0.55, pulse * 0.14);
      } else {
        colors.setXYZ(i, pulse * 0.27, pulse, pulse * 1.4);
      }
    }
    positions.needsUpdate = true;
    colors.needsUpdate = true;
  };
}

export function createEstate(
  clear: Parameters<typeof wildlife>[1],
  eye?: T.Vector3,
  service = new Journey(),
) {
  const root = new T.Group();
  root.name = "Долина";
  const land = terrain();
  root.add(land.chunks);
  const setWoodland = woodland(root);
  const setMeadow = meadow(root);
  const setPaving = meadowPaving(root);
  verge(root);
  const lodge = cottage(root);
  const { room, hearth } = apothecary(lodge.cabin);
  const train = viaduct(root);
  const station = platform();
  root.add(station.root);
  const stadium = createPitch();
  stadium.position.set(pitch.x, 0, pitch.z);
  root.add(stadium);
  const animals = wildlife(root, clear);
  const turn = windmill(root);
  const set = new Scenery();
  pathLights(set);
  forestWaymarks(set);
  stoneCircle(set);
  crystalGrove(set);
  const setLake = lake(root, set);
  const dock = landingStage();
  root.add(dock);
  const furniture = new T.Group();
  set.bake(furniture);
  for (const part of furniture.children) {
    part.castShadow = false;
  }
  root.add(furniture);
  const illuminate = lights(root, lodge.cabin);
  const sparkle = motes(root);
  function setSeason(season: Season) {
    land.setSeason(season);
    setWoodland(season);
    setMeadow(season);
    setPaving(season);
    setLake(season);
    dock.visible = season !== "winter";
    animals.setSeason(season);
    lodge.setSeason(season);
  }

  function update(time: number, dt: number, pos: T.Vector3) {
    lodge.slide(pos, dt);
    room.visible = pos.distanceTo(lodge.cabin.position) < 14.67;
    if (room.visible) {
      hearth.update(time, dt);
    }
    setLake.update(time, pos);
    animals(time, dt, pos);
    turn(time, dt, pos, eye);
    train(time, service);
    station.update(time, service.opening, service.docked);
  }
  // These effects depend only on absolute time. Resume at the right phase
  // even when the entire valley has been out of view for several minutes.
  function prepare(time: number) {
    illuminate(time);
    sparkle(time);
  }
  update(0, 0, new T.Vector3());
  return { root, update, prepare, hearth, setSeason };
}
