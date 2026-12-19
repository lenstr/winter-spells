import { TownPlan, landmarks, type TownObstacle } from "../rail/townPlan";
import { quayObstacles } from "./quayPlan";

export const harbourStops = {
  platform: landmarks.platform,
  moon: { x: 0, z: 5, angle: 0, title: "Лунные часы", icon: "stars" },
  promenade: { x: 0, z: -21, angle: 0, title: "Набережная", icon: "waves" },
  beacon: { x: -10, z: -28.5, angle: 0, title: "Маяк", icon: "spark" },
  pier: { x: 13, z: -44, angle: -Math.PI / 2, title: "Причал", icon: "boat" },
  shells: {
    x: -38,
    z: -7,
    angle: Math.PI / 2,
    title: "Ярмарка ракушек",
    icon: "shell",
  },
  coral: {
    x: 38,
    z: -7,
    angle: -Math.PI / 2,
    title: "Сад кораллов",
    icon: "heart",
  },
};
export type HarbourStop = keyof typeof harbourStops;
export const harbourKeys = Object.keys(harbourStops) as HarbourStop[];

function water(
  left: number,
  right: number,
  near: number,
  far: number,
): TownObstacle {
  return {
    x: (left + right) / 2,
    z: (near + far) / 2,
    halfX: (right - left) / 2,
    halfZ: (near - far) / 2,
  };
}

// Shape the water as solid obstacles for the route planner, keeping
// the two boardwalks and the apron of the lighthouse clear.
export function harbourPlan() {
  const blocks: TownObstacle[] = [
    ...quayObstacles,
    { x: 0, z: 0, radius: 3.01 },
    water(-53, -13, -25, -30),
    water(-7, 10, -25, -30),
    water(-53, -15.1, -30, -38),
    water(-4.9, 10, -30, -38),
    water(-53, 10, -38, -48),
    water(16, 53, -25, -48),
    water(-53, 53, -48, -76),
  ];
  for (const side of [-1, 1]) {
    blocks.push({ x: side * 22.75, z: -1.3, halfX: 3.73, halfZ: 16.68 });
    for (let i = 0; i < 5; i++) {
      blocks.push({ x: side * 17.84, z: -17.2 + 8.13 * i, radius: 0.78 });
    }
  }
  return new TownPlan(blocks, []);
}
