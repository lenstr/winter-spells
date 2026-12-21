import * as T from "three";
import { mist, tau } from "../art";
import { innerGateZ, mosaicAt, mosaicX, mosaicZ } from "./kingdomPlan";
import { floorLevel } from "./palacePassage";
import { butterflyFish } from "./shoals";

const { smoothstep } = T.MathUtils;
type Spell = NonNullable<ReturnType<typeof mosaicAt>>;

function musicNotes(root: T.Group) {
  const count = 42;
  const shape = new T.BufferGeometry();
  const positions = new T.BufferAttribute(new Float32Array(count * 3), 3);
  shape.setAttribute("position", positions);
  const notes = new T.Points(
    shape,
    new T.PointsMaterial({
      color: 0xffc465,
      map: mist,
      size: 0.53,
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    }),
  );
  notes.frustumCulled = false;
  root.add(notes);
  return (elapsed: number) => {
    // Little comets leave the harp with each note of the arpeggio.
    for (let i = 0; i < count; i++) {
      const note = Math.floor(i / 7);
      const strand = i % 7;
      const flight = (elapsed - note * 0.26 - strand * 0.043) / 2.4;
      const start = [-0.86, -0.472, -0.08, 0.7, 0.5, -0.08][note];
      const swirl = flight * tau;
      const x = start + Math.sin(swirl) * 0.69;
      const y = -4.11 + 1.65 * Math.sin(Math.PI * flight) + 0.13 * note;
      const z = innerGateZ + 0.64 + 4.26 * flight;
      positions.setXYZ(i, -mosaicX + x, y, z);
      if (flight < 0 || flight > 1) {
        positions.setY(i, -20);
      }
    }
    positions.needsUpdate = true;
  };
}

function dancingFish(root: T.Group) {
  const shoal = new T.InstancedMesh(
    butterflyFish(),
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.28 }),
    9,
  );
  for (let i = 0; i < shoal.count; i++) {
    shoal.setColorAt(
      i,
      new T.Color([0xffe791, 0x7affff, 0xff92f0][i % 3]).multiplyScalar(1.48),
    );
  }
  shoal.frustumCulled = false;
  root.add(shoal);
  const fish = new T.Object3D();
  return (elapsed: number) => {
    for (let i = 0; i < shoal.count; i++) {
      const phase = elapsed - i * 0.14;
      const a = 1.92 * phase - Math.PI / 2;
      const arc = 1.39 + 0.14 * Math.sin(i * 2.6);
      const size =
        smoothstep(phase, 0, 0.47) * (1 - smoothstep(phase, 3.35, 3.85));
      fish.position.set(
        mosaicX + arc * Math.cos(a),
        -4.56 + 0.69 * Math.sin(2 * a + i * 1.32) + size * 0.92,
        -1.32 + 2.07 * Math.sin(a),
      );
      fish.rotation.set(
        0,
        Math.atan2(-2.07 * Math.cos(a), -arc * Math.sin(a)) +
          0.19 * Math.cos(phase * 11),
        0.25 * Math.cos(2 * a + i * 1.32),
      );
      fish.scale.setScalar(
        Math.max(0.001, size) * (0.46 + 0.09 * Math.cos(i * 3)),
      );
      fish.updateMatrix();
      shoal.setMatrixAt(i, fish.matrix);
    }
    shoal.instanceMatrix.needsUpdate = true;
  };
}

export function palaceMosaics(root: T.Group) {
  const halo = new T.Mesh(
    new T.RingGeometry(1.53, 1.76, 48),
    new T.MeshBasicMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  halo.rotation.x = -Math.PI / 2;
  root.add(halo);
  const harp = new T.Group();
  const coral = new T.Group();
  root.add(harp, coral);
  const sparkle = musicNotes(harp);
  const swirl = dancingFish(coral);
  let current: Spell | undefined;
  let elapsed = 0;
  function update(dt: number) {
    elapsed += dt;
    if (elapsed > (current === "harp" ? 4.1 : 5)) {
      current = undefined;
    }
    harp.visible = current === "harp";
    coral.visible = current === "coral";
    halo.visible = !!current;
    if (!current) {
      return;
    }
    halo.material.opacity = 0.52 + 0.4 * Math.cos(elapsed * tau);
    if (current === "harp") {
      sparkle(elapsed);
    } else {
      swirl(elapsed);
    }
  }
  update(0);
  return {
    update,
    reset() {
      current = undefined;
      update(0);
    },
    get active() {
      return current;
    },
    play(spell: Spell) {
      current = spell;
      elapsed = 0;
      const side = spell === "harp" ? -1 : 1;
      halo.position.set(side * mosaicX, floorLevel + 0.01, mosaicZ);
      halo.material.color.setHex(side < 0 ? 0xffac43 : 0x3affff);
      update(0);
    },
  };
}
