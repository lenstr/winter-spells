import * as T from "three";
import { Scenery } from "ref/art";
import { houses } from "ref/houses";
import { pitchTurf } from "ref/pitchTurf";
import { goal } from "ref/pitchArt";
import { balcony, seating, silk } from "ref/pitchDecor";
import { goals, stands, pitch, pitchEntry } from "ref/pitchPlan";
import { course } from "ref/adventure";
import { Pack } from "./pack";

declare function saveGuide(name: string, guide: object): Promise<void>;

export async function stadium() {
  const pack = new Pack();
  await pack.model("turf", pitchTurf());
  for (const height of [5, 7]) {
    const root = new T.Group();
    const set = new Scenery();
    goal(set, height);
    set.bake(root);
    await pack.model("ring" + height, root, { merge: true });
  }
  for (const house of houses) {
    const material = silk(house);
    for (const shape of [seating, balcony]) {
      const set = new Scenery();
      const root = new T.Group();
      shape(set, house, material);
      set.bake(root);
      const key = shape === seating ? "bank" : "tower";
      await pack.model(key + "_" + house.id, root, { merge: true });
    }
  }
  await pack.write("stadium");
  await saveGuide("stadium", { goals, stands, pitch, pitchEntry, course });
}
