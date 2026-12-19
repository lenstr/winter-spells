import { Group, MathUtils } from "three";
import { arm, cloak, collar, leg } from "./character/costume";
import { foxRig } from "./character/fox";
import { bone } from "./character/model";
import { outfit, portrait } from "./character/portrait";

function blink(time: number) {
  const phase = time % 4.1;
  return Math.min(1, Math.abs(phase - 2.45) * 13 + 0.05);
}

function strideClock() {
  let previous = 0;
  let stride = 0;
  return (time: number, speed: number) => {
    const dt = MathUtils.clamp(time - previous, 0, 0.1);
    previous = time;
    stride += dt * (7.8 + speed * 7.8);
    return stride;
  };
}

// Estimate the contact of each sole from the thigh, shin and boot dimensions.
// In the stance phase the lowest boot sets the height of the whole rig.
function stepLeg(
  limb: ReturnType<typeof leg>,
  phase: number,
  speed: number,
  cast: number,
  side: number,
) {
  const flex = Math.max(0, side * Math.cos(phase));
  const thigh = speed * (0.786 * side * Math.sin(phase) + 0.382 * flex);
  const knee = -speed * (0.175 + flex * 1.245);
  const shin = thigh + knee;
  const splay = side * (0.063 + cast * 0.083);
  limb.hip.rotation.set(thigh, -side * 0.078, splay);
  limb.knee.rotation.x = knee;
  const edge = shin < 0 ? -0.184 : 0.095;
  const legLength = 0.251 * Math.cos(thigh) + 0.292 * Math.cos(shin);
  return legLength * Math.cos(splay) + edge * Math.sin(shin);
}

export function createWizard(variant = 0) {
  const root = new Group();
  const pelvis = bone(root, [0, 0.546, 0]);
  const waist = bone(pelvis, [0, 0, 0]);
  const torso = bone(waist, [0, -0.546, 0]);
  const lowerBody = bone(pelvis, [0, -0.546, 0]);
  const palette = outfit(variant);
  const { head, eyes } = portrait(torso, variant);
  const cape = cloak(torso, palette, variant);
  const ends = collar(torso, palette);
  const leftArm = arm(torso, -1, palette);
  const rightArm = arm(torso, 1, palette);
  const leftLeg = leg(lowerBody, -1, palette);
  const rightLeg = leg(lowerBody, 1, palette);
  const advance = strideClock();

  let previousStep = 0;
  function update(
    time: number,
    speed: number,
    cast: number,
    riding = false,
    wind = 0,
    bank = 0,
  ) {
    const idle = time + variant * 2.8;
    const breath = Math.sin(idle * 2.51);
    const phase = advance(time, speed);
    const step = Math.sin(phase);
    const lift = Math.sin(2 * phase - 1.1);
    const walk = step * speed;
    const left = stepLeg(leftLeg, phase, speed, cast, -1);
    const right = stepLeg(rightLeg, phase, speed, cast, 1);
    const flight = speed ** 3 * step ** 4;
    pelvis.position.y = Math.max(left, right) + 0.003 + flight * 0.071;
    torso.position.y = -0.546 + 0.009 * breath;
    waist.rotation.set(
      -0.177 * speed - cast * 0.042,
      0.126 * walk + 0.106 * cast,
      0.041 * walk,
    );
    head.rotation.set(
      0.13 * speed + 0.022 * breath + 0.106 * cast,
      0.091 * Math.sin(idle * 1.22) - 0.095 * walk - 0.166 * cast,
      0.027 * Math.sin(idle * 1.6) - 0.02 * walk,
    );
    eyes.scale.y = blink(idle);
    cape.rotation.set(
      -speed * (0.092 + 0.048 * lift),
      -0.092 * walk,
      0.076 * walk,
    );
    for (const [i, end] of ends.entries()) {
      end.rotation.x =
        -speed * (0.47 + 0.12 * Math.sin(phase + i)) +
        0.091 * Math.cos(idle * 2.5 + i);
      end.rotation.y = Math.sin(idle * 3.1 + i) * 0.129 + 0.145 * walk;
    }
    leftArm.shoulder.rotation.set(
      -0.124 + 0.649 * walk - cast * 0.389,
      0,
      -0.386 - 0.021 * breath - 0.324 * cast - speed * 0.138,
    );
    leftArm.elbow.rotation.x = 0.324 + 0.449 * speed;
    const pitch = MathUtils.lerp(
      0.241 - 0.514 * walk + 0.032 * breath,
      1.484,
      cast,
    );
    const bend = MathUtils.lerp(0.614 + speed * 0.289, 0.427, cast);
    rightArm.shoulder.rotation.set(pitch, -0.178, 0.49 - 0.34 * cast);
    rightArm.elbow.rotation.x = bend;
    rightArm.wrist.rotation.x = 0.424 + 0.09 * walk - pitch - bend;

    if (riding) {
      pelvis.position.y = 0.562 + breath * 0.012;
      for (const [limb, side] of [
        [leftLeg, -1],
        [rightLeg, 1],
      ] as const) {
        limb.hip.rotation.set(1.05, side * 0.13, side * 0.99);
        limb.knee.rotation.x = -1.24;
      }
      waist.rotation.x -= 0.19 + wind * 0.19;
      waist.rotation.z -= bank * 0.13;
      head.rotation.x += 0.18 + wind * 0.17;
      for (const sleeve of [leftArm, rightArm]) {
        sleeve.shoulder.rotation.x += 0.94;
        sleeve.elbow.rotation.x = 0.46;
      }
      cape.rotation.x -= 0.11 + wind * 0.14 + Math.sin(time * 7) * 0.07;
      for (const end of ends) {
        end.rotation.x -= 0.47 + wind * 0.31 + Math.sin(time * 9) * 0.12;
      }
    }

    // At each half-stride the supporting foot changes.
    const stepNumber = Math.floor(phase / Math.PI);
    const footfall = speed > 0.18 && stepNumber !== previousStep;
    previousStep = stepNumber;
    return footfall;
  }
  update(0, 0, 0);
  return { root, tip: rightArm.tip, update };
}

export function createFox() {
  const root = new Group();
  const body = bone(root, [0, 0, 0]);
  const { head, eyePivot, legs, tail } = foxRig(body);
  const advance = strideClock();
  function update(time: number, speed: number) {
    const phase = advance(time, speed) * 1.31;
    const watch = Math.sin(time * 1.65);
    body.position.y = 0.003 - 0.016 * speed * Math.sin(phase) ** 2;
    head.rotation.set(
      0.141 + 0.048 * watch - 0.098 * speed,
      0.181 * watch,
      0.097 * Math.cos(time * 1.98),
    );
    eyePivot.scale.y = blink(time + 0.7);
    tail.rotation.set(
      -0.082 + 0.123 * Math.sin(time * 4.66) + 0.165 * speed,
      0.404 * Math.sin(time * 4.186),
      -0.13,
    );
    for (const [i, paw] of legs.entries()) {
      const sign = i === 0 || i === 3 ? 1 : -1;
      paw.rotation.x = speed * 0.941 * sign * Math.sin(phase);
    }
  }
  update(0, 0);
  return { root, update };
}
