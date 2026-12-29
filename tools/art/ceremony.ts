import * as T from "three";
import { createHat } from "ref/hat";
import { banners } from "ref/assembly";
import { banquet } from "ref/banquet";
import { Pack } from "./pack";

// Export the pivots of the cloth, brooch and pendant separately so the
// ceremony can be animated using local coordinates in the Godot editor.
async function chair(pack: Pack) {
  const { root, hat } = createHat();
  const { cone, hanging, jewel, glow, shade } = hat.userData.parts;
  const local = { local: true };
  for (const piece of [hat, cone, hanging, jewel, glow, shade]) {
    piece.removeFromParent();
  }
  await pack.model("chair", root, local);
  await pack.model("shade", shade, local);
  await pack.model("brim", hat, local);
  await pack.model("charm", hanging, local);
  await pack.model("jewel", jewel, local);
  await pack.model("crown", cone, local);
  const chart = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({ map: cone.material.emissiveMap }),
  );
  await pack.model("chart", chart);
}

async function pennants(pack: Pack) {
  const poles = new T.Group();
  for (const [index, flag] of banners(poles).entries()) {
    await pack.model("flag" + index, flag, { local: true });
    const rod = flag.userData.rod as T.Group;
    rod.position.set(-flag.position.x, 0, -flag.position.z);
    if (index < 2) {
      await pack.model("pole" + index, rod);
    }
  }
}

async function feast(pack: Pack) {
  const hall = banquet();
  for (const [index, table] of hall.root.children.entries()) {
    const [, runner, sign] = table.children;
    sign.removeFromParent();
    await pack.model("sign" + index, sign, { local: true });
    await pack.model("cloth" + index, table, {
      local: true,
      filter: (node) => node === runner,
    });
    runner.removeFromParent();
    await pack.model("table" + index, table, { local: true });
  }
}

export async function ceremony() {
  const pack = new Pack();
  await chair(pack);
  await pennants(pack);
  await feast(pack);
  await pack.write("ceremony");
}
