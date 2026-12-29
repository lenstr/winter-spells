import * as T from "three";
import { hareModel, owl, wildlife } from "ref/estate/wildlife";
import { seasons } from "ref/calendar";
import { Pack } from "./pack";

declare function saveGuide(name: string, guide: object): Promise<void>;
declare function labelJoints(value: object): void;

export async function wildlifeArt() {
  const pack = new Pack();
  const bird = owl();
  labelJoints({ head: bird.head, wing: bird.wings });
  await pack.model("owl", bird.mesh, { rig: true });
  const guide: { homes: number[][]; patrol: number[][] } = {
    homes: [],
    patrol: [],
  };
  // Keep the feature points of the patrol for the first Path3D import. The
  // exported game's path is then maintained entirely in the Godot editor.
  Object.assign(window, {
    colonySite(x: number, z: number, seed: number) {
      guide.homes.push([x, z, seed]);
    },
    patrolSite(curve: T.CatmullRomCurve3) {
      guide.patrol = curve.points.map((p) => p.toArray());
    },
  });
  wildlife(new T.Group(), () => true);
  Reflect.deleteProperty(window, "colonySite");
  Reflect.deleteProperty(window, "patrolSite");
  for (const [index, [, , seed]] of guide.homes.entries()) {
    const hare = hareModel(seed);
    labelJoints({
      head: hare.head,
      body: hare.body,
      nose: hare.nose,
      leg: hare.legs,
    });
    for (const season of seasons) {
      hare.setSeason(season);
      await pack.model("hare_" + index + "_" + season, hare.actor, {
        rig: true,
      });
    }
  }
  await pack.write("wildlife");
  await saveGuide("wildlife", guide);
}
