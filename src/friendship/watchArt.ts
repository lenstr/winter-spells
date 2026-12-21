import * as T from "three";
import { group, ball, block, ring, star, lit, bake } from "../rooms/workshop";
import { distance } from "../land";
import { merfolk } from "./merfolk";
import { pearlGuard } from "./pearlGuards";
import { floorLevel } from "./palacePassage";
import {
  gazeHalfAngle,
  gazeReach,
  type PalaceWatch,
  type Warden,
} from "./palaceWatch";
import {
  divider,
  innerBaffle,
  outerBaffle,
  shoreWall,
  wingAxis,
} from "./wingPlan";

// A cone on the marble shows which way a guard is looking even when
// the third-person camera rises over the player in a tight corner.
function searchLight(root: T.Group, guard: Warden) {
  const edgeCount = 28;
  const geometry = new T.BufferGeometry();
  const points = new T.BufferAttribute(
    new Float32Array((edgeCount + 2) * 3),
    3,
  );
  geometry.setAttribute("position", points);
  const indices: number[] = [];
  for (let i = 1; i <= edgeCount; i++) {
    indices.push(0, i, i + 1);
  }
  geometry.setIndex(indices);
  const light = new T.MeshBasicMaterial({
    transparent: true,
    color: 0xff4631,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
  });
  const cone = new T.Mesh(geometry, light);
  cone.position.y = floorLevel + 0.02;
  cone.frustumCulled = false;
  root.add(cone);

  const beacon = group(root);
  const lamp = lit(0xff4539, 2);
  ring(beacon, lamp, 0, 0, 0, 0.27, 0.032, true, 16);
  ball(beacon, lamp, 0, 0, 0, 0.125);
  const alert = group(root);
  block(alert, lamp, 0, 0.26, 0, 0.12, 0.41, 0.12);
  ball(alert, lamp, 0, -0.13, 0, 0.087);

  return (time: number, active: boolean) => {
    const { x, z } = guard.position;
    const facing = guard.facing;
    const pulse = 0.5 + 0.5 * Math.sin(time * (guard.alert ? 15 : 4));
    beacon.position.set(x, floorLevel + 3.46 + pulse * 0.058, z);
    lamp.color.setHex(active ? 0xff352a : 0x5fffff).multiplyScalar(1.7 + pulse);
    alert.visible = guard.alert;
    alert.position.set(x, beacon.position.y + 0.38, z);
    cone.visible = active;
    if (!active) {
      return;
    }
    light.opacity = (guard.alert ? 0.52 : 0.27) + 0.13 * pulse;
    points.setXYZ(0, x, 0, z);
    // Clip the light to the lane. The guard cannot see through a corner.
    for (let i = 0; i <= edgeCount; i++) {
      const angle = facing + gazeHalfAngle * ((2 * i) / edgeCount - 1);
      const dx = Math.sin(angle);
      const dz = Math.cos(angle);
      const limitX =
        guard.side * (dx * guard.side > 0 ? shoreWall - 0.32 : divider + 0.32);
      const limitZ = dz > 0 ? outerBaffle - 0.28 : innerBaffle + 0.28;
      const reach = Math.min(
        gazeReach,
        dx ? (limitX - x) / dx : Infinity,
        dz ? (limitZ - z) / dz : Infinity,
      );
      points.setXYZ(i + 1, x + dx * reach, 0, z + dz * reach);
    }
    points.needsUpdate = true;
  };
}

function starBeacon(root: T.Group, side: number) {
  const light = lit(side < 0 ? 0x5affea : 0xff95bc, 1.8);
  const crest = group(root, side * wingAxis, floorLevel + 0.38, -19.19);
  ring(crest, light, 0, 0, 0, 0.48, 0.031);
  star(crest, light, 0, 0, 0, 0.39);
  bake(crest);
  return (time: number, lit: boolean) => {
    crest.position.y =
      floorLevel + (lit ? 3.04 : 0.76) + 0.14 * Math.sin(time * 2.35);
    crest.rotation.y = 0.57 * Math.sin(time * 1.38);
    crest.scale.setScalar(lit ? 0.49 : 1);
  };
}

export function palacePatrol(root: T.Group, watch: PalaceWatch) {
  const wards = watch.guards.map((guard) => {
    const patrol = group(root);
    const soldier = pearlGuard(guard.side);
    soldier.root.scale.setScalar(0.82);
    patrol.add(soldier.root);
    const lantern = searchLight(patrol, guard);
    const beacon = starBeacon(root, guard.side);
    // Civilian attendants circle above the floor in front of the side
    // exhibits and wave when a visitor enters the library or treasury.
    const attendant = merfolk(guard.side < 0 ? 1 : 2);
    attendant.root.scale.setScalar(0.81);
    root.add(attendant.root);
    return (t: number, visitor: T.Vector3) => {
      const { x, z } = guard.position;
      const lit = watch.isLit(guard.side);
      beacon(t, lit);
      patrol.visible = distance(visitor, guard.position) < 21;
      if (patrol.visible) {
        soldier.root.position.set(
          x,
          floorLevel + 1.85 + 0.11 * Math.sin(t * 3.1),
          z,
        );
        soldier.root.rotation.y = guard.facing;
        soldier.root.rotation.x = guard.alert ? 0.31 : 0.11;
        soldier.update(t, guard.alert ? 0 : 1, false);
        lantern(t, !lit && !guard.resting);
      }
      const phase = t * 0.72 + guard.side;
      const { position, rotation } = attendant.root;
      position.set(
        guard.side * (12.28 + 2.35 * Math.cos(phase)),
        floorLevel + 3.43 + 0.16 * Math.sin(phase * 2),
        3.49 + 0.57 * Math.sin(phase),
      );
      const gap = distance(position, visitor);
      attendant.root.visible = gap < 20;
      if (attendant.root.visible) {
        rotation.y = Math.atan2(
          guard.side * Math.sin(phase) * 2.35,
          -Math.cos(phase) * 0.57,
        );
        attendant.update(t, false, {
          pace: 0.69,
          bank: guard.side * 0.11,
          wave: gap < 3 ? 1 : 0,
        });
      }
    };
  });
  return (time: number, visitor: T.Vector3) => {
    for (const draw of wards) {
      draw(time, visitor);
    }
  };
}
