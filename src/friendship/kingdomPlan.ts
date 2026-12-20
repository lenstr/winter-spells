import { distance, type Point } from "../land";

export const basinRadius = 41;
export const entrance = { x: 0, z: 25 };
export const throne = { x: 0, z: -2.45 };
export interface Obstacle extends Point {
  radius: number;
}

export const hallZ = -1.5;
export const gateZ = 7.8;
export const sides = [-1, 1];

export const towerSites = sides.flatMap((side) => [
  { x: side * 4.5, z: gateZ, radius: 1.21, peak: 2.18 },
  { x: side * 9, z: 4, radius: 1.17, peak: 0.71 },
  { x: side * 6.5, z: -5.4, radius: 1.41, peak: 2.86 },
]);

export const pillars = Array.from({ length: 6 }, (_, index) => {
  const angle = ((index + 0.5) * Math.PI * 2) / 6;
  return {
    x: 5.2 * Math.sin(angle),
    z: hallZ + 5.2 * Math.cos(angle),
    radius: 0.32,
  };
});

// Only structures crossing the swim plane need a collider. A chain of
// small circles follows the shell behind the throne, leaving both aisles open.
export const palaceBlocks: Obstacle[] = [
  ...towerSites.map(({ x, z, radius }) => ({ x, z, radius })),
  ...pillars,
  ...sides.map((side) => ({
    x: side * 1.155,
    z: throne.z - 0.063,
    radius: 0.221,
  })),
  ...[-2.4, -1.8, -1.2, -0.6, 0, 0.6, 1.2, 1.8, 2.4].map((x) => ({
    x,
    z: throne.z - 1.245 + 0.053 * x * x,
    radius: 0.37,
  })),
];

export const court = [
  {
    name: "Лира",
    place: "Жемчужная тропа",
    position: { x: 1.85, z: 18.7 },
    greeting:
      "Я Лира. Смотри, как жемчужины загораются одна за другой! Плыви за ними через большую арку и попадёшь к королю.",
    question: "А как вернуться?",
    reply:
      "Амулет помнит, где начался твой путь. Нажми «Всплыть», и течение отнесёт тебя туда.",
  },
  {
    name: "Янтарка",
    place: "Янтарный грот",
    position: { x: -29, z: 14.5 },
    greeting:
      "Тише… Слышишь, как поёт вода в каменной арке? Это мой любимый уголок озера.",
    question: "Где твоя сестра?",
    reply:
      "Коралла живёт у розовой арки, на другом краю рифа. Отсюда плыви мимо дворца и дальше, до розовых жемчужин.",
  },
  {
    name: "Коралла",
    place: "Розовый риф",
    position: { x: 29, z: -14.5 },
    greeting:
      "Добро пожаловать в мой сад! Видишь, как кружатся рыбки? Я называю этот танец «Морской вальс».",
    question: "Что за башни вдали?",
    reply:
      "Это Жемчужный дворец. Его окна светятся даже ночью. Попробуй проплыть между башнями и заглянуть в тронный зал!",
  },
  {
    name: "Король Нерей",
    place: "Тронный зал",
    position: throne,
    greeting:
      "Добро пожаловать! С берега наше озеро кажется совсем маленьким. А здесь, в глубине, даже башни растут, как кораллы.",
    question: "Что посмотреть в озере?",
    reply:
      "У двух дальних арок живут сёстры Янтарка и Коралла. Загляни к ним в гости. У каждой свой волшебный сад.",
  },
];
export type Member = (typeof court)[number];

export function swimObstacles(palaceBlocks: readonly Obstacle[]) {
  return [
    ...palaceBlocks,
    ...court.map(({ position }) => ({
      ...position,
      radius: position === throne ? 1.96 : 0.46,
    })),
  ];
}

export function nearbyMember(point: Point, reach = 3.35) {
  return court.find(
    ({ position }) =>
      distance(position, point) < reach &&
      (position !== throne || point.z > throne.z),
  );
}

export function underwaterLocation(point: Point) {
  const close = court.find(({ position }) => distance(position, point) < 8);
  if (close) {
    return close.place;
  }
  return Math.hypot(point.x, point.z) < 13
    ? "Жемчужный дворец"
    : "Лунное озеро";
}

export function slideInBasin(point: Point, obstacles: readonly Obstacle[]) {
  const radius = Math.hypot(point.x, point.z);
  if (radius > basinRadius) {
    point.x *= basinRadius / radius;
    point.z *= basinRadius / radius;
  }
  for (const obstacle of obstacles) {
    const gap = distance(point, obstacle);
    const clearance = obstacle.radius + 0.46;
    if (gap < clearance) {
      const scale = clearance / (gap || 1);
      point.x = obstacle.x + (point.x - obstacle.x) * scale;
      point.z = obstacle.z + (gap ? point.z - obstacle.z : 1) * scale;
    }
  }
}

export function exchange(member: Member) {
  const button = (action: string, label: string) =>
    '<button class="cta" data-action="' + action + '">' + label + "</button>";
  const ask = button("ask", member.question);
  return `<div id="friend-story" class="reef-talk"><div class="summary">${member.place}</div>
    <p aria-live="polite">${member.greeting}</p>
    <div class="choices">${ask}${button("close", "До встречи!")}${button("reef-exit", "Всплыть")}</div></div>`;
}
