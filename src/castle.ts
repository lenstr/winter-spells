import { ramparts, terrace } from "./castle/ramparts";
import { Details } from "./castle/details";
import { buildClock } from "./castle/dial";
import { makePaints } from "./castle/paints";
import { rotundas } from "./castle/skyline";
import { buildSpires } from "./castle/spires";
import { buildStairs } from "./castle/stairs";
import { Mason } from "./castle/stonework";
import { college } from "./castle/college";

export function createCastle() {
  const masonry = new Mason();
  const paints = makePaints(() => masonry.random());
  const details = new Details(masonry, paints);
  const clock = buildClock(details);
  buildStairs(details);
  const root = masonry.finish("Лунный замок", true);
  root.add(clock.hour, clock.minute);

  buildSpires(details);
  ramparts(details);
  terrace(details);
  rotundas(details);
  root.add(masonry.finish("Аркада часов", true));

  // The door in the south face of the library is the only opening onto
  // the court. No part of the outer skin can be seen through it from within.
  college(details);
  const shell = masonry.finish("Библиотека и учебные корпуса");
  root.add(shell);
  function lookOutside(fromHall: boolean) {
    shell.visible = !fromHall;
  }

  function update(time: number, midnight = 0) {
    paints.wind.value = time;
    clock.update(time, midnight);
  }
  return { root, update, lookOutside, paints };
}
