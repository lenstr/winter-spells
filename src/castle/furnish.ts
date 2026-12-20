import type { Group } from "three";
import { finish, studio } from "./furnishDetails";
import { atlas, garden } from "./furnishGarden";
import { post, tea } from "./furnishHearth";
import { clocks, music } from "./furnishTowers";

const west = [post, atlas, music];
const east = [tea, garden, clocks];

export function furnish(room: Group, side: -1 | 1, index: number) {
  const decor = studio(room);
  const arrange = (side < 0 ? west : east)[index];
  arrange(decor);
  finish(decor.fixed);
  let start = -Infinity;
  let previous = 0;
  function activate() {
    start = previous;
  }
  function update(time: number) {
    previous = time;
    const phase = Math.min(1, Math.max(0, (time - start) / 3));
    const magic = phase < 1 ? Math.sin(Math.PI * phase) ** 2 : 0;
    for (const animate of decor.motions) {
      animate(time, magic);
    }
  }
  update(0);
  return Object.assign(update, { activate });
}
