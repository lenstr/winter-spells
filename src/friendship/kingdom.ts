import * as T from "three";
import { shadow, vec } from "../art";
import { distance } from "../land";
import { moonCavern } from "./cavern";
import { pearlVillage, villageBlocks } from "./village";
import { beasts } from "./battle";
import { passageWidth } from "./rescue";
import {
  basinRadius,
  acrossWall,
  mosaicX,
  mosaicZ,
  royalFamily,
  sentries,
  palaceBlocks,
  swimObstacles,
  throne,
  type Member,
  type Wall,
} from "./kingdomPlan";
import { merfolk } from "./merfolk";
import { mermaidSwim } from "./mermaidSwim";
import { pearlGuard } from "./pearlGuards";
import { footing, type Passage } from "./palacePassage";
import { lakeFloor, sandLevel } from "./lakeFloor";
import { lakeStreets } from "./lakeStreets";
import {
  cottageAt,
  cottageHalfDepth,
  cottageHalfWidth,
  openCottages,
} from "./cottagePlan";
import { wingMagic } from "./wingMagic";
import { royalDoors } from "./royalDoors";
import { palaceMosaics } from "./mosaics";
import { pearlPalace } from "./palace";
import { coralReef } from "./reef";
import { shoals } from "./shoals";
import { palacePatrol } from "./watchArt";
import { sharedWall } from "./wingPlan";

export const structures = [...palaceBlocks, ...villageBlocks];
export const swimLevel = -4.5;
export const underIce = 3;

export function reefCameraBlocked(eye: T.Vector3, doors: readonly Wall[]) {
  if (eye.z < -39.5 && Math.abs(eye.x) < 12) {
    return (
      eye.y < sandLevel + 0.18 ||
      eye.y > -1.5 ||
      eye.z < -74.8 ||
      Math.abs(eye.x) > passageWidth(eye.z)
    );
  }
  if (
    eye.y < lakeFloor(eye) + 0.18 ||
    (eye.y > -6.17 && cottageAt(eye)) ||
    eye.y > -1.5 ||
    Math.hypot(eye.x, eye.z) > basinRadius + 2.35
  ) {
    return true;
  }
  return (
    acrossWall(eye, eye, 0.22) ||
    acrossWall(eye, eye, 0.22, doors) ||
    structures.some((block) => distance(block, eye) < block.radius + 0.22)
  );
}

function lightWater(root: T.Group) {
  const sky = new T.HemisphereLight(0xc8faff, 0x557ec8, 1.56);
  const shafts = new T.DirectionalLight(0xbdefff, 1.98);
  shafts.position.set(6, 12, 4);
  const rim = new T.DirectionalLight(0x5bddff, 2.2);
  rim.position.set(-6, 4, -9);
  const throneLight = new T.PointLight(0xffcb93, 18, 9);
  throneLight.position.set(0, -2.1, throne.z + 2.65);
  const lantern = new T.PointLight(0xffcc98, 9, 8);
  lantern.position.set(0, -2.7, 1.2);
  root.add(sky, shafts, rim, throneLight, lantern);
}

export function kingdom(root: T.Group, passage: Passage) {
  const reef = coralReef();
  const cave = moonCavern();
  const arena = beasts(root);
  root.add(reef.root, pearlPalace(), pearlVillage(), lakeStreets(), cave.root);
  lightWater(root);
  const drift = shoals(root);
  const doors = royalDoors(root, passage);
  const patrol = passage.watch && palacePatrol(root, passage.watch);
  const mosaics = palaceMosaics(root);
  const playWing = wingMagic(root);
  const feet = shadow(1.47, 1, 0.79);
  root.add(feet);
  const residents = royalFamily.map((member, index) => {
    const puppet = merfolk(index);
    const { x, z } = member.position;
    const king = member.position === throne;
    puppet.root.position.set(x, king ? swimLevel : sandLevel + 2.26, z);
    puppet.root.name = member.name;
    puppet.root.rotation.y = king ? Math.PI : Math.atan2(x, z - 25);
    root.add(puppet.root);
    const swim = king ? undefined : mermaidSwim(index, member.position, puppet);
    return {
      member: king ? member : { ...member, position: puppet.root.position },
      puppet,
      swim,
    };
  });
  const guards = sentries.map((member) => {
    const { x, z } = member.position;
    const puppet = pearlGuard(Math.sign(x));
    puppet.root.name = member.name;
    puppet.root.position.set(x, swimLevel, z);
    root.add(puppet.root);
    return { member, puppet };
  });
  const cast = [...residents, ...guards];
  const members = cast.map(({ member }) => member);
  const obstacles = swimObstacles([...structures, ...reef.rocks], members);
  let lastTime = 0;
  function animate(t: number, swimmer: T.Vector3, talking?: Member) {
    const dt = T.MathUtils.clamp(t - lastTime, 0, 0.1);
    lastTime = t;
    reef.update(t);
    drift(t);
    doors(t);
    patrol?.(t, swimmer);
    mosaics.update(dt);
    playWing(t, swimmer);
    const ground = lakeFloor(swimmer);
    const lift = swimmer.y - ground;
    feet.visible = !talking && lift < 1.65;
    if (feet.visible) {
      feet.position.set(swimmer.x, ground + 0.016, swimmer.z);
      feet.material.opacity =
        0.79 * (1 - T.MathUtils.smoothstep(lift, 0, 1.65));
    }
    for (const { member, puppet, swim } of residents) {
      if (swim) {
        swim(t, dt, swimmer, talking === member);
      } else {
        puppet.update(t, talking === member);
      }
    }
    for (const { member, puppet } of guards) {
      puppet.update(t, passage.portals[0].amount, talking === member);
    }
  }

  function portrait(
    camera: T.PerspectiveCamera,
    member: Member,
    seconds: number,
  ) {
    const { puppet } = cast.find((entry) => entry.member === member)!;
    const { rotation, position } = puppet.root;
    const height = member.position === throne ? 1.0 : 0.91;
    const facing = sentries.includes(member)
      ? Math.PI - Math.sign(position.x) * 0.4
      : rotation.y;
    const yaw = facing + 0.12 * Math.cos(0.55 * seconds);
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
  return { animate, portrait, cave, arena, members, obstacles, mosaics };
}

export function swimCamera(camera: T.PerspectiveCamera, passage: Passage) {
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
    const interior = footing(swimmer);
    const ground = lakeFloor(swimmer);
    const lift = T.MathUtils.smoothstep(swimmer.y - ground, 0, 1.85);
    const forward = T.MathUtils.smoothstep(Math.cos(yaw), 0.74, 0.98);
    const street =
      forward *
      T.MathUtils.smoothstep(swimmer.z, 11, 20) *
      (1 - T.MathUtils.smoothstep(Math.abs(swimmer.x), 3, 10));
    const pitch = T.MathUtils.clamp(
      tilt * 0.75 - 0.057 + 0.19 * street,
      -0.56,
      0.36,
    );
    // Narrow the shoulder offset before the camera reaches the lintel.
    let house = 0;
    for (const home of openCottages) {
      const gap = Math.max(
        Math.abs(swimmer.x - home.x) - cottageHalfWidth,
        Math.abs(swimmer.z - home.z) - cottageHalfDepth,
      );
      house = Math.max(house, 1 - T.MathUtils.smoothstep(gap, 0.1, 2.45));
    }
    const audience =
      hall *
      forward *
      (1 - T.MathUtils.smoothstep(Math.abs(swimmer.x), 0.3, 1.8));
    const arm = T.MathUtils.lerp(range, 2.77, audience) * Math.cos(pitch);
    const wide = T.MathUtils.smoothstep(camera.aspect, 0.56, 1.3);
    const wing =
      forward *
      interior *
      (1 -
        T.MathUtils.smoothstep(
          Math.hypot(Math.abs(swimmer.x) - mosaicX, swimmer.z - mosaicZ),
          1.8,
          3.75,
        ));
    // Bring the lens between the gallery walls before it has to swing
    // overhead. Both the instrument and the floor star should be in frame.
    const centered = Math.sign(swimmer.x) * mosaicX - swimmer.x;
    const shoulder = T.MathUtils.lerp(
      T.MathUtils.lerp(0.82 + 0.78 * wide, 0.66, house) + 0.22 * hall,
      centered + 0.36 - arm * Math.sin(yaw),
      wing,
    );
    // Keep the lens over the runner through the narrow shell doors. A
    // full shoulder offset would catch the next pier and show only the hat.
    const corridor =
      interior *
      T.MathUtils.smoothstep(
        Math.abs(swimmer.x),
        sharedWall - 0.58,
        sharedWall + 0.74,
      ) *
      T.MathUtils.smoothstep(swimmer.z, -19, -16.5);
    const side = T.MathUtils.lerp(shoulder, 0.27, corridor);
    pivot.copy(swimmer);
    pivot.y += T.MathUtils.lerp(1.55, 1.17, lift);
    target
      .set(
        arm * Math.sin(yaw) + side * Math.cos(yaw),
        1.19 + hall * 0.79 - lift * 0.58 - range * Math.sin(pitch),
        arm * Math.cos(yaw) - side * Math.sin(yaw),
      )
      .add(pivot);
    const ceiling = ground + 4.04;
    target.y = T.MathUtils.clamp(target.y, ground + 0.65, ceiling);
    let allowed = 1;
    for (let i = 1; i <= 32; i++) {
      sample.lerpVectors(pivot, target, i / 32);
      if (reefCameraBlocked(sample, passage.doors)) {
        allowed = (i - 1) / 32;
        break;
      }
    }
    reach = Math.min(allowed, T.MathUtils.damp(reach, allowed, 8, dt));
    camera.position.lerpVectors(pivot, target, reach);
    // Close to a column, look down over the hat instead of through it.
    const near = 1 - T.MathUtils.smoothstep(reach * range, 0, 3.39);
    camera.position.y = T.MathUtils.lerp(camera.position.y, ceiling, near);
    const look = T.MathUtils.lerp(
      pitch -
        0.09 * audience -
        0.11 * interior -
        0.08 * (1 - interior) * (1 - street),
      -1.32,
      near,
    );
    camera.rotation.set(
      look,
      yaw +
        T.MathUtils.lerp(
          side * (0.039 + hall * 0.058 + audience * 0.121),
          0.037,
          wing,
        ),
      0,
      "YXZ",
    );
  };
}
