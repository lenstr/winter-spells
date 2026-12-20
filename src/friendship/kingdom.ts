import * as T from "three";
import { vec } from "../art";
import { distance } from "../land";
import { moonCavern } from "./cavern";
import { pearlVillage, villageBlocks } from "./village";
import { beasts } from "./battle";
import { passageWidth } from "./rescue";
import {
  basinRadius,
  court,
  palaceBlocks,
  throne,
  type Member,
} from "./kingdomPlan";
import { merfolk } from "./merfolk";
import { pearlPalace } from "./palace";
import { coralReef } from "./reef";
import { shoals } from "./shoals";

export const structures = [...palaceBlocks, ...villageBlocks];
export const swimLevel = -4.5;
export const underIce = 3;

export function reefCameraBlocked(eye: T.Vector3) {
  if (eye.z < -39.5 && Math.abs(eye.x) < 12) {
    return (
      eye.y < -5.9 ||
      eye.y > -1.5 ||
      eye.z < -74.8 ||
      Math.abs(eye.x) > passageWidth(eye.z)
    );
  }
  if (
    eye.y < -5.9 ||
    eye.y > -1.5 ||
    Math.hypot(eye.x, eye.z) > basinRadius + 2.35
  ) {
    return true;
  }
  return structures.some((block) => distance(block, eye) < block.radius + 0.22);
}

function lightWater(root: T.Group) {
  const sky = new T.HemisphereLight(0xc8faff, 0x557ec8, 1.56);
  const shafts = new T.DirectionalLight(0xbdefff, 1.98);
  shafts.position.set(6, 12, 4);
  const rim = new T.DirectionalLight(0x5bddff, 2.2);
  rim.position.set(-6, 4, -9);
  const throneLight = new T.PointLight(0xffcb93, 18, 9);
  throneLight.position.set(0, -2.1, 0.2);
  root.add(sky, shafts, rim, throneLight);
}

export function kingdom(root: T.Group) {
  const reef = coralReef();
  const cave = moonCavern();
  const arena = beasts(root);
  root.add(reef.root, pearlPalace(), pearlVillage(), cave.root);
  lightWater(root);
  const drift = shoals(root);
  const residents = court.map((member, index) => {
    const puppet = merfolk(index);
    const { x, z } = member.position;
    puppet.root.position.set(x, swimLevel, z);
    puppet.root.name = member.name;
    const rest = member.position === throne ? Math.PI : Math.atan2(x, z - 25);
    puppet.root.rotation.y = rest;
    root.add(puppet.root);
    return { member, puppet, rest };
  });
  let lastTime = 0;
  function animate(t: number, swimmer: T.Vector3, talking?: Member) {
    const dt = T.MathUtils.clamp(t - lastTime, 0, 0.1);
    lastTime = t;
    reef.update(t);
    drift(t);
    for (const { member, puppet, rest } of residents) {
      const { position, rotation } = puppet.root;
      const greeting = talking === member;
      const turn =
        distance(position, swimmer) < 6.2 && member.position !== throne;
      const target = turn
        ? Math.atan2(position.x - swimmer.x, position.z - swimmer.z)
        : rest;
      const angle = target - rotation.y;
      rotation.y +=
        Math.atan2(Math.sin(angle), Math.cos(angle)) * (1 - Math.exp(-7 * dt));
      puppet.update(t, greeting);
    }
  }

  function portrait(
    camera: T.PerspectiveCamera,
    member: Member,
    seconds: number,
  ) {
    const { puppet } = residents.find((entry) => entry.member === member)!;
    const { rotation, position } = puppet.root;
    const height = member.position === throne ? 1.0 : 0.91;
    const yaw = rotation.y + 0.12 * Math.cos(0.55 * seconds);
    const narrow = camera.aspect < 0.92;
    const frameHeight = narrow ? 3.05 : 2.55;
    const radius =
      frameHeight / (2 * Math.tan(T.MathUtils.degToRad(camera.fov * 0.5))) +
      0.27;
    camera.position.set(
      position.x - radius * Math.sin(yaw),
      position.y + height + 0.08,
      position.z - radius * Math.cos(yaw),
    );
    camera.lookAt(
      position.x,
      position.y + height - frameHeight * (narrow ? 0.21 : 0.17),
      position.z,
    );
  }
  return { animate, portrait, cave, arena };
}

export function swimCamera(camera: T.PerspectiveCamera) {
  const pivot = vec();
  const target = vec();
  const sample = vec();
  let reach = 1;
  return (
    dt: number,
    swimmer: T.Vector3,
    yaw: number,
    tilt: number,
    range: number,
  ) => {
    const hall = 1 - T.MathUtils.smoothstep(distance(swimmer, throne), 3.5, 9);
    const pitch = T.MathUtils.clamp(tilt * 0.75 - 0.057, -0.56, 0.36);
    const forward = T.MathUtils.smoothstep(Math.cos(yaw), 0.74, 0.98);
    const audience =
      hall *
      forward *
      (1 - T.MathUtils.smoothstep(Math.abs(swimmer.x), 0.3, 1.8));
    const arm = T.MathUtils.lerp(range, 2.77, audience) * Math.cos(pitch);
    const wide = T.MathUtils.smoothstep(camera.aspect, 0.56, 1.3);
    const side = T.MathUtils.lerp(0.82, 1.6, wide) + 0.22 * hall;
    pivot.copy(swimmer);
    pivot.y += 1.17;
    target
      .set(
        arm * Math.sin(yaw) + side * Math.cos(yaw),
        0.61 + hall * 0.79 - range * Math.sin(pitch),
        arm * Math.cos(yaw) - side * Math.sin(yaw),
      )
      .add(pivot);
    const arcade =
      1 - T.MathUtils.smoothstep(Math.hypot(target.x, target.z), 11, 15);
    const ceiling = T.MathUtils.lerp(-1.56, -2.62, arcade);
    target.y = T.MathUtils.clamp(target.y, -5.75, ceiling);
    let allowed = 1;
    for (let i = 1; i <= 32; i++) {
      sample.lerpVectors(pivot, target, i / 32);
      if (reefCameraBlocked(sample)) {
        allowed = (i - 1) / 32;
        break;
      }
    }
    reach = Math.min(allowed, T.MathUtils.damp(reach, allowed, 8, dt));
    camera.position.lerpVectors(pivot, target, reach);
    // Close to a column, look down over the hat instead of through it.
    const near = 1 - T.MathUtils.smoothstep(reach * range, 0, 3.39);
    camera.position.y = T.MathUtils.lerp(camera.position.y, ceiling, near);
    const look = T.MathUtils.lerp(pitch - 0.09 * audience, -1.32, near);
    camera.rotation.set(
      look,
      yaw + side * (0.039 + hall * 0.058 + audience * 0.121),
      0,
      "YXZ",
    );
  };
}
