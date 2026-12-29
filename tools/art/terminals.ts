import * as T from "three";
import { station, garlands } from "ref/rail/villages";
import { paintVillage } from "ref/rail/villageCraft";
import { bake } from "ref/rooms/workshop";
import { Pack } from "./pack";

export async function terminals() {
  const pack = new Pack();
  for (const sea of [false, true]) {
    const id = sea ? "harbour" : "flowers";
    const p = paintVillage(sea, new T.MeshStandardMaterial());
    const landing = new T.Group();
    station(landing, p);
    bake(landing);
    await pack.model("station_" + id, landing, { merge: true });
    const lanterns = new T.Group();
    garlands(lanterns, p);
    bake(lanterns);
    await pack.model("garlands_" + id, lanterns, { merge: true });
  }
  await pack.write("terminals");
}
