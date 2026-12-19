import { ramparts } from "./castle/ramparts";
import { Details } from "./castle/details";
import { buildClock } from "./castle/dial";
import { makePaints } from "./castle/paints";
import { buildSpires } from "./castle/spires";
import { buildStairs } from "./castle/stairs";
import { Mason } from "./castle/stonework";

export function createCastle() {
  const masonry = new Mason();
  const paints = makePaints(() => masonry.random());
  const details = new Details(masonry, paints);
  const clock = buildClock(details);
  buildStairs(details);
  const root = masonry.finish("Лунный замок", true);
  root.add(clock.hour, clock.minute);

  // The skyline sits mostly outside the key light's shadow camera.
  buildSpires(details);
  root.add(masonry.finish("Башни и галереи"));
  ramparts(details);
  root.add(masonry.finish("Боковые стены", true));
  function update(time: number, midnight = 0) {
    paints.wind.value = time;
    clock.update(time, midnight);
  }
  return { root, update };
}
