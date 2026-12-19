import { Group, InstancedMesh, MathUtils, Matrix4, Vector3 } from "three";
import { shadow } from "./art";
import { bone } from "./character/model";
import { legs, plumeTail, trunk } from "./steed/body";
import { crown } from "./steed/face";
import { frost, twilight } from "./steed/plumage";
import { wake } from "./steed/trail";
import { wings } from "./steed/wings";

export function createSteed(second = false) {
  const dyes = second ? twilight : frost;
  const root = new Group();
  root.name = second ? "Грифон второго игрока" : "Иней";
  root.userData.mobile = true;
  const body = bone(root, [0, 0, 0]);
  const seat = trunk(body, dyes);
  const limbs = legs(body, dyes);
  const { dock, locks } = plumeTail(body, dyes);
  const { neck, head, blink } = crown(body, dyes);
  const feathers = wings(body, dyes);
  const trails = feathers.map(({ wing }) => wake(root, wing, dyes));
  const contact = shadow(3.21, 4.23, 0.83);
  contact.position.y = 0.021;
  root.add(contact);
  const hoofShade = new InstancedMesh(
    contact.geometry,
    contact.material.clone(),
    4,
  );
  const print = new Matrix4().makeRotationX(-Math.PI / 2);
  print.scale(new Vector3(0.85, 0.98, 1));
  for (const [i, { side, front }] of limbs.entries()) {
    print.setPosition(side * 0.194, 0.019, front ? -0.736 : 0.666);
    hoofShade.setMatrixAt(i, print);
  }
  root.add(hoofShade);
  let previous = 0;
  let phase = 0;
  let downstroke = 0;

  function update(time: number, airborne: number, speed: number, bank: number) {
    const dt = MathUtils.clamp(time - previous, 0, 0.1);
    previous = time;
    phase += dt * (5.32 - 1.12 * speed);
    const flight = MathUtils.smootherstep(airborne, 0, 1);
    const glide =
      speed * MathUtils.smoothstep(Math.sin(time * 1.09), -0.3, 0.82);
    const power = 1 - glide * 0.87;
    downstroke = flight * power * Math.pow(Math.max(0, -Math.cos(phase)), 3);
    const idleTime = time + (second ? 1.17 : 0);
    const breath = Math.sin(idleTime * 2.34);
    const lift = -Math.sin(phase - 0.6) * power;
    const look = Math.sin(idleTime * 0.83);
    const idle = 1 - flight;
    contact.material.opacity =
      0.83 * (1 - MathUtils.smoothstep(airborne, 0, 0.042));
    hoofShade.material.opacity = contact.material.opacity;
    contact.visible = hoofShade.visible = contact.material.opacity > 0;
    body.position.y = flight * (0.057 * lift + 0.046 * look);
    body.rotation.x = flight * (0.032 * lift - speed * 0.066);
    for (const { beat } of feathers) {
      beat(time, phase, flight, power, bank);
    }
    for (const { hip, knee, front, side } of limbs) {
      const sway = Math.sin(phase * 0.54 + side * 0.82);
      hip.rotation.x = flight * ((front ? 0.51 : -0.614) + sway * 0.08);
      knee.rotation.x = flight * ((front ? -2.54 : -0.821) + sway * 0.061);
      hip.rotation.z = side * flight * 0.053;
    }
    neck.rotation.x = 0.038 * breath - flight * (0.32 + 0.219 * speed);
    neck.rotation.y =
      idle * (0.173 * look + 0.102 * Math.cos(time * 1.74)) + 0.21 * bank;
    head.rotation.x =
      -neck.rotation.x * 0.84 + idle * 0.079 * Math.cos(time * 1.35);
    head.rotation.y = 0.095 * bank + 0.11 * idle * look;
    head.rotation.z = 0.112 * idle * Math.sin(time * 1.54);
    blink.scale.y = Math.min(
      1,
      Math.abs((idleTime % 3.77) - 2.15) * 11 + 0.036,
    );
    dock.rotation.x =
      0.963 * idle + flight * (0.211 - 0.137 * speed + 0.077 * lift);
    dock.rotation.y = 0.175 * Math.sin(time * 2.42) + bank * 0.31;
    dock.rotation.z = 0.152 * breath;
    locks.morphTargetInfluences![0] =
      0.41 + 0.39 * Math.sin(time * 2.42 - 1.72);
    for (const trail of trails) {
      trail(time, speed * flight);
    }
  }
  update(0, 0, 0, 0);
  return {
    root,
    seat,
    update,
    get downstroke() {
      return downstroke;
    },
  };
}
