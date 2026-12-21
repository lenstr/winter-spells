import { distance, type Point } from "../land";
import { cottageAt, cottageWalls } from "./cottagePlan";
import { wingBlocks, wingRoom, wingWalls } from "./wingPlan";

export const basinRadius = 41;
export const entrance = { x: 0, z: 25 };
export const throne = { x: 0, z: -11.45 };
export interface Obstacle extends Point {
  radius: number;
}

export const hallZ = -10.5;
export const gateZ = 7.8;
export const innerGateZ = -4.3;
export const backZ = -16.9;
export const rearAxis = 5.45;
export const rearRadius = 1.65;
export const rearLanding = backZ - 1.35;
export const rearRun = 4.2;
export const rearWidth = 3.8;
export const frontLanding = 10.06;
export const frontTread = 0.378;
export const frontSteps = 10;

export function stepRadius(index: number) {
  return 4.4 + index * 0.19;
}

export const palaceHalfWidth = 8.2;
export const doorRadius = 2.2;
export const galleryX = 3.6;
export const mosaicX = (galleryX + palaceHalfWidth) / 2;
export const mosaicZ = 1.23;
export const sides = [-1, 1];

export function mosaicAt(point: Point) {
  if (Math.hypot(Math.abs(point.x) - mosaicX, point.z - mosaicZ) <= 1.75) {
    return point.x < 0 ? "harp" : "coral";
  }
}

export interface Wall extends Point {
  width: number;
  depth: number;
}

function across(z: number, left: number, right: number): Wall {
  return { x: (left + right) / 2, z, width: right - left, depth: 0.46 };
}

function along(x: number, north: number, south: number): Wall {
  return { x, z: (north + south) / 2, width: 0.46, depth: south - north };
}

// The same wall segments define the stonework, the camera stops and
// swimming clearance. The rear passages lead towards the crab grotto.
export const palaceWalls: Wall[] = [
  ...[gateZ, innerGateZ].flatMap((z) => [
    across(z, -palaceHalfWidth, -doorRadius),
    across(z, doorRadius, palaceHalfWidth),
  ]),
  across(backZ, -3.8, 3.8),
  across(backZ, -palaceHalfWidth, -7.1),
  across(backZ, 7.1, palaceHalfWidth),
  ...sides.flatMap((side) => [
    along(side * palaceHalfWidth, backZ, -13.1),
    along(side * palaceHalfWidth, -9.2, -0.75),
    along(side * palaceHalfWidth, 2.85, gateZ),
    along(side * galleryX, innerGateZ, -1.35),
    along(side * galleryX, 3.8, gateZ),
  ]),
];

// Keep the edges of the raised landings solid all the way down to the
// sand. Their rails and the splayed steps get their own meshes.
const stairEdges = sides.flatMap((side) => [
  along(side * stepRadius(0), gateZ, frontLanding),
  ...Array.from({ length: frontSteps - 1 }, (_, index) => {
    const z = frontLanding + index * frontTread;
    return along(side * stepRadius(index + 1), z, z + frontTread);
  }),
  ...sides.map((hand) =>
    along(
      side * rearAxis + (hand * rearWidth) / 2,
      rearLanding - rearRun,
      backZ,
    ),
  ),
]);

export const lakeWalls = [
  ...palaceWalls,
  ...wingWalls,
  ...cottageWalls,
  ...stairEdges,
];

export const towerSites = sides.flatMap((side) => [
  { x: side * 4.5, z: gateZ, radius: 1.21, peak: 2.18 },
  { x: side * palaceHalfWidth, z: 4, radius: 1.17, peak: 0.71 },
  { x: side * palaceHalfWidth, z: backZ, radius: 1.41, peak: 2.86 },
]);

export const pillars = Array.from({ length: 6 }, (_, index) => {
  const angle = ((index + 0.5) * Math.PI * 2) / 6;
  return {
    x: 5.2 * Math.sin(angle),
    z: hallZ + 5.2 * Math.cos(angle),
    radius: 0.32,
  };
});

// Small circles follow the shell behind the throne, leaving both aisles open.
export const palaceBlocks: Obstacle[] = [
  ...wingBlocks,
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

export const royalFamily = [
  {
    name: "Лира",
    place: "Жемчужная тропа",
    position: { x: 1.85, z: 18.7 },
    greeting:
      "Я Лира. Видишь, как вспыхивают жемчужины? Они ведут к дворцовым воротам. Стражи узнают твой амулет и откроют их!",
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
      "Это Жемчужный дворец. Ночью я считаю его светящиеся окна. Каждый раз выходит на одно больше!",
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

export const sentries = [
  {
    name: "Страж Риф",
    place: "Ворота прилива",
    position: { x: -2.7, z: 10.05 },
    greeting:
      "Стой! Это же амулет воды… Отдать честь! Ворота, расступитесь перед гостем озера!",
    question: "Как найти короля?",
    reply:
      "Зажги две звезды под ногами. Слева за библиотекой ищи обсерваторию, справа за сокровищницей — бальный зал. Дозорных с красными фонарями обходи через тайные ходы у раковин!",
  },
  {
    name: "Страж Бриз",
    place: "Ворота прилива",
    position: { x: 2.7, z: 10.05 },
    greeting:
      "Добро пожаловать! Слышишь шёпот моря под сводами? Это волны рассказывают нам новости с берега.",
    question: "Что внутри дворца?",
    reply:
      "Под левой аркой можно сыграть на арфе, под правой — позвать рыбок. А знаешь, как проскользнуть мимо дозора? В каждом крыле есть стена с раковиной. Встань вплотную к ней!",
  },
];
export const court = [...royalFamily, ...sentries];
export type Member = (typeof court)[number];

export function swimObstacles(
  structures: readonly Obstacle[],
  members = court,
) {
  return [
    ...structures,
    ...members.map(({ position }) => {
      // The three swimmers change position even while the player is still.
      return {
        get x() {
          return position.x;
        },
        get z() {
          return position.z;
        },
        radius: position === throne ? 1.96 : 0.46,
      };
    }),
  ];
}

export function nearbyMember(
  point: Point,
  reach = 3.35,
  members = court,
  doors: readonly Wall[] = [],
) {
  let nearest: Member | undefined;
  for (const member of members) {
    const target = member.position;
    const gap = distance(target, point);
    if (
      gap >= reach ||
      (target === throne && (point.z <= throne.z || point.z >= innerGateZ))
    ) {
      continue;
    }
    if (acrossWall(point, target) || acrossWall(point, target, 0, doors)) {
      continue;
    }
    nearest = member;
    reach = gap;
  }
  return nearest;
}

export function underwaterLocation(point: Point, members = court) {
  const room = cottageAt(point) ?? wingRoom(point);
  if (room) {
    return room;
  }
  if (
    Math.abs(point.x) < palaceHalfWidth &&
    point.z < gateZ &&
    point.z > backZ
  ) {
    if (point.z < innerGateZ) {
      return "Тронный зал";
    }
    if (Math.abs(point.x) > galleryX) {
      return point.x < 0 ? "Зал золотой арфы" : "Коралловый сад";
    }
    return "Жемчужная галерея";
  }
  const close = nearbyMember(point, 8, members);
  if (close) {
    return close.place;
  }
  return Math.hypot(point.x, point.z) < 13
    ? "Жемчужный дворец"
    : "Лунное озеро";
}

// Separating axes for a line segment and an axis-aligned wall. Used for
// both conversation sightlines and paths with clearance for the swimmer.
export function acrossWall(
  a: Point,
  b: Point,
  gap = 0,
  walls: readonly Wall[] = lakeWalls,
) {
  const dx = (b.x - a.x) / 2;
  const dz = (b.z - a.z) / 2;
  for (const wall of walls) {
    const x = a.x + dx - wall.x;
    const z = a.z + dz - wall.z;
    // At the seam of off-centre gates, subtracting two world positions
    // can otherwise leave a line of sight a few ulps wide.
    const w = wall.width / 2 + gap + 1e-8;
    const d = wall.depth / 2 + gap + 1e-8;
    if (Math.abs(x) > w + Math.abs(dx) || Math.abs(z) > d + Math.abs(dz)) {
      continue;
    }
    if (Math.abs(x * dz - z * dx) <= w * Math.abs(dz) + d * Math.abs(dx)) {
      return true;
    }
  }
  return false;
}

function slideAlong(point: Point, walls: readonly Wall[]) {
  for (const wall of walls) {
    const x = point.x - wall.x;
    const z = point.z - wall.z;
    const dx = wall.width / 2 + 0.46 - Math.abs(x);
    const dz = wall.depth / 2 + 0.46 - Math.abs(z);
    if (dx <= 0 || dz <= 0) {
      continue;
    }
    if (dx < dz) {
      point.x += x < 0 ? -dx : dx;
    } else {
      point.z += z < 0 ? -dz : dz;
    }
  }
}

export function slideInBasin(
  point: Point,
  obstacles: readonly Obstacle[],
  doors: readonly Wall[] = [],
) {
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
  slideAlong(point, lakeWalls);
  slideAlong(point, doors);
}
