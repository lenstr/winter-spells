import * as T from "three";
import { Scenery } from "ref/art";
import { cottage, lodgeDoor } from "ref/estate/buildings";
import { apothecary } from "ref/estate/apothecary";
import { windmill } from "ref/estate/mill";
import { ingredients } from "ref/alchemy";
import { vial } from "ref/brewing";
import { Pack } from "./pack";
import { localFrame, seasonal } from "./estate";
import { marker } from "./academy";

declare function saveGuide(name: string, guide: object): Promise<void>;
declare function saveData(name: string, source: string): Promise<void>;

async function formula() {
  await saveData(
    "ingredients.json",
    JSON.stringify(ingredients, null, 2) + "\n",
  );
  for (const [index, ingredient] of ingredients.entries()) {
    const doc = document.createElement("template");
    doc.innerHTML = vial(index);
    const svg = doc.content.querySelector("svg")!;
    svg.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    svg.setAttribute("width", "216");
    svg.setAttribute("height", "264");
    await saveData(
      "vial-" + ingredient.key + ".svg",
      svg.outerHTML.replace(/[ \t]+$/gm, ""),
    );
  }
}

export async function lodges() {
  const pack = new Pack();
  const parts = new Map<string, T.Group>();
  const fixtures: object[] = [];
  function shopPart(key: string, set: Scenery) {
    const group = parts.get(key) ?? new T.Group();
    set.bake(group);
    parts.set(key, group);
  }
  Object.assign(globalThis, { shopPart });
  const terrain = new T.Group();
  const { cabin } = cottage(terrain);
  const door = new Scenery();
  lodgeDoor(door);
  shopPart("arch", door);
  for (const [i, child] of cabin.children.entries()) {
    const key = child.name || "leaf" + i;
    await pack.model(key, child, { local: true, merge: true });
  }
  const lab = apothecary(cabin);
  await pack.model("rug", lab.room.children[0], { local: true });
  windmill(terrain);
  const mill = terrain.children.at(-1)!;
  const rotor = mill.getObjectByName("sails")!;
  const interior = mill.getObjectByName("millworks")!;
  const seen = new Set<string>();
  for (const part of [rotor, ...interior.children]) {
    if (!part.name) {
      continue;
    }
    fixtures.push(marker(part.name, part));
    if (!seen.has(part.name)) {
      await seasonal(
        pack,
        part.name,
        localFrame(part.clone(), ...part.position.toArray()),
        true,
      );
      seen.add(part.name);
    }
  }
  const centre: Record<string, number[]> = {
    quern: [0, 0, -1.89],
    hopper: [-1.27, 0, -1.63],
    grain: [2.34, 0, -0.45],
    frame: [0, 0, -2.61],
    "back-1": [-2.372, 0, -2.556],
    back1: [2.372, 0, -2.556],
    "side-1": [-2.974, 0, -1.403, Math.PI / 2],
    side1: [2.974, 0, -1.403, -Math.PI / 2],
    cauldron: [0, 0, -1.827],
    arch: [0, 0, 3.243],
  };
  for (const [key, model] of parts) {
    const [x, y, z, angle] = centre[key] ?? [0, 0, 0, 0];
    await seasonal(pack, key, localFrame(model, x, y, z, angle), true);
  }
  delete globalThis.shopPart;
  await saveGuide("works", fixtures);
  await pack.write("lodges");
  await formula();
}
