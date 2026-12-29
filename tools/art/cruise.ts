import * as T from "three";
import { launch } from "ref/harbour/cruise-boat";
import { dolphin } from "ref/harbour/cruise-wake";
import { paintVillage } from "ref/rail/villageCraft";
import { TownKit } from "./towns";

export async function cruise() {
  const palette = paintVillage(true, new T.MeshStandardMaterial());
  const kit = new TownKit(palette);
  await kit.capture("launch", launch(new T.Group(), palette), false);
  const animal = new T.Group();
  const tail = dolphin(animal);
  await kit.capture("tail", tail, false);
  await kit.capture("dolphin", animal.children[0], false);
  await kit.pack.write("cruise");
}
