import * as T from "three";
import { Scenery, paint, randomSequence, tau } from "ref/art";
import { shoreline } from "ref/land";
import { Pack } from "./pack";

// The original field atlas included the shade and petals under movable
// trees. In Godot the shadow map follows each trunk. Keep the small printed
// leaves in a separate, local patch at the foot of the same tree.
const colors = {
  autumn: ["#de6a2e", "#ffa634", "#efd455", "#a73f29"],
  spring: ["#f3d9d4", "#feaeca", "#bdea75", "#ffc9be"],
  summer: ["#98bb48", "#cec44f", "#84a647", "#b1d364"],
};
type GrowingSeason = keyof typeof colors;

function decal(map: T.Texture, width: number, height: number, y: number) {
  const mesh = new T.Mesh(
    new T.PlaneGeometry(width, height),
    new T.MeshLambertMaterial({
      map,
      transparent: true,
      depthWrite: false,
    }),
  );
  mesh.rotateX(-Math.PI / 2);
  mesh.position.y = y;
  return mesh;
}

function leaves(season: GrowingSeason) {
  const map = paint(256, (ctx) => {
    const random = randomSequence(49713);
    const palette = colors[season];
    ctx.translate(128, 128);
    ctx.scale(32, 32);
    for (let i = 0; i < 125; i++) {
      const angle = random() * tau;
      const distance = (0.09 + 0.39 * random()) * 8;
      const size = 0.065 + random() * 0.13;
      ctx.fillStyle = palette[i % palette.length];
      ctx.fillRect(
        Math.sin(angle) * distance,
        Math.cos(angle) * distance,
        size,
        size * 0.63,
      );
    }
  });
  return decal(map, 8, 8, 0.008);
}

function beach() {
  const map = paint(512, (ctx) => {
    ctx.translate(256, 256);
    ctx.scale(12.8, 12.8);
    function wash(x: number, z: number, r: number, tint: string) {
      const gradient = ctx.createRadialGradient(x, z, 0, x, z, r);
      gradient.addColorStop(0, tint);
      gradient.addColorStop(1, tint.slice(0, 7) + "00");
      ctx.fillStyle = gradient;
      ctx.fillRect(x - r, z - r, r * 2, r * 2);
    }
    for (let i = 0; i < 160; i++) {
      const [x, z] = shoreline((i * tau) / 160);
      wash(x, -z, 1.8, "#4e493867");
      wash(x, -z, 0.8, "#d4aa79ac");
    }
  });
  return decal(map, 40, 40, -0.024);
}

type Bed =
  | "paving"
  | "root"
  | "winter"
  | "straw"
  | "drift"
  | "lamp"
  | "shore"
  | "cottage";

export class Gardens {
  private readonly flowers = new Map<string, T.Group>();
  private readonly frost = new Map<string, T.Group>();
  private readonly pack = new Pack();

  // Capture before the meadow combines the plants into distant patches.
  // Normalise the variants to the same eight-metre tree as the planting kit.
  readonly capture = (
    kind: Bed,
    set: Scenery,
    x: number,
    z: number,
    size = 1,
  ) => {
    const group = new T.Group();
    set.bake(group);
    if (kind === "paving") return;
    const growing = kind === "root" || kind === "shore" || kind === "cottage";
    const library = growing ? this.flowers : this.frost;
    const sample = new T.Group();
    let key: string = kind;
    group.position.set(-x, 0, -z);
    sample.add(group);
    if (kind === "root" || kind === "winter") {
      if (size > 3) {
        if (size < 6.7 || size > 9.6) return;
        const id = ["tree0", "tree1", "tree2"].find(
          (name) => !library.has(name),
        );
        if (!id) return;
        key = id;
        sample.scale.setScalar(8 / size);
        group.position.y = 0.04;
      } else {
        key = "stone";
      }
    }
    if (kind === "cottage") sample.rotateY(-Math.PI / 2);
    if (!library.has(key)) library.set(key, sample);
  };

  async season(season: GrowingSeason) {
    const litter = leaves(season);
    for (const [key, bed] of this.flowers) {
      const layer = new T.Group();
      layer.add(bed);
      if (key.startsWith("tree")) layer.add(litter.clone());
      if (key === "shore") layer.add(beach());
      await this.pack.model(key + "_" + season, layer, { merge: true });
    }
  }

  async write() {
    if (this.flowers.size !== 6 || this.frost.size !== 6) {
      throw new Error(
        `Expected six garden beds in each season, got ${this.flowers.size} and ${this.frost.size}`,
      );
    }
    for (const [key, bed] of this.frost) {
      await this.pack.model(key + "_winter", bed, { merge: true });
    }
    await this.pack.write("gardens");
  }
}
