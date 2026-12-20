import { Group, MathUtils, Vector3 } from "three";
import { shadow } from "../art";
import type { Season } from "../calendar";
import { lathe, Parts } from "../character/model";
import { createKitten } from "../kitten";
import { pier, sites } from "../land";
import type { Motion } from "../people/stroll";
import type { Friend } from "./story";

// Stay clear of the over-the-shoulder camera on the straight walk from
// the map arrival point to the ice opening. Return to the deck at thaw.
const winterSeat = new Vector3(sites.lake.x + 0.6, 0, pier.south + 1.75);
const deckSeat = new Vector3(pier.east - 1.05, 0, pier.south - 0.16);
const bells = new Vector3(24.6, 0, 1.2);
const entrance = new Vector3(17.48, 0, 2.48);

function lakeside(season: Season) {
  return season === "winter" ? winterSeat : deckSeat;
}

export function meetingFor(name: string) {
  const id: Friend | undefined =
    name === "Эмма" ? "emma" : name === "Соня" ? "sonya" : undefined;
  if (!id) {
    return;
  }
  const site = id === "emma" ? sites.lake : sites.bells;
  const position = new Vector3();
  const motion: Motion = {
    speed: 0,
    skating: false,
    resting: 0,
    attentive: false,
    sad: true,
    seated: id === "emma",
    yaw: 0,
  };
  function prepare(season: Season) {
    position.copy(id === "emma" ? lakeside(season) : bells);
    motion.yaw = Math.atan2(position.x - site.x, position.z - site.z);
  }
  return { id, position, prepare, motion };
}

// In winter the wooden jetty gives way to ice. A low mooring bollard
// keeps the same seat height on both surfaces, even after a date change.
function seat() {
  const root = new Group();
  root.name = "Тумба у пристани";
  const wood = new Parts();
  wood.add(
    lathe(
      [
        [-0.19, 0.18],
        [-0.01, 0.18],
        [0, 0.375],
        [0.081, 0.374],
        [0.119, 0.287],
        [0.173, 0.195],
        [0.398, 0.195],
        [0.44, 0.318],
        [0.495, 0.327],
        [0.524, 0.348],
        [0.526, 0.001],
      ],
      18,
    ),
    0x7d432d,
  );
  for (const height of [0.089, 0.44]) {
    wood.add(
      lathe(
        [
          [height, 0.349],
          [height + 0.042, 0.345],
        ],
        18,
      ),
      0xbb782c,
      "gold",
    );
  }
  wood.attach(root);
  const shade = shadow(1.63, 1.64);
  shade.position.y = 0.039;
  const frost = new Group();
  wood.oval([0, 0.514, 0], [0.371, 0.047, 0.371], 0xe9f8ff);
  wood.attach(frost);
  root.add(frost, shade);
  return { root, frost };
}

function doorstep() {
  const root = new Group();
  root.position.copy(entrance);
  root.rotation.y = -1.08;
  const kitten = createKitten();
  kitten.root.name = "Рыжик";
  kitten.root.scale.setScalar(0.91);
  kitten.setSeason("autumn");
  const shade = shadow(1.16, 1.62);
  shade.position.y = 0.025;
  const bowl = new Group();
  bowl.name = "Мисочка Рыжика";
  bowl.position.z = -0.417;
  const dish = new Parts();
  dish.add(
    lathe(
      [
        [0, 0.131],
        [0.019, 0.14],
        [0.1, 0.176],
        [0.119, 0.172],
        [0.116, 0.142],
        [0.044, 0.101],
        [0.042, 0.001],
      ],
      18,
    ),
    0x147881,
    "gloss",
  );
  dish.add(
    lathe(
      [
        [0.08, 0.17],
        [0.094, 0.176],
      ],
      18,
    ),
    0xffbe55,
    "gold",
  );
  for (let i = 0; i < 9; i++) {
    dish.oval(
      [
        0.081 * Math.sin(i * 2.4),
        0.106 + 0.014 * Math.cos(i),
        0.082 * Math.cos(i * 2.4),
      ],
      [0.064, 0.049, 0.044],
      i % 2 ? 0xf6c999 : 0xe99546,
      "satin",
      0.51 * i,
      8,
      4,
    );
  }
  dish.attach(bowl);
  root.add(kitten.root, shade, bowl);
  return { root, kitten, bowl };
}

export function friendshipScene(parent: Group) {
  let bench: ReturnType<typeof seat> | undefined;
  let cat: ReturnType<typeof doorstep> | undefined;
  let meal = 0;
  let previous = 0;
  return (
    time: number,
    hero: Vector3,
    season: Season,
    showFriends: boolean,
    fed: boolean,
  ) => {
    const position = lakeside(season);
    const nearLake = showFriends && hero.distanceToSquared(position) < 70 ** 2;
    const nearDoor = showFriends && hero.distanceToSquared(entrance) < 36 ** 2;
    if (nearLake && !bench) {
      bench = seat();
      parent.add(bench.root);
    }
    if (bench) {
      bench.root.position.copy(position);
      bench.root.visible = nearLake;
      bench.frost.visible = season === "winter";
    }
    if (nearDoor && !cat) {
      cat = doorstep();
      parent.add(cat.root);
    }
    if (cat) {
      cat.root.visible = nearDoor;
      if (nearDoor) {
        const dt = Math.max(0, time - previous);
        previous = time;
        meal = fed ? MathUtils.damp(meal, 1, 6, dt) : 0;
        cat.bowl.visible = fed;
        cat.bowl.scale.setScalar(Math.max(0.01, meal));
        cat.kitten.update(time, 0);
        cat.kitten.root.rotation.y = (1 - meal) * 0.36 * Math.sin(time);
      }
    }
  };
}
