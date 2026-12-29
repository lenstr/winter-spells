import * as T from "three";
import { seat, doorstep, meetingFor } from "ref/friendship/scene";
import { rim } from "ref/friendship/underwater";
import { moonPool } from "ref/friendship/dive";
import { pastryBasket } from "ref/friendship/story";
import { Pack } from "./pack";
import { marker } from "./towns";

declare function saveGuide(name: string, guide: object): Promise<void>;
declare function saveData(name: string, content: string): Promise<void>;

// The dialogues, clues and steps of the story are written by hand in
// assets/data/friendship.json. Only the drawn buns come from the reference.
async function buns() {
  const pastry = document.createElement("section");
  pastry.innerHTML = pastryBasket();
  for (const [index, bun] of pastry.querySelectorAll("svg").entries()) {
    bun.setAttribute("width", "180");
    bun.setAttribute("height", "152");
    bun.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    await saveData("pastry" + index + ".svg", bun.outerHTML + "\n");
  }
}

export async function friendship() {
  const pack = new Pack();
  const chair = seat();
  chair.frost.visible = false;
  await pack.model("seat", chair.root);
  chair.frost.visible = true;
  await pack.model("seat_winter", chair.root);
  const yard = doorstep();
  const { root, kitten, bowl } = yard;
  root.remove(kitten.root, bowl);
  bowl.visible = true;
  await pack.model("bowl", bowl, { local: true, merge: true });
  await pack.model("shadow", root, { local: true });
  const border = rim();
  await pack.model("frost", border);
  const lake = new T.Mesh(
    new T.CircleGeometry(moonPool.radius, 72).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial(),
  );
  await pack.model("pool", lake);
  await pack.write("friendship");
  const people = [];
  for (const [name, season] of [
    ["Эмма", "autumn"],
    ["Эмма", "winter"],
    ["Соня", "autumn"],
  ] as const) {
    const fixture = meetingFor(name)!;
    fixture.prepare(season);
    people.push({
      name,
      season,
      position: fixture.position.toArray(),
      yaw: fixture.motion.yaw,
    });
  }
  await saveGuide("friendship", {
    moonPool,
    people,
    kitten: marker("yard", root),
    bowl: marker("bowl", bowl),
  });
  await buns();
}
