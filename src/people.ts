import { Group, MathUtils, Vector3, type Bone } from "three";
import type { Motion } from "./people/stroll";
import { mild } from "./character/wardrobe";
import type { Season } from "./calendar";
import { lightSprite, shadow } from "./art";
import { carriedLantern } from "./lanterns";
import { lathe, Parts, type Point } from "./character/model";
import { arm, leg, uniform } from "./people/clothes";
import {
  palette,
  pattern,
  type Palette,
  type Pattern,
  type Swatch,
} from "./people/palette";
import { portrait } from "./people/portraits";
import { Puppet, type Look, type Profession } from "./people/rig";

interface Resident {
  look: Look;
  home: Point;
  yaw: number;
  scale: number;
  name: string;
  role: string;
}

function colours(
  job: Profession,
  coat: number,
  trim: number,
  scarf: number,
  hair: number,
  skin: number,
  eyes: number,
): Look {
  return { job, coat, trim, scarf, hair, skin, eyes };
}

const faculty: Resident[] = [
  {
    name: "Эстель Вега",
    role: "Наставница",
    home: [1.7, 0, 8.5],
    yaw: 2.2,
    scale: 1.04,
    look: colours(
      "mentor",
      0x087066,
      0x162f48,
      0xb91d4d,
      0x833221,
      0xffbb8b,
      0x256b62,
    ),
  },
  {
    name: "Рун Вяз",
    role: "Лесничий",
    home: [-18.27, 0, 41.06],
    yaw: -1.19,
    scale: 1.13,
    look: colours(
      "keeper",
      0x8c4a2d,
      0x52332a,
      0xc3781c,
      0xa34b24,
      0xf5ae7e,
      0x578052,
    ),
  },
  {
    name: "Теодор Лист",
    role: "Библиотекарь",
    home: [5.1, 4, -34.04],
    yaw: 1.07,
    scale: 1.06,
    look: colours(
      "librarian",
      0x81253e,
      0x431d39,
      0xd78c31,
      0xbcb2b8,
      0xd38c60,
      0x655a4e,
    ),
  },
  {
    name: "Ася Луна",
    role: "Профессор астрономии",
    home: [-26, 0, 7],
    yaw: -0.58,
    scale: 1.08,
    look: colours(
      "astronomer",
      0x414a9e,
      0x281e50,
      0x47b8ce,
      0x2a192b,
      0x985139,
      0x9c5e1e,
    ),
  },
  {
    name: "Яромир Медный",
    role: "Мастер колоколов",
    home: [26, 0, -4],
    yaw: 2.65,
    scale: 1.04,
    look: colours(
      "warden",
      0x913329,
      0x5c2536,
      0xe29b36,
      0x6d626e,
      0xe89c66,
      0x615e84,
    ),
  },
  {
    name: "Тим",
    role: "Ученик",
    home: [22, 0, 38],
    yaw: 1.33,
    scale: 0.825,
    look: colours(
      "skater",
      0x295880,
      0x132b47,
      0xff980a,
      0x5b281c,
      0xfbc396,
      0x458698,
    ),
  },
];

// Keep the approach clear for conversations while leaving room to walk past.
export const speakerBlocks = faculty.map(({ home, scale }) => [
  home[0],
  home[2],
  0.44 * scale,
]);

const students = [
  colours("pupil", 0x733583, 0x351b49, 0xeb4c66, 0x381c1c, 0xc07d58, 0x6a4624),
  colours("pupil", 0x1b6367, 0x193449, 0xf2a936, 0xb64c26, 0xfebf94, 0x417588),
  colours("pupil", 0xa1253d, 0x5e263d, 0x6bdeda, 0x2a192b, 0x965439, 0x865628),
];
const walks: Resident[] = [
  {
    name: "Ника",
    role: "Ученица",
    look: students[2],
    home: [-7.12, 0, 2.77],
    yaw: -1,
    scale: 0.88,
  },
  {
    name: "Альт",
    role: "Ученик",
    look: students[1],
    home: [6.62, 0, 7.53],
    yaw: 1.13,
    scale: 0.86,
  },
  {
    name: "Лея",
    role: "Ученица",
    look: students[0],
    home: [0, 0, 31],
    yaw: 0,
    scale: 0.8,
  },
  {
    name: "Ян",
    role: "Ученик",
    look: students[1],
    home: [0, 0, 31],
    yaw: 0,
    scale: 0.83,
  },
  {
    name: "Эмма",
    role: "Ученица",
    look: students[2],
    home: [30, 0, 42],
    yaw: 0,
    scale: 0.88,
  },
  {
    name: "Филипп",
    role: "Ученик",
    look: students[1],
    home: [-4.82, 4, -34.58],
    yaw: 0,
    scale: 0.78,
  },
  {
    name: "Тая",
    role: "Ученица",
    look: students[0],
    home: [-26, 0, -3.6],
    yaw: 0,
    scale: 0.83,
  },
  {
    name: "Соня",
    role: "Ученица",
    look: colours(
      "pupil",
      0x106e80,
      0x212f53,
      0xf6a827,
      0x99351d,
      0x965439,
      0x4ab897,
    ),
    home: [23, 0, 5.63],
    yaw: 0,
    scale: 0.79,
  },
];

// Keep the same skeleton at long range, so changing detail never resets a stride.
function silhouette(
  rig: Puppet,
  look: Pattern,
  chest: Bone,
  head: Bone,
  arms: ReturnType<typeof arm>[],
  legs: ReturnType<typeof leg>[],
) {
  const p = new Parts<Swatch>();
  const broad = look.job === "keeper";
  const tall = ["mentor", "warden", "astronomer"].includes(look.job);
  const brim = look.job === "mentor" || look.job === "warden";
  const hem = tall ? -0.371 : -0.171;
  const radius = broad ? 0.428 : 0.37;
  p.add(
    lathe(
      [
        [hem, 0.001],
        [hem, radius],
        [0.229, radius - 0.13],
        [0.52, radius - 0.11],
        [0.58, 0.21],
      ],
      10,
    ),
    look.coat,
  );
  rig.dress(chest, p);
  p.add(
    lathe(
      [
        [0.55, 0.265],
        [0.676, 0.253],
      ],
      10,
    ),
    broad ? 0xffecc9 : look.scarf,
  );
  rig.dress(chest, p, ["winter"]);
  p.oval([0, 0.593, 0], [0.196, 0.078, 0.188], 0xffecc9, "satin", 0, 8);
  rig.dress(chest, p, mild);
  p.oval([0, 0, 0], [0.284, 0.305, 0.276], look.skin, "satin", 0, 10);
  const uncovered = look.job === "astronomer" || look.job === "librarian";
  p.oval(
    [0, 0.043, 0.08],
    [0.321, uncovered ? 0.375 : 0.26, 0.267],
    look.hair,
    "satin",
    0,
    10,
  );
  if (broad || look.job === "warden") {
    p.oval([0, -0.196, -0.12], [0.214, 0.157, 0.151], look.hair, "satin", 0, 8);
  }
  for (const side of [-1, 1]) {
    p.oval(
      [side * 0.106, -0.011, -0.253],
      [0.037, 0.053, 0.024],
      0x271928,
      "satin",
      0,
      6,
    );
  }
  rig.dress(head, p);
  if (!uncovered) {
    p.oval([0, 0.211, 0.027], [0.312, 0.188, 0.287], look.hair, "satin", 0, 10);
    rig.dress(head, p, mild);
  }
  if (brim) {
    const crown = look.job === "mentor" ? 0.72 : 0.49;
    p.add(
      lathe(
        [
          [0.157, 0.27],
          [0.17, 0.49],
          [0.196, 0.49],
          [0.211, 0.334],
          [crown, 0.001],
        ],
        12,
      ),
      look.coat,
    );
  } else if (!uncovered) {
    p.add(
      lathe(
        [
          [0.139, 0.34],
          [0.241, 0.332],
          [0.398, 0.166],
          [0.45, 0.001],
        ],
        10,
      ),
      broad ? 0x733018 : look.scarf,
    );
  }
  rig.dress(head, p, ["winter"]);
  for (const { hip, knee } of legs) {
    p.add(
      lathe(
        [
          [-0.301, 0.09],
          [0.012, 0.098],
        ],
        6,
      ),
      look.trim,
    );
    rig.dress(hip, p);
    p.add(
      lathe(
        [
          [-0.306, 0.093, 0.155],
          [-0.221, 0.094, 0.143],
          [-0.158, 0.086],
          [0.02, 0.08],
        ],
        7,
      ),
      0x542c26,
    );
    rig.dress(knee, p);
  }
  for (const { shoulder, elbow, hand, side } of arms) {
    p.add(
      lathe(
        [
          [-0.262, 0.107],
          [0.023, 0.105],
          [0.094, 0.01],
        ],
        7,
      ),
      look.coat,
    );
    rig.dress(shoulder, p);
    p.add(
      lathe(
        [
          [-0.164, 0.072],
          [0.02, 0.089],
        ],
        7,
      ),
      look.trim,
    );
    rig.dress(elbow, p, ["winter", "autumn", "spring"]);
    p.oval([0, -0.079, 0], [0.063, 0.129, 0.064], look.skin, "satin", 0, 7);
    rig.dress(elbow, p, ["summer"]);
    p.oval([0, 0, 0], [0.061, 0.069, 0.062], look.skin, "satin", 0, 6);
    if (side > 0) {
      if (look.job === "mentor") {
        p.add(
          lathe(
            [
              [-0.48, 0.02],
              [0.549, 0.023],
            ],
            5,
          ),
          0x6e3327,
        );
        p.oval([0, 0.549, 0], [0.093, 0.094, 0.04], 0xffd070, "satin", 0, 6);
      } else if (look.job === "keeper") {
        p.add(
          lathe(
            [
              [-0.462, 0.139],
              [-0.184, 0.129],
              [-0.014, 0.012],
            ],
            7,
          ),
          0xa95d29,
        );
      } else if (look.job === "astronomer") {
        p.oval([0, 0.243, 0], [0.13, 0.13, 0.13], 0x64acf3, "satin", 0, 8);
      }
    }
    rig.dress(hand, p);
  }
  return rig.seasonalGeometry();
}

function prepareFigure(look: Pattern) {
  const rig = new Puppet();
  const hips = rig.joint(null, [0, 0.574, 0]);
  const chest = rig.joint(hips, [0, 0, 0]);
  uniform(rig, chest, look);
  const legs = [-1, 1].map((side) => leg(rig, hips, look, side));
  const arms = [-1, 1].map((side) => arm(rig, chest, look, side));
  const { head, eyes, mouth, expression } = portrait(rig, chest, look);
  const closeUp = rig.seasonalGeometry();
  const farAway = silhouette(rig, look, chest, head, arms, legs);
  return (colours: Palette) => {
    const detailed = closeUp(colours);
    const distant = farAway(colours);
    const { mesh, bone } = rig.instantiate(detailed.geometry);
    const normal = expression && bone(expression.normal);
    const sad = expression && bone(expression.sad);
    const jaw = expression && bone(expression.jaw);
    function setSad(on: boolean, opening = 0) {
      if (normal && sad && jaw) {
        normal.scale.setScalar(on ? 0 : 1);
        sad.scale.setScalar(on ? 1 : 0);
        const drop = on ? opening : 0;
        jaw.position.set(0, -0.033 * drop, 0.015 * drop);
      }
    }
    setSad(false);
    return {
      setSad,
      hips: bone(hips),
      chest: bone(chest),
      legs: legs.map(({ hip, knee, side }) => ({
        hip: bone(hip),
        knee: bone(knee),
        side,
      })),
      arms: arms.map(({ shoulder, elbow, hand, side, prop }) => ({
        shoulder: bone(shoulder),
        elbow: bone(elbow),
        hand: bone(hand),
        side,
        prop: prop && bone(prop),
      })),
      head: bone(head),
      eyes: bone(eyes),
      mouth: bone(mouth),
      mesh,
      detailed,
      distant,
    };
  };
}

const patterns = new Map<string, ReturnType<typeof prepareFigure>>();

function figure(look: Look, name: string) {
  const cut = pattern(look);
  const key = [cut.job, cut.coat, cut.trim].join("/");
  let fit = patterns.get(key);
  if (!fit) {
    fit = prepareFigure(cut);
    patterns.set(key, fit);
  }
  const model = fit(palette(look));
  if (
    look.job === "keeper" ||
    look.job === "mentor" ||
    look.job === "astronomer"
  ) {
    const blue = look.job === "astronomer";
    const glow = lightSprite(
      blue ? 0x7efbff : 0xffb33e,
      blue ? 0.72 : 0.98,
      0.76,
    );
    glow.position.y = look.job === "keeper" ? -0.307 : blue ? 0.239 : 0.55;
    model.arms[1].hand.add(glow);
    if (look.job === "keeper") {
      carriedLantern(model.mesh, name, glow, model.detailed.switchGlass);
    }
  }
  return model;
}

type Figure = ReturnType<typeof figure>;

function stride(
  model: Figure,
  cycle: number,
  walking: number,
  skating: boolean,
) {
  let height = 0;
  for (const { hip, knee, side } of model.legs) {
    const swing = side * Math.sin(cycle);
    const lift = Math.max(0, side * Math.cos(cycle));
    const thigh = walking * (swing * 0.49 + lift * 0.34);
    const bent = -walking * (0.154 + 0.76 * lift);
    hip.rotation.x = thigh;
    hip.rotation.z = side * (0.045 + (skating ? lift * 0.45 : 0));
    knee.rotation.x = bent;
    const edge = thigh + bent < 0 ? -0.193 : 0.102;
    const length = 0.266 * Math.cos(thigh) + 0.305 * Math.cos(thigh + bent);
    height = Math.max(
      height,
      length * Math.cos(hip.rotation.z) + edge * Math.sin(thigh + bent),
    );
  }
  model.hips.position.y = height + 0.006;
}

function gestures(
  model: Figure,
  job: Profession,
  t: number,
  swing: number,
  wave: number,
  skating: boolean,
) {
  for (const { side, shoulder, elbow, hand } of model.arms) {
    const holding = side > 0 && job !== "pupil";
    const salute = side < 0 ? wave : 0;
    const lift = holding ? 0.47 : -0.062 - side * swing * 0.45;
    shoulder.rotation.x = lift + 0.045 * Math.sin(t * 2.1) + salute * 0.69;
    shoulder.rotation.z = side * (0.423 + salute * 0.7 + (skating ? 0.974 : 0));
    elbow.rotation.x = holding
      ? 1.032 + 0.151 * Math.sin(t * 1.98)
      : 0.22 + salute * 1.67;
    elbow.rotation.z = -salute * 0.35 * Math.sin(10.3 * t);
    if (holding) {
      // Keep books and lantern upright while the elbow and shoulder move.
      hand.quaternion
        .copy(shoulder.quaternion)
        .multiply(elbow.quaternion)
        .invert();
      const sway = job === "warden" || job === "keeper" ? 0.2 : 0.048;
      hand.rotateZ(sway * Math.sin(2.84 * t));
    }
  }
}

// The free hand can point, shade the eyes or cup an ear even while
// the other one is carrying a book or a light.
function atStop(model: Figure, motion: Motion, t: number, attention: number) {
  const weight = motion.resting * (1 - attention);
  const { shoulder, elbow } = model.arms[0];
  const gaze = weight * Math.sin(t * 1.52);
  switch (motion.gesture) {
    case "point":
      model.head.rotation.x += 0.35 * weight;
      model.head.rotation.y += 0.17 * gaze;
      shoulder.rotation.x += 1.81 * weight + 0.1 * gaze;
      shoulder.rotation.z += 0.24 * weight;
      elbow.rotation.x += 0.21 * gaze;
      break;
    case "inspect":
      model.chest.rotation.x -= 0.2 * weight;
      model.head.rotation.x -= 0.27 * weight;
      model.head.rotation.y += 0.25 * gaze;
      shoulder.rotation.x += 0.63 * weight;
      elbow.rotation.x += 0.56 * weight + 0.18 * gaze;
      break;
    case "listen":
      model.head.rotation.z += 0.22 * weight;
      model.head.rotation.y -= 0.38 * weight;
      shoulder.rotation.x += 0.81 * weight;
      shoulder.rotation.z -= 0.21 * weight;
      elbow.rotation.x += 2.03 * weight;
      break;
    case "lookout":
      model.head.rotation.y += 0.43 * gaze;
      model.chest.rotation.y += 0.22 * gaze;
      model.head.rotation.x += 0.13 * weight;
      shoulder.rotation.x += 1.43 * weight;
      shoulder.rotation.z -= 0.24 * weight;
      elbow.rotation.x += 1.65 * weight;
      elbow.rotation.z += 0.86 * weight;
      break;
  }
}

function settleOnSeat(
  model: Figure,
  scale: number,
  amount: number,
  time: number,
  cheer: number,
) {
  // The cushion is at the same world height for pupils of different sizes.
  const seat = 0.53 / scale;
  const lift = Math.sin(Math.PI * amount);
  model.hips.position.y =
    MathUtils.lerp(model.hips.position.y, seat + 0.12, amount) + 0.069 * lift;
  model.chest.rotation.x += 0.068 * amount - 0.19 * lift;
  for (const { hip, knee, side } of model.legs) {
    const swing = Math.sin(time * 2.63 + side * 0.94);
    hip.rotation.x = MathUtils.lerp(hip.rotation.x, 1.62, amount);
    hip.rotation.z = MathUtils.lerp(hip.rotation.z, 0.108 * side, amount);
    knee.rotation.x = MathUtils.lerp(
      knee.rotation.x,
      -1.45 + 0.053 * swing,
      amount,
    );
  }
  for (const { shoulder, elbow, side } of model.arms) {
    // Let one hand rise for a cheer. Keep the other resting on its knee.
    const rest = side < 0 ? amount * (1 - cheer) : amount;
    shoulder.rotation.x = MathUtils.lerp(shoulder.rotation.x, 0.452, rest);
    shoulder.rotation.z = MathUtils.lerp(
      shoulder.rotation.z,
      0.08 * side,
      rest,
    );
    elbow.rotation.x = MathUtils.lerp(elbow.rotation.x, 0.38, rest);
    elbow.rotation.z = MathUtils.lerp(elbow.rotation.z, -0.5 * side, rest);
  }
}

export function resident(info: Resident, index: number) {
  const root = new Group();
  const { look, scale, home } = info;
  const model = figure(look, info.name);
  const cage = model.arms[1].prop;
  const fireflies = cage && lightSprite(0x66ffe0, 0.73, 0.74);
  if (cage && fireflies) {
    fireflies.position.y = 0.154;
    cage.add(fireflies);
    carriedLantern(
      model.mesh,
      info.name,
      fireflies,
      model.detailed.switchGlass,
    );
  }
  const mark = shadow(1.48, 1, 0.8);
  mark.position.y = 0.029;
  root.add(model.mesh, mark);
  root.name = info.name;
  root.position.set(...home);
  root.scale.setScalar(scale);
  root.rotation.y = info.yaw;
  let previous = 0;
  let phase = 0;
  let attention = 0;
  let greetedAt = -10;
  function setSeason(season: Season) {
    model.detailed.setSeason(season);
    model.distant.setSeason(season);
    if (fireflies) {
      fireflies.visible = season !== "winter";
    }
  }

  // During the welcome the actual residents gather around the hat. Keep
  // their ordinary paths and home positions for the end of the assembly.
  let assembled = false;
  const crown = new Vector3();
  const gaze = new Vector3();
  const rightArm = model.arms[1];
  const ceremonyJob = rightArm.prop ? "pupil" : look.job;
  function gather(x: number, z: number, yaw: number) {
    assembled = true;
    model.setSad(false);
    phase = index * 1.916;
    previous = 0;
    if (rightArm.prop) {
      rightArm.prop.scale.setScalar(0);
      rightArm.hand.quaternion.identity();
    }
    root.position.set(x, 0, z);
    root.rotation.y = yaw;
    root.visible = true;
    model.mesh.geometry = model.detailed.geometry;
    model.mesh.castShadow = true;
    mark.visible = true;
  }
  function disperse() {
    assembled = false;
    rightArm.prop?.scale.setScalar(1);
    root.position.set(...home);
    root.rotation.y = info.yaw;
    attention = 0;
  }
  function greet(
    time: number,
    wave: number,
    cheer: number,
    walk = 0,
    sit = 0,
    lookAt?: Vector3,
  ) {
    const dt = MathUtils.clamp(time - previous, 0, 0.1);
    previous = time;
    const t = time + index * 1.916;
    const breath = Math.sin(t * 2.18);
    // Convert world speed to the puppet's stride. At a run the strides
    // lengthen and the feet leave the ground between contacts.
    const speed = (walk * (1 - sit)) / root.scale.z;
    const running = MathUtils.smoothstep(speed, 1.5, 4.5);
    const walking = Math.min(1, speed / 1.49) + 0.52 * running;
    phase += (dt * Math.max(1.49, speed) * 5.82) / (1 + 1.08 * running);
    const step = Math.sin(phase);
    const swing = step * walking;
    stride(model, phase, walking, false);
    model.hips.position.y += 0.071 * running * step ** 4;
    gestures(model, ceremonyJob, t, swing, Math.max(wave, cheer), false);
    model.hips.position.y += 0.116 * cheer * Math.max(0, Math.sin(t * 8));
    model.chest.position.y = 0.011 * breath;
    model.chest.rotation.set(
      -0.02 - 0.105 * walking,
      0.05 * breath + 0.094 * swing,
      0.019 * breath + 0.027 * swing,
    );
    if (sit > 0) {
      settleOnSeat(model, root.scale.y, sit, t, cheer);
    }
    let pitch = 0.054 * breath + 0.09 * wave + 0.085 * walking;
    let yaw = 0.106 * Math.sin(t * 1.25) - 0.079 * swing;
    if (lookAt) {
      model.chest.worldToLocal(gaze.copy(lookAt)).sub(model.head.position);
      const pitchTo = Math.atan2(gaze.y, Math.hypot(gaze.x, gaze.z));
      const yawTo = Math.atan2(-gaze.x, -gaze.z);
      pitch = MathUtils.clamp(pitchTo + 0.018 * breath, -0.31, 0.39);
      yaw = MathUtils.clamp(yawTo + 0.32 * yaw, -1.06, 1.06);
    }
    const head = model.head.rotation;
    const turn = 1 - Math.exp(-dt * 10);
    head.set(
      MathUtils.lerp(head.x, pitch, turn),
      MathUtils.lerp(head.y, yaw, turn),
      0.05 * breath,
    );
    model.eyes.scale.y = Math.min(1, Math.abs((t % 3.73) - 1.21) * 12 + 0.044);
    model.mouth.scale.y = 0.024 + 0.51 * Math.max(wave, cheer);
    return model.head.localToWorld(crown.set(0, 0.154, 0));
  }

  function update(
    time: number,
    hero: Vector3,
    dialogueTime: number,
    motion?: Motion,
  ) {
    if (assembled) {
      return;
    }
    const dt = MathUtils.clamp(time - previous, 0, 0.1);
    previous = time;
    const t = time + index * 1.916;
    const speaking = dialogueTime >= 0;
    const distance = speaking ? 1.86 * scale : root.position.distanceTo(hero);
    root.visible = distance < 86;
    if (!root.visible) {
      return;
    }
    model.mesh.geometry =
      distance < 22 ? model.detailed.geometry : model.distant.geometry;
    mark.visible = distance < 44;
    model.mesh.castShadow = distance < 15;
    const speed = (motion?.speed ?? 0) / scale;
    const skating = !!motion?.skating && speed > 0.1;
    const walking = Math.min(skating ? 0.59 : 1, speed / 1.49);
    phase += dt * (skating ? 3.65 : Math.max(1.49, speed) * 5.82);
    const nearby = motion?.attentive ?? distance < 5.4;
    if (nearby && attention < 0.08 && time - greetedAt > 6) {
      greetedAt = time;
    }
    attention = MathUtils.damp(attention, nearby ? 1 : 0, 4.2, dt);
    const heading = motion?.yaw ?? info.yaw;
    const desired =
      nearby && !speaking
        ? Math.atan2(root.position.x - hero.x, root.position.z - hero.z)
        : heading;
    const delta = desired - root.rotation.y;
    const turn = Math.atan2(Math.sin(delta), Math.cos(delta));
    const responsiveness = speaking ? 8.7 : motion && !nearby ? 6.7 : 3.1;
    root.rotation.y += turn * (1 - Math.exp(-dt * responsiveness));
    const age = speaking ? dialogueTime : time - greetedAt;
    const salute =
      MathUtils.smoothstep(age, 0, 0.37) *
      (1 - MathUtils.smoothstep(age, 1.18, 1.78));
    const swing = Math.sin(phase) * walking;
    const breath = Math.sin(t * 2.18);
    stride(model, phase, walking, skating);
    gestures(model, look.job, t, swing, salute, skating);
    model.chest.position.y = 0.011 * breath;
    model.chest.rotation.set(
      -0.078 * walking,
      0.121 * swing,
      skating ? 0.196 : 0.019 * breath,
    );
    const reading = look.job === "librarian" ? 0.31 : 0;
    const glance = MathUtils.clamp(
      (hero.y + 1.41 - root.position.y - 1.47 * scale) / Math.max(1, distance),
      -0.31,
      0.43,
    );
    model.head.rotation.set(
      0.039 * Math.sin(t * 2.36) +
        (speaking ? 0 : glance) * attention -
        reading * (1 - attention),
      0.134 * Math.sin(t * 1.28) * (1 - attention) +
        MathUtils.clamp(turn, -0.46, 0.46) * (motion ? 1 : attention),
      0.047 * Math.sin(t * 1.76) + 0.066 * salute,
    );
    model.mouth.scale.set(1, 0.024, 1);
    const sad = !!motion?.sad;
    let opening = 0;
    if (motion?.seated) {
      settleOnSeat(model, scale, 1, t, 0);
      model.chest.rotation.x = -0.11 + 0.012 * breath;
      model.head.rotation.x += speaking ? 0.078 : -0.135;
      model.head.rotation.z = 0.069 + 0.019 * breath;
    }
    if (motion?.resting && !speaking) {
      atStop(model, motion, t, attention);
    }
    if (speaking) {
      const seconds = dialogueTime;
      const voice = 1 - MathUtils.smoothstep(seconds, 5.13, 5.83);
      const phrasing = 0.5 + 0.5 * Math.sin(seconds * 4.12);
      const beat =
        0.5 + 0.5 * Math.sin(seconds * 23.166 + 0.7 * Math.sin(seconds * 7.42));
      opening = voice * (0.47 + 0.53 * phrasing) * beat;
      if (!sad) {
        model.mouth.scale.set(
          0.91 + 0.15 * phrasing,
          0.054 + 0.869 * opening,
          1,
        );
      }
      model.head.rotation.x += 0.044 * Math.sin(seconds * 5.25) * voice;
      model.head.rotation.z += 0.046 * Math.sin(seconds * 3.86 + 1.328);
      model.head.rotation.y += 0.043 * Math.sin(seconds * 1.903);
      model.arms[0].elbow.rotation.x +=
        voice * 0.178 * Math.sin(seconds * 2.85);
    }
    model.setSad(sad, opening);
    model.eyes.scale.y = Math.min(1, Math.abs((t % 3.73) - 1.21) * 12 + 0.044);
  }
  return {
    root,
    update,
    setSeason,
    gather,
    greet,
    disperse,
    id: look.job,
    name: info.name,
    role: info.role,
    yaw: info.yaw,
  };
}

export function createPeople() {
  const root = new Group();
  const people = [...faculty, ...walks].map(resident);
  const actors = people.slice(0, faculty.length);
  const pupils = people.slice(faculty.length);
  for (const person of people) {
    root.add(person.root);
  }
  function update(time: number, hero: Vector3, speaker = "", dialogueTime = 0) {
    for (const person of actors) {
      person.update(time, hero, person.id === speaker ? dialogueTime : -1);
    }
  }
  function setSeason(season: Season) {
    for (const person of people) {
      person.setSeason(season);
    }
  }
  return { root, actors, pupils, people, update, setSeason };
}

// Faculty teaching in the north wing have their own models and greetings.
// Their world positions never take part in the courtyard procession.
export function professor(
  index: number,
  name: string,
  home: Point,
  yaw: number,
) {
  const robes = [
    colours(
      "mentor",
      0x176642,
      0x293f26,
      0xffd75a,
      0x713017,
      0x9c5b3e,
      0x36855b,
    ),
    colours(
      "librarian",
      0x6438a1,
      0x381a51,
      0xef9047,
      0xd18d59,
      0xffcc99,
      0x36629c,
    ),
    colours(
      "astronomer",
      0x274686,
      0x211d58,
      0xb380ee,
      0x39211f,
      0xcb8358,
      0x358a8b,
    ),
    colours(
      "warden",
      0x167778,
      0x16416c,
      0x7dede8,
      0xccc1a9,
      0xc08661,
      0x276bbc,
    ),
  ];
  return resident(
    { name, role: "Преподаватель", home, yaw, scale: 1.04, look: robes[index] },
    index + 21,
  );
}
