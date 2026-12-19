import * as T from "three";
import { shadow } from "../art";
import type { Season } from "../calendar";
import { floorHeight } from "../land";
import { portrait } from "../people/portraits";
import { palette, pattern } from "../people/palette";
import { Puppet } from "../people/rig";
import { prepare } from "../preparation";
import { centaurGlades } from "./forestPlan";
import { armour, sleeve, steed, type Colours } from "./centaurBody";
import { treasures } from "./centaurTools";

interface Keeper {
  name: string;
  bearing: number;
  colours: Colours;
  lines: string[];
}

const keepers: Keeper[] = [
  {
    name: "Яр",
    bearing: -2.55,
    colours: {
      job: "warden",
      coat: 0x165461,
      trim: 0x183054,
      scarf: 0xd75632,
      hair: 0x6a2a27,
      skin: 0xbc6740,
      eyes: 0x59bd81,
      pelt: 0x9c432b,
      mane: 0x422132,
      socks: 0xffdfb5,
      glow: 0xffab5a,
    },
    lines: [
      "Меня зовут Яр. Я охраняю тропу. Иди по широкой тропе до старого дуба. Там тебя ждёт Вега.",
      "Мой лук умеет петь. Стоит задеть тетиву, и из чащи мне отвечает сова.",
      "Знаешь, как тихо ходить по листьям? Я тоже пока не знаю. У меня четыре копыта!",
    ],
  },
  {
    name: "Вега",
    bearing: -2.85,
    colours: {
      job: "astronomer",
      coat: 0x4e347a,
      trim: 0x24316a,
      scarf: 0x369dab,
      hair: 0xe9daff,
      skin: 0x9d5338,
      eyes: 0x5780c7,
      pelt: 0x91a6cb,
      mane: 0xe1e6fa,
      socks: 0xeaf0ff,
      glow: 0x66eeff,
    },
    lines: [
      "Здравствуй! Я Вега. Я слушаю, как скрипит старый дуб. Он помнит, когда здесь ещё не было замка.",
      "У каждой звезды есть своя песня. Мой маленький небесный шар помогает мне их слушать.",
      "Я подарила имя новой звёздочке. Теперь на моей карте есть Крошка Хвостик.",
    ],
  },
  {
    name: "Тихон",
    bearing: Math.PI,
    colours: {
      job: "keeper",
      coat: 0x286251,
      trim: 0x3d302d,
      scarf: 0xb6b54d,
      hair: 0xc2a58b,
      skin: 0xe5a66c,
      eyes: 0x238776,
      pelt: 0x473238,
      mane: 0x1d1925,
      socks: 0xbd8260,
      glow: 0xffdb79,
    },
    lines: [
      "Меня зовут Тихон. Слышишь шорох? Это лес переворачивает страницу своей сказки.",
      "В моём фонаре спит солнечный лучик. Ночью он просыпается и светит заплутавшим путникам.",
      "За поворотом я нашёл два следа. А следом ещё два! Оказалось, я обошёл поляну по кругу.",
    ],
  },
];

const { clamp, smoothstep } = T.MathUtils;
function turn(angle: number) {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}

const sight = 39;

function* inhabit(info: Keeper, index: number) {
  const rig = new Puppet();
  const body = rig.joint(null, [0, 0, 0]);
  const { tail, legs } = yield* steed(rig, body, info.colours);
  yield;
  const chest = rig.joint(body, [0, 1.276, -0.634]);
  armour(rig, chest, info.colours);
  yield;
  const { head, eyes, mouth } = portrait(rig, chest, pattern(info.colours));
  yield;
  const free = sleeve(rig, chest, info.colours, -1);
  const carrying = sleeve(rig, chest, info.colours, 1);
  yield;
  const decorate = treasures(rig, chest, head, carrying.hand, info.colours);
  yield;
  const fit = rig.seasonalGeometry();
  const outfit = fit(palette(info.colours));
  const model = rig.finish(outfit.geometry);
  model.boundingSphere = new T.Sphere(new T.Vector3(0, 1.44, 0), 2.29);
  chest.scale.setScalar(1.154);
  const { x, z } = centaurGlades[index];
  const y = floorHeight(x, z);
  model.position.set(x, y, z);
  model.rotation.y = info.bearing;
  model.name = info.name;

  const shade = shadow(2.84, 4.35, 0.83);
  shade.position.set(x, y + 0.07, z);
  const slope = new T.Vector3(
    floorHeight(x - 0.5, z) - floorHeight(x + 0.5, z),
    1,
    floorHeight(x, z - 0.5) - floorHeight(x, z + 0.5),
  );
  shade.quaternion.setFromUnitVectors(
    new T.Vector3(0, 0, 1),
    slope.normalize(),
  );
  shade.rotateZ(info.bearing);

  let line = 0;
  let speaking = -Infinity;
  let arrived = -Infinity;
  let greeted = false;
  let previous = 0;
  let steps = 0;
  const inverse = new T.Quaternion();
  function update(
    time: number,
    player: T.Vector3,
    season: Season,
    distance: number,
  ) {
    model.visible = shade.visible = distance < sight;
    if (!model.visible) {
      greeted = false;
      return;
    }
    const dt = clamp(time - previous, 0, 0.085);
    previous = time;
    const t = time + index * 2.7;
    const breath = Math.sin(t * 1.78);
    const talk = time - speaking;
    const speakingNow = talk >= 0 && talk < 4.88 && distance < 5.64;
    if (distance < 6.65 && !greeted) {
      greeted = true;
      arrived = time;
    }
    if (distance > 9) {
      greeted = false;
    }
    const waveAge = time - arrived;
    const wave =
      smoothstep(waveAge, 0, 0.55) * (1 - smoothstep(waveAge, 1.58, 2.4));
    const greeting = Math.max(wave, speakingNow ? 0.31 : 0);
    outfit.setSeason(season);
    model.castShadow = distance < 19;
    const attention = 1 - smoothstep(distance, 4.1, 9.3);
    const goal = Math.atan2(x - player.x, z - player.z);
    // Stand three-quarters to a visitor so the horse and its four legs
    // are still visible. The shoulders and eyes complete the turn.
    const facing = goal + (index === 1 ? 0.83 : -0.91);
    const target = info.bearing + turn(facing - info.bearing) * attention;
    const change = clamp(
      turn(target - model.rotation.y) * (1 - Math.exp(-dt * 3.1)),
      -dt * 1.54,
      dt * 1.54,
    );
    model.rotation.y += change;
    shade.rotateZ(change);
    const turning = dt > 0 ? Math.min(1, Math.abs(change) / dt) : 0;
    steps += dt * (2 + turning * 7);
    const glance =
      clamp(turn(goal - model.rotation.y), -1.08, 1.08) * attention;
    const nod = speakingNow ? Math.sin(talk * 5.61) * 0.041 : 0;
    chest.position.y = 1.276 + 0.017 * breath;
    chest.rotation.set(
      0.023 * breath,
      glance * 0.43 + 0.044 * Math.sin(t),
      0.018 * Math.cos(t),
    );
    head.rotation.set(
      0.054 * breath + nod - 0.215 * attention,
      glance * 0.56 + 0.063 * Math.sin(t * 1.33),
      -0.072 * greeting,
    );
    eyes.scale.y = clamp(Math.abs((t % 3.61) - 1.51) * 13, 0.041, 1);
    mouth.scale.y = speakingNow ? 0.54 + 0.43 * Math.sin(talk * 17.2) : 0.018;

    free.shoulder.rotation.set(
      0.16 + 0.19 * greeting,
      0,
      -0.221 - 0.97 * greeting,
    );
    free.elbow.rotation.set(
      0.28 + 0.09 * breath,
      0,
      -0.083 - greeting * (1.71 + 0.36 * Math.sin(t * 8)),
    );
    free.hand.rotation.z = -0.08 + greeting * 0.24 * Math.cos(t * 7.9);
    carrying.shoulder.rotation.set(0.173, 0, 0.383);
    carrying.elbow.rotation.x = 1.06 + 0.048 * breath;
    inverse
      .copy(carrying.shoulder.quaternion)
      .multiply(carrying.elbow.quaternion)
      .invert();
    carrying.hand.quaternion.copy(inverse);
    decorate(t, greeting);

    tail.rotation.set(
      0.079 * Math.sin(t * 1.96),
      0.18 * breath,
      0.18 * Math.sin(t * 2.28) + 0.29 * Math.sin(t) ** 11,
    );
    const cos = Math.cos(model.rotation.y);
    const sin = Math.sin(model.rotation.y);
    // Each hoof follows the sloping ground. Turn in small alternating steps
    // and occasionally lift one foreleg while standing still.
    legs.forEach((leg, i) => {
      const ground = floorHeight(
        x + leg.x * cos + leg.z * sin,
        z + leg.z * cos - leg.x * sin,
      );
      const paw = i === index % 2 ? Math.max(0, Math.sin(t * 0.93)) ** 17 : 0;
      const step =
        Math.max(0, Math.sin(steps + Math.PI * (i === 0 || i === 3 ? 0 : 1))) *
        turning;
      const lift = Math.max(step, paw);
      leg.shoulder.scale.y = (1.15 + y - ground) / 1.15;
      leg.shoulder.rotation.x = (i < 2 ? 0.42 : -0.24) * lift;
      leg.knee.rotation.x = (i < 2 ? -0.95 : 0.68) * lift;
    });
  }
  function say(time: number, start: boolean) {
    const text = info.lines[line];
    if (start) {
      line = (line + 1) % info.lines.length;
      speaking = time;
    }
    return { name: info.name, text };
  }
  return { model, shade, update, say };
}

export function centaurs(scene: T.Scene) {
  const arrivals = keepers.map((info, index) => prepare(inhabit(info, index)));
  type Resident = ReturnType<(typeof arrivals)[number]["finish"]>;
  const dwellers = new Map<number, Resident>();
  let nearest: Resident | undefined;
  let now = 0;
  function update(time: number, pos: T.Vector3, season: Season) {
    now = time;
    nearest = undefined;
    let closest = 3.82;
    for (const [index, { x, z }] of centaurGlades.entries()) {
      const height = pos.y - floorHeight(x, z);
      const distance = Math.hypot(pos.x - x, height, pos.z - z);
      let keeper = dwellers.get(index);
      if (!keeper && distance < sight + 7) {
        if (distance >= sight) {
          arrivals[index].advance();
          continue;
        }
        keeper = arrivals[index].finish();
        scene.add(keeper.model, keeper.shade);
        dwellers.set(index, keeper);
      }
      if (keeper) {
        keeper.update(time, pos, season, distance);
        if (distance < closest && Math.abs(height) < 1.9) {
          nearest = keeper;
          closest = distance;
        }
      }
    }
  }
  return { update, nearby: (start = false) => nearest?.say(now, start) };
}
