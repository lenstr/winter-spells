import { randomSequence } from "../random";
import { roadAt } from "./road";

const lamps = [86, 102, 118, 134, 150, 166, 182].map((x, i) => {
  const { y, z } = roadAt(x);
  const side = i % 2 ? 1 : -1;
  return { x, y, z: z + side * 3.65, radius: 0.39, height: 2.45 };
});

function outcrops() {
  const random = randomSequence(10023);
  const rocks = [];
  for (const side of [-1, 1]) {
    for (let x = 89; x < 187; x += 2.25 + 4.1 * random()) {
      if (random() < 0.2) {
        continue;
      }
      const z = roadAt(x).z + side * (11.8 + random() * 4.3);
      const radius = 1.25 + random() * 2.39;
      const height = radius * (0.66 + random() * 1.34);
      rocks.push({ x, z, radius, height });
    }
  }
  return rocks;
}

// The rocks and lamps must be solid before either player sees the pass.
export const passRocks = outcrops();
export const passLights = lamps;
const obstacles = [...lamps, ...passRocks];

export function passObstacle(
  x: number,
  z: number,
  margin: number,
  height: number,
) {
  for (const item of obstacles) {
    if (
      height < item.height &&
      (x - item.x) ** 2 + (z - item.z) ** 2 < (margin + item.radius) ** 2
    ) {
      return true;
    }
  }
  return false;
}
