import * as T from "three";
import { Scenery, cube, gold, lit, pebble, rod, star, vec } from "./art";
import { goals, pitch } from "./pitchPlan";
import { pitchTurf } from "./pitchTurf";
import { spectatorStands } from "./pitchDecor";

// Inner edge is 2.25 metres from the centre. Set both thin bands into
// the rim, so the opening reads against the sky as well as against grass.
const rim = new T.TorusGeometry(2.4, 0.15, 10, 64);
const piping = new T.TorusGeometry(2.4, 0.034, 5, 64);
const trim = new T.TorusGeometry(2.6, 0.035, 5, 64);
const brass = new T.MeshStandardMaterial({
  color: 0xffc448,
  emissive: 0x84400e,
  metalness: 0.53,
  roughness: 0.26,
});
const enamel = new T.MeshStandardMaterial({
  color: 0x19324e,
  metalness: 0.27,
  roughness: 0.39,
});
const bright = lit(0xffbf55, 2.24);
const foot = new T.CylinderGeometry(0.21, 0.41, 0.68, 12);
const socket = new T.CylinderGeometry(0.41, 0.19, 0.38, 12);

function goal(set: Scenery, height: number) {
  const length = height - 2.25;
  set.put(rod, enamel, 0, length / 2, 0, 0.16, length, 0.16);
  set.put(foot, brass, 0, 0.34, 0);
  set.put(rod, enamel, 0, 0.094, 0, 0.44, 0.188, 0.44);
  set.put(socket, brass, 0, length - 0.37, 0);
  for (const y of [0.23, 0.7, 0.84, length - 0.72, length - 0.57]) {
    set.put(rod, brass, 0, y, 0, 0.192, 0.075, 0.192);
  }
  for (const sign of [-1, 1]) {
    set.put(
      cube,
      brass,
      sign * 0.15,
      length / 2,
      0,
      0.04,
      length - 0.54,
      0.048,
    );
    set.put(piping, bright, sign * 0.144, height, 0, 1, 1, 1, 0, Math.PI / 2);
    set.beam(
      vec(0, length - 0.85, 0),
      vec(0, length - 0.12, sign * 1.12),
      0.048,
      brass,
    );
  }
  set.put(rim, brass, 0, height, 0, 1, 1, 1, 0, Math.PI / 2);
  set.put(trim, gold, 0, height, 0, 1, 1, 1, 0, Math.PI / 2);
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    const y = height + 2.49 * Math.cos(a);
    const z = 2.49 * Math.sin(a);
    set.put(pebble, brass, 0, y, z, 0.158, 0.15, 0.15);
    if (i % 4 === 0) {
      const size = i === 0 ? 0.37 : 0.25;
      set.put(star, bright, 0, y, z, size, size, 1, 0, Math.PI / 2);
    }
  }
}

export function createPitch() {
  const root = new T.Group();
  root.name = "Квиддич";
  root.add(pitchTurf());
  const set = new Scenery();
  for (const point of goals) {
    set.frame.makeTranslation(point.x - pitch.x, 0, point.z - pitch.z);
    goal(set, point.y);
  }
  set.frame.identity();
  spectatorStands(set);
  set.bake(root);
  return root;
}
