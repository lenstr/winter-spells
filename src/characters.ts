import { Group, MathUtils, Mesh, Quaternion, Vector3 } from "three";
import type { Profile } from "./character/profile";
import { Wardrobe } from "./character/wardrobe";
import type { Season } from "./calendar";
import { animateFabric } from "./character/fabric";
import { arm, cloak, collar, leg } from "./character/costume";
import { foxRig } from "./character/fox";
import { bone } from "./character/model";
import { strideClock, strokeClock } from "./character/motion";
import { outfit, portrait } from "./character/portrait";

function blink(time: number) {
  const phase = time % 4.1;
  return Math.min(1, Math.abs(phase - 2.45) * 13 + 0.05);
}

// Estimate the contact of each sole from the thigh, shin and boot dimensions.
// In the stance phase the lowest boot sets the height of the whole rig.
function stepLeg(
  limb: ReturnType<typeof leg>,
  phase: number,
  speed: number,
  cast: number,
  side: number,
  landing: number,
) {
  const flex = Math.max(0, side * Math.cos(phase));
  const swing = speed * (0.786 * side * Math.sin(phase) + 0.382 * flex);
  const bend = -speed * (0.175 + flex * 1.245);
  // Absorb the impact with both legs. Roll onto the toes only after
  // flexing the knees so that the boots stay planted during compression.
  const thigh = MathUtils.lerp(swing, 1.08, landing);
  const knee = MathUtils.lerp(bend, -1.08 - 0.62 * landing, landing);
  const shin = thigh + knee;
  const splay = side * (0.063 + cast * 0.083);
  limb.hip.rotation.set(thigh, -side * 0.078, splay);
  limb.knee.rotation.x = knee;
  const edge = shin < 0 ? -0.184 : 0.095;
  const legLength = 0.251 * Math.cos(thigh) + 0.292 * Math.cos(shin);
  return legLength * Math.cos(splay) + edge * Math.sin(shin);
}

function tuckLeg(
  limb: ReturnType<typeof leg>,
  thigh: number,
  knee: number,
  weight: number,
) {
  const hip = limb.hip.rotation;
  const shin = limb.knee.rotation;
  hip.x = MathUtils.lerp(hip.x, thigh, weight);
  shin.x = MathUtils.lerp(shin.x, knee, weight);
}

// Portrait poses share the wizard's buffers. Retire both together, keeping
// the common cloth, hair and jewellery materials for the next outfit.
export function retireWizard(root: Group) {
  root.removeFromParent();
  root.traverse((part) => {
    if (part instanceof Mesh) {
      part.geometry.dispose();
    }
  });
}

export function createWizard(variant = 0, second = false, profile?: Profile) {
  const root = new Group();
  const pelvis = bone(root, [0, 0.546, 0]);
  const waist = bone(pelvis, [0, 0, 0]);
  const torso = bone(waist, [0, -0.546, 0]);
  const lowerBody = bone(pelvis, [0, -0.546, 0]);
  const wardrobe = new Wardrobe();
  const palette = outfit(variant, second, profile);
  const { head, eyes } = portrait(torso, variant, wardrobe, second, profile);
  const cape = cloak(torso, palette, variant, wardrobe);
  const ends = collar(wardrobe.layer(torso, ["winter"]), palette);
  const fabric = animateFabric(cape, ends, head);
  const leftArm = arm(torso, -1, palette, wardrobe);
  const rightArm = arm(torso, 1, palette, wardrobe);
  const leftLeg = leg(lowerBody, -1, palette, wardrobe);
  const rightLeg = leg(lowerBody, 1, palette, wardrobe);
  const advance = strideClock();
  const advanceStroke = strokeClock();

  const pointing = new Quaternion();
  const axis = new Vector3(0, 0, -1);
  const local = new Vector3();

  // Convert the target into the rotating forearm's space. The grip stays
  // inside the mitten while the sleeve, head and wand follow the spell.
  function pointWandAt(point: Vector3, strength: number) {
    const { wrist, shoulder, elbow } = rightArm;
    const reach = elbow.getWorldPosition(local).distanceTo(point);
    const angle = Math.asin(
      MathUtils.clamp((point.y - local.y) / Math.max(reach, 0.42), -1, 1),
    );
    shoulder.rotation.x +=
      MathUtils.clamp(angle * 0.71, -0.43, 0.443) * strength;
    shoulder.rotation.y +=
      MathUtils.clamp(0.26 / Math.max(0.5, reach), 0.025, 0.132) * strength;
    head.rotation.x += angle * 0.418 * strength;
    elbow.worldToLocal(local.copy(point)).sub(wrist.position);
    if (local.lengthSq() < 0.03) {
      return;
    }
    pointing.setFromUnitVectors(axis, local.normalize());
    wrist.quaternion.slerp(pointing, strength);
  }
  // Keep the leading knee from take-off as the running cycle continues.
  let lead = leftLeg;
  let trail = rightLeg;
  function jumpPose(
    progress: number,
    tuck: number,
    landing: number,
    speed: number,
    cast: number,
  ) {
    const rising = 1 - 2 * progress;
    tuckLeg(lead, 1.14 + 0.16 * speed, -1.71, tuck);
    tuckLeg(trail, 0.22 - 0.35 * speed, -1.63, tuck);
    pelvis.position.y = MathUtils.lerp(pelvis.position.y, 0.546, tuck);
    waist.rotation.x -= 0.08 * tuck + 0.23 * landing;
    head.rotation.x += (0.08 + 0.29 * rising) * tuck + 0.13 * landing;

    // Let the free hand balance the body even during a mid-air spell.
    const spread = tuck + 0.34 * landing;
    leftArm.shoulder.rotation.z -= spread * 0.92;
    leftArm.shoulder.rotation.x += 0.43 * rising * tuck;
    rightArm.shoulder.rotation.z += spread * 0.65 * (1 - cast);
    rightArm.shoulder.rotation.x += (0.62 + 0.47 * rising) * tuck * (1 - cast);

    // The scarf trails underneath on the way up, then lifts as we fall.
    // Let the heavier hem swing forward as the shoulders pitch on impact.
    cape.rotation.x += (0.13 * rising - 0.05) * tuck + 0.19 * landing;
    for (const end of ends) {
      end.rotation.x += (0.61 * rising - 0.19) * tuck - 0.09 * landing;
    }
  }

  let previousStep = 0;
  let stride = 0;
  function update(
    time: number,
    speed: number,
    cast: number,
    riding: boolean | "broom" = false,
    wind = 0,
    bank = 0,
    glide = 0,
    jumpProgress = 0,
    landing = 0,
    swim = 0,
  ) {
    const idle = time + variant * 2.8;
    const breath = Math.sin(idle * 2.51);
    const phase = advance(time, speed, glide);
    stride = phase;
    const step = Math.sin(phase);
    const lift = Math.sin(2 * phase - 1.1);
    if (!jumpProgress) {
      lead = step > 0 ? rightLeg : leftLeg;
      trail = step > 0 ? leftLeg : rightLeg;
    }
    const tuck =
      MathUtils.smoothstep(jumpProgress, 0, 0.29) *
      (1 - MathUtils.smoothstep(jumpProgress, 0.61, 1));
    // Let the stroke take over the shoulders, torso and wand at full depth.
    const walk = step * speed * (1 - tuck) * (1 - swim);
    fabric(time, speed, phase, riding ? 0.34 + wind : 0.62 * tuck);
    glide *= 1 - tuck;
    const stepping = speed * (1 - 0.83 * glide);
    const left = stepLeg(leftLeg, phase, stepping, cast, -1, landing);
    const right = stepLeg(rightLeg, phase, stepping, cast, 1, landing);
    const flight = stepping ** 3 * step ** 4 * (1 - landing);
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

    const lean = glide * step;
    pelvis.position.x = 0.052 * lean;
    if (glide > 0.001) {
      waist.rotation.z -= 0.213 * lean;
      waist.rotation.y += 0.19 * lean;
      head.rotation.z += 0.125 * lean;
      leftLeg.hip.rotation.z -= glide * 0.37 * (1 + step) * 0.5;
      rightLeg.hip.rotation.z += glide * 0.37 * (1 - step) * 0.5;
      const balance = glide * (1 - cast);
      leftArm.shoulder.rotation.z -= balance * (0.712 + step * 0.11);
      rightArm.shoulder.rotation.z += balance * (0.662 - step * 0.123);
      leftArm.shoulder.rotation.x *= 1 - 0.71 * balance;
      rightArm.shoulder.rotation.x *= 1 - 0.71 * balance;
    }
    rightArm.wrist.visible = riding !== "broom";
    if (riding === "broom") {
      // Narrow seat, knees tucked back and both hands on the wrapped grip.
      const leanForward = 0.62 + wind * 0.18;
      pelvis.position.y = 0.56 + breath * 0.009;
      waist.rotation.x = -leanForward;
      waist.rotation.z -= bank * 0.11;
      head.rotation.x += leanForward * 0.87;
      for (const [leg, arm, side] of [
        [leftLeg, leftArm, -1],
        [rightLeg, rightArm, 1],
      ] as const) {
        leg.hip.rotation.set(0.65, 0, side * 0.24);
        leg.knee.rotation.x = -1.52 - wind * 0.13;
        arm.shoulder.rotation.set(1.06 + side * 0.1, 0, -side * 0.44);
        arm.elbow.rotation.x = 0.35 + wind * 0.25;
      }
      cape.rotation.x -= 0.12 + wind * 0.21 + Math.sin(time * 7) * 0.043;
      for (const end of ends) {
        end.rotation.x -= 0.5 + wind * 0.49 + Math.sin(time * 8) * 0.1;
      }
    } else if (riding) {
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
    } else if (tuck || landing) {
      jumpPose(jumpProgress, tuck, landing, speed, cast);
    }

    if (swim > 0) {
      const beat = advanceStroke(time, speed);
      const stroke = Math.sin(beat);
      const pull = Math.cos(beat);
      pelvis.position.y = MathUtils.lerp(
        pelvis.position.y,
        0.553 + stroke * 0.024,
        swim,
      );
      waist.rotation.x = MathUtils.lerp(
        waist.rotation.x,
        -0.224 - speed * 0.35,
        swim,
      );
      head.rotation.x -= waist.rotation.x * swim * 0.81;
      waist.rotation.z += swim * 0.058 * stroke;
      for (const [upper, lower, side] of [
        [leftArm, leftLeg, -1],
        [rightArm, rightLeg, 1],
      ] as const) {
        const reach = side === 1 ? swim * (1 - cast) : swim;
        upper.shoulder.rotation.x = MathUtils.lerp(
          upper.shoulder.rotation.x,
          1.23 + 0.31 * pull,
          reach,
        );
        upper.shoulder.rotation.z = MathUtils.lerp(
          upper.shoulder.rotation.z,
          side * (0.95 - 0.61 * stroke),
          reach,
        );
        upper.shoulder.rotation.y += side * reach * (-0.44 + 0.6 * stroke);
        upper.elbow.rotation.x = MathUtils.lerp(
          upper.elbow.rotation.x,
          0.652 - pull * 0.27,
          reach,
        );
        tuckLeg(
          lower,
          -0.54 + side * stroke * 0.32,
          -0.48 - side * pull * 0.34,
          swim,
        );
      }
    }

    // At each half-stride the supporting foot changes.
    const stepNumber = Math.floor((phase + 0.36) / Math.PI);
    const footfall = speed > 0.18 && stepNumber !== previousStep;
    previousStep = stepNumber;
    return !jumpProgress && !landing && footfall;
  }
  function sit(amount: number) {
    pelvis.position.y = MathUtils.lerp(pelvis.position.y, 0.641, amount);
    waist.rotation.x -= amount * 0.075;
    head.rotation.x += amount * 0.125;
    cape.rotation.x -= amount * 0.183;
    for (const [upper, lower, side] of [
      [leftArm, leftLeg, -1],
      [rightArm, rightLeg, 1],
    ] as const) {
      tuckLeg(lower, 1.57, -1.42, amount);
      lower.hip.rotation.z = MathUtils.lerp(
        lower.hip.rotation.z,
        0.154 * side,
        amount,
      );
      upper.shoulder.rotation.x = MathUtils.lerp(
        upper.shoulder.rotation.x,
        0.21,
        amount,
      );
      upper.elbow.rotation.x = MathUtils.lerp(
        upper.elbow.rotation.x,
        1.04,
        amount,
      );
    }
    return head.localToWorld(new Vector3(0, 0.17, 0));
  }
  update(0, 0, 0);
  function boots(left: Vector3, right: Vector3) {
    leftLeg.knee.localToWorld(left.set(0, -0.292, -0.057));
    rightLeg.knee.localToWorld(right.set(0, -0.292, -0.057));
  }
  return {
    root,
    sit,
    tip: rightArm.tip,
    setSeason: (season: Season) => wardrobe.setSeason(season),
    update,
    pointWandAt,
    boots,
    get stride() {
      return stride;
    },
  };
}

export function createFox() {
  const root = new Group();
  const body = bone(root, [0, 0, 0]);
  const wardrobe = new Wardrobe();
  const { head, eyePivot, legs, tail } = foxRig(body, wardrobe);
  const advance = strideClock();
  function update(time: number, speed: number, swim = 0) {
    const pace = Math.max(speed, swim * 0.6);
    const phase = advance(time, pace) * 1.31;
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
      paw.rotation.x = pace * 0.941 * sign * Math.sin(phase);
    }
  }
  update(0, 0);
  return {
    root,
    update,
    setSeason: (season: Season) => wardrobe.setSeason(season),
  };
}
