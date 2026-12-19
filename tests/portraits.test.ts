import { expect, test } from "bun:test";
import { Mesh, type Group } from "three";
import { seasons } from "../src/calendar";
import { portraitPose } from "../src/character/wardrobe";
import { createWizard } from "../src/characters";

function appearance(model: Group) {
  const parts: unknown[] = [];
  model.traverse((part) => {
    part.updateMatrix();
    parts.push({
      visible: part.visible,
      matrix: part.matrix.toArray(),
      weights: part instanceof Mesh ? part.morphTargetInfluences?.slice() : [],
    });
  });
  return parts;
}

test("У портрета свои поза и сезон, а геометрия общая с игроком", () => {
  const actor = createWizard(1, true);
  const dress = portraitPose(actor.root);
  const winter = dress("winter");
  expect(winter).not.toBe(actor.root);
  const original = actor.root.getObjectByProperty("isMesh", true) as Mesh;
  const copy = winter.getObjectByProperty("isMesh", true) as Mesh;
  expect(copy.geometry).toBe(original.geometry);
  expect(copy.material).toBe(original.material);

  const fresh = createWizard(1, true);
  actor.setSeason("summer");
  actor.update(2.4, 0.8, 0.65, true);
  actor.sit(1);
  actor.root.visible = false;
  const seated = appearance(actor.root);
  for (const season of [...seasons, "winter"] as const) {
    fresh.setSeason(season);
    expect(appearance(dress(season))).toEqual(appearance(fresh.root));
    expect(appearance(actor.root)).toEqual(seated);
  }
});
