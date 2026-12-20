import * as T from "three";
import type { Season } from "./calendar";
import { floorHeight, meadowStart } from "./land";
import { centaurs } from "./estate/centaurs";
import { resident } from "./people";
import type { Look } from "./people/rig";
import { townX } from "./rail/journey";
import type { Point } from "./character/model";

export interface Challenger {
  index: number;
  actor: T.Object3D;
}

interface Conversation {
  name: string;
  text: string;
  rival?: Challenger;
}

interface Local {
  name: string;
  role: string;
  home: Point;
  yaw: number;
  scale: number;
  look: Look;
  lines: string[];
  counter?: boolean;
  bubbles?: boolean;
}

const town = townX(0);
function field(x: number, z: number): Point {
  return [x, floorHeight(x, z), z];
}

const neighbours: Local[] = [
  {
    name: "Тиша",
    role: "Чародей пузырей",
    home: [town + 1.94, 0, 4.96],
    yaw: 2.22,
    scale: 0.87,
    look: {
      job: "pupil",
      coat: 0x168895,
      trim: 0x1d3f67,
      scarf: 0xffae19,
      hair: 0x872d20,
      skin: 0xffba86,
      eyes: 0x3f8153,
    },
    bubbles: true,
    lines: [
      "Видишь пузырьки? Я загадал одно желание, а фонтан выдал целую сотню!",
      "От фонтана налево — Цветочный рынок, направо — Сад бабочек. Если стоять спиной к поезду!",
      "Самый большой пузырь однажды унёс мою шапку. С тех пор тренируюсь без неё.",
    ],
  },
  {
    name: "Флора Мак",
    role: "Цветочница",
    home: [town - 39.14, 0, -4.02],
    yaw: -2.06,
    scale: 0.99,
    look: {
      job: "mentor",
      coat: 0xc83759,
      trim: 0x6a2443,
      scarf: 0xffc539,
      hair: 0x88321c,
      skin: 0xc9774b,
      eyes: 0x527a52,
    },
    lines: [
      "Заходи на рынок! Первая лавка с букетами — моя. Я научила ромашки поворачиваться к улыбке.",
      "Звёздный мёд собирают по ночам. Представляешь, какие у пчёл крошечные фонарики?",
      "Дойди до конца ряда и посмотри вверх. Там над Цветогорьем плывут воздушные шары!",
    ],
  },
  {
    name: "Мирон Колос",
    role: "Мельник",
    home: [town + 2.67, 0, -22.74],
    yaw: -2.47,
    scale: 1.08,
    look: {
      job: "keeper",
      coat: 0xbd6223,
      trim: 0x633221,
      scarf: 0x93d296,
      hair: 0x4c291e,
      skin: 0xe69661,
      eyes: 0x647281,
    },
    lines: [
      "Я мелю муку для пирожных. Когда ветер дует с гор, тесто поднимается до самого потолка!",
      "Слышишь, как скрипит мельница? Это она напевает старую песню ветра.",
      "За мельницей начинается Аллея фонарей. Ищи там дорогу к воздушным шарам.",
    ],
  },
  {
    name: "Лиля Роса",
    role: "Хранительница сада",
    home: [town + 39.14, 0, -4.01],
    yaw: 2.08,
    scale: 0.96,
    look: {
      job: "astronomer",
      coat: 0x4e8f4e,
      trim: 0x144754,
      scarf: 0xff8b9b,
      hair: 0x391c28,
      skin: 0xa85c40,
      eyes: 0x714225,
    },
    lines: [
      "В саду живёт бабочка, которая считает себя цветком. Весь день сидит на одном месте!",
      "Иди под аркой до пруда. Бабочки любят кружиться над водой и разглядывать свои крылья.",
      "Видишь беседку? Когда идёт дождь, в ней собирается целый хоровод бабочек.",
    ],
  },
  {
    name: "Семён Чабрец",
    role: "Чайный мастер",
    home: [town - 24.94, 0, -7.9],
    yaw: -Math.PI / 2,
    scale: 1.01,
    look: {
      job: "librarian",
      coat: 0x346955,
      trim: 0x252c39,
      scarf: 0xffce6e,
      hair: 0x84472d,
      skin: 0xea9c69,
      eyes: 0x5050a1,
    },
    counter: true,
    lines: [
      "Добро пожаловать! Я как раз нашёл рецепт чая, который пахнет любимым днём рождения.",
      "Попробуй добавить в чай ложечку звёздного мёда. Главное, не перепутай с лунным зельем!",
      "Мой чайник свистит мелодию поезда. Иногда вся площадь бежит на вокзал!",
    ],
  },
  {
    name: "Веста Искра",
    role: "Мастерица чудес",
    home: [town + 24.94, 0, -7.9],
    yaw: Math.PI / 2,
    scale: 1.03,
    look: {
      job: "mentor",
      coat: 0x76419b,
      trim: 0x311e53,
      scarf: 0x52d5ef,
      hair: 0xe8c59d,
      skin: 0x995137,
      eyes: 0x609294,
    },
    counter: true,
    lines: [
      "Заглядывай в Лавку чудес! Сегодня в витрине — звёздная пыль и сон в маленькой бутылочке.",
      "У меня был компас, который показывал путь к сокровищам. Он всё время указывал на чайную.",
      "Моя любимая вещь здесь — невидимая шляпа. Только я опять её потеряла.",
    ],
  },
  {
    name: "Лада Жемчужина",
    role: "Собирательница ракушек",
    home: [townX(1) - 40.1, 0, -7],
    yaw: -Math.PI / 2,
    scale: 0.94,
    look: {
      job: "pupil",
      coat: 0x167984,
      trim: 0x1e435f,
      scarf: 0xffaa78,
      hair: 0x5d241c,
      skin: 0xb56b44,
      eyes: 0x245d65,
    },
    lines: [
      "Приложи ракушку к уху. Моя вчера насвистывала гудок паровоза!",
      "А вон та жемчужина росла целых сто лет. Как думаешь, сколько ей ещё расти до Луны?",
      "Я меняю ракушки на истории. Расскажешь, что видно со спины грифона?",
    ],
  },
  {
    name: "Финн",
    role: "Садовник кораллов",
    home: [townX(1) + 40.1, 0, -7],
    yaw: Math.PI / 2,
    scale: 0.88,
    look: {
      job: "pupil",
      coat: 0x7143a1,
      trim: 0x2d1f58,
      scarf: 0x8fe6cb,
      hair: 0xeeae64,
      skin: 0xf3be8a,
      eyes: 0x74324f,
    },
    lines: [
      "Это мой коралловый сад. Его поливает прилив, а я читаю ему сказки.",
      "Однажды я посадил тут морскую звезду. Наутро она уползла на ярмарку!",
      "Если увидишь с кораблика дельфинов, помаши им от меня!",
    ],
  },
  {
    name: "Нора Ветрова",
    role: "Смотрительница маяка",
    home: [townX(1) - 1.9, 0, -21.9],
    yaw: -2.02,
    scale: 1.07,
    look: {
      job: "mentor",
      coat: 0x24386c,
      trim: 0x101d45,
      scarf: 0xe7a448,
      hair: 0xc3b5a1,
      skin: 0x965336,
      eyes: 0x566299,
    },
    lines: [
      "Хочешь увидеть дельфинов? Иди по длинному причалу до самого конца. Там тебя ждёт кораблик.",
      "Когда над бухтой туман, я зажигаю маяк. У каждого кораблика есть своя дорога домой.",
      "У наших часов есть секрет. По ним можно узнать, когда Луна заглянет в море.",
    ],
  },
  {
    name: "Майя",
    role: "Исследовательница лугов",
    home: field(-1.96, 264.13),
    yaw: -2.18,
    scale: 0.86,
    look: {
      job: "skater",
      coat: 0x9c378a,
      trim: 0x351b49,
      scarf: 0x89e2cc,
      hair: 0x43241e,
      skin: 0xcf7a55,
      eyes: 0x7d5634,
    },
    lines: [
      "По мощёной дорожке дойдёшь до указателя. Поверни к деревянной арке, и ты в Запретном лесу. Передай привет Яру!",
      "У меня в гербарии семь видов клевера. А с четырьмя листочками пока ни одного.",
      "С высоты видно, как ветер бежит по траве. Похоже на волны!",
    ],
  },
  {
    name: "Яша",
    role: "Повелитель пузырей",
    home: field(13.13, 262.48),
    yaw: 1.73,
    scale: 0.91,
    look: {
      job: "pupil",
      coat: 0xd54d23,
      trim: 0x5d2045,
      scarf: 0xffcf3c,
      hair: 0xd0873f,
      skin: 0xffc99c,
      eyes: 0x298283,
    },
    bubbles: true,
    lines: [
      "Я тренируюсь пускать пузыри. А ты сможешь догнать самый высокий на грифоне?",
      "Когда мимо идёт поезд, пузыри летят за ним целой стайкой.",
      "Один пузырь я назвал Капитаном. Он уже третий раз облетает луг!",
    ],
  },
  {
    name: "Клим Волна",
    role: "Смотритель лугов",
    home: field(40.43, 232.05),
    yaw: -0.86,
    scale: 1.06,
    look: {
      job: "warden",
      coat: 0x24649b,
      trim: 0x172748,
      scarf: 0xf37f30,
      hair: 0xcebc9d,
      skin: 0xc07847,
      eyes: 0x456aa8,
    },
    lines: [
      "Слышишь, как звенят колокольчики на лугу? Я их каждое утро настраиваю.",
      "Мой колокольчик умеет звонить под водой. Только рыбы каждый раз просят потише!",
      "За цветами есть полянка, где можно позвать грифона.",
    ],
  },
];

// A shared, single draw for the stream of bubbles beside each young magician.
function bubbles(parent: T.Group) {
  const count = 7;
  const geometry = new T.SphereGeometry(1, 12, 8);
  const surface = new T.MeshPhongMaterial({
    color: 0x96edff,
    specular: 0xffffff,
    shininess: 22,
    transparent: true,
    opacity: 0.54,
    depthWrite: false,
  });
  const drops = new T.InstancedMesh(geometry, surface, count);
  drops.frustumCulled = false;
  parent.add(drops);
  const transform = new T.Matrix4();
  return (time: number) => {
    for (let i = 0; i < count; i++) {
      const age = (time * 0.28 + i / count) % 1;
      const radius = (0.065 + 0.029 * (i % 3)) * Math.sin(age * Math.PI) ** 0.4;
      transform.makeScale(radius, radius, radius);
      transform.setPosition(
        0.54 + 0.63 * age + 0.13 * Math.sin(age * 10 + i),
        0.73 + age * 2.22,
        -0.23 + 0.23 * Math.cos(age * 7 + i),
      );
      drops.setMatrixAt(i, transform);
    }
    drops.instanceMatrix.needsUpdate = true;
  };
}

function meet(scene: T.Scene, info: Local, index: number) {
  const pose = { ...info };
  const actor = resident(pose, index + 30);
  const animate = info.bubbles ? bubbles(actor.root) : undefined;
  scene.add(actor.root);
  let sidestep: number | undefined;
  let speakingSince = -Infinity;
  let previous: Season | undefined;
  let line = 0;

  function update(
    time: number,
    pos: T.Vector3,
    season: Season,
    distance: number,
  ) {
    if (distance > 38) {
      actor.root.visible = false;
      speakingSince = -Infinity;
      return;
    }
    if (previous !== season) {
      actor.setSeason(season);
      previous = season;
    }
    // Keep a clear path when the player walks straight through a greeting.
    // Pick a side once on approach so passing the centre never flips the pose.
    const [x, y, z] = info.home;
    const feet = actor.root.position;
    if (!info.counter) {
      if (distance < 1.4) {
        sidestep ??= Math.atan2(pos.z - z, x - pos.x);
        const offset = 0.93 * (1 - T.MathUtils.smoothstep(distance, 0.42, 1.4));
        feet.x = x + Math.sin(sidestep) * offset;
        feet.z = z + Math.cos(sidestep) * offset;
        feet.y = z > meadowStart ? floorHeight(feet.x, feet.z) : y;
      } else if (sidestep !== undefined) {
        feet.set(x, y, z);
        sidestep = undefined;
      }
    }

    const age = time - speakingSince;
    const talking = age >= 0 && age < 5 && distance < 5;
    pose.yaw = talking ? Math.atan2(feet.x - pos.x, feet.z - pos.z) : info.yaw;
    actor.update(time, pos, talking ? age : -1);
    animate?.(time);
  }

  function say(time: number, start: boolean) {
    const text = info.lines[line];
    if (start) {
      line = (line + 1) % info.lines.length;
      speakingSince = time;
    }
    return { name: info.name, text };
  }
  return { update, say };
}

export function locals(scene: T.Scene) {
  const keepers = centaurs(scene);
  const crowd = new Map<Local, ReturnType<typeof meet>>();
  let closest: ReturnType<typeof meet> | undefined;
  let now = 0;

  function update(time: number, pos: T.Vector3, season: Season) {
    keepers.update(time, pos, season);
    now = time;
    closest = undefined;
    let closestDistance = Infinity;
    // Build at most one new rig per frame, prioritising the closest resident.
    let newcomer: Local | undefined;
    let threshold = 36 ** 2;
    for (const info of neighbours) {
      if (crowd.has(info)) {
        continue;
      }
      const [x, y, z] = info.home;
      const distance = (x - pos.x) ** 2 + (y - pos.y) ** 2 + (z - pos.z) ** 2;
      if (distance < threshold) {
        threshold = distance;
        newcomer = info;
      }
    }
    if (newcomer) {
      crowd.set(newcomer, meet(scene, newcomer, neighbours.indexOf(newcomer)));
    }

    for (const [info, person] of crowd) {
      const [x, y, z] = info.home;
      const distance = Math.hypot(x - pos.x, y - pos.y, z - pos.z);
      person.update(time, pos, season, distance);
      if (distance >= closestDistance || Math.abs(pos.y - y) > 1.65) {
        continue;
      }
      if (
        info.counter &&
        (Math.abs(pos.x - town) < 21 || Math.abs(pos.z - z) > 2.02)
      ) {
        continue;
      }
      if (distance <= (info.counter ? 3.8 : 3.05)) {
        closestDistance = distance;
        closest = person;
      }
    }
  }

  return {
    update,
    pose: keepers.pose,
    nearby(start = false): Conversation | undefined {
      return keepers.nearby(start) ?? closest?.say(now, start);
    },
  };
}
