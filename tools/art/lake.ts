import * as T from "three";
import { Scenery } from "ref/art";
import { lake } from "ref/estate/lake";
import { landingStage } from "ref/estate/pier";
import { waveMap } from "ref/estate/water";
import { challenges, archway } from "ref/adventure";
import { loadSave } from "ref/rules";
import { Pack } from "./pack";
import { localFrame } from "./estate";

async function lanterns(pack: Pack) {
  const save = loadSave(null);
  save.errands = true;
  const event = challenges(save);
  const camera = new T.PerspectiveCamera();
  event.tick(0, 0, new T.Vector3(), camera);
  await pack.model("beacon", event.lanterns[0], { local: true, merge: true });
  event.kindle(0);
  event.tick(0, 0, new T.Vector3(), camera);
  await pack.model("lit", event.lanterns[0], { local: true, merge: true });
  await pack.model("race", archway(), { local: true });
  event.begin("lake");
  event.tick(0, 0, new T.Vector3(21, 0, 39.5), camera);
  const spirit = event.targets[0];
  const wings = spirit.children.at(-1)!;
  wings.removeFromParent();
  await pack.model("spirit", spirit, { local: true, merge: true });
  for (const [i, wing] of wings.children.entries()) {
    await pack.model("wing" + i, wing, { local: true, merge: true });
  }
}

export async function lakeshore() {
  const pack = new Pack();
  const rock = new Scenery();
  const root = new T.Group();
  const change = lake(root, rock);
  const [ice, surface, pads] = root.children as [T.Mesh, T.Mesh, T.Group];
  const wave = waveMap();
  const { width, height } = wave.image;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const pixels = new Uint8ClampedArray(wave.image.data);
  canvas
    .getContext("2d")!
    .putImageData(new ImageData(pixels, width, height), 0, 0);
  surface.material.map = new T.CanvasTexture(canvas);
  surface.material.map.flipY = false;
  for (const season of ["autumn", "spring", "summer"] as const) {
    change(season);
    await pack.model("lake_" + season, surface, { local: true });
  }
  await pack.model("lilies", localFrame(pads, 30, 0, 42));
  change("winter");
  await pack.model("lake_winter", ice, { local: true });
  const shore = new T.Group();
  rock.bake(shore);
  await pack.model("shore", localFrame(shore, 30, 0, 42));
  await pack.model("pier", localFrame(landingStage(), 18.175, 0, 38.75));
  await lanterns(pack);
  await pack.write("lake");
}
