import * as T from "three";
import { ravineStart, valleyHalfWidth } from "../land";
import { randomSequence } from "../random";
import { elevation } from "./layout";

// The foot of the cliff follows the collision boundary. The last row
// disappears into the terrain beneath the two railway tunnels.
export function ravine(root: T.Group) {
  const stone = new T.MeshLambertMaterial({
    vertexColors: true,
    flatShading: true,
    side: T.DoubleSide,
  });
  const random = randomSequence(5486);
  const tint = new T.Color();
  for (const side of [-1, 1]) {
    const xyz: number[] = [];
    const rgb: number[] = [];
    const faces: number[] = [];
    for (let z = ravineStart; z < 169; z += 0.62 + 1.18 * random()) {
      const edge = valleyHalfWidth(z);
      const face = 0.3 + random() * 0.26;
      const fade =
        T.MathUtils.smoothstep(z, ravineStart, ravineStart + 5) *
        (1 - T.MathUtils.smoothstep(z, 157, 169));
      const rise =
        1.87 +
        0.47 * Math.sin(z * 0.71) +
        0.54 * Math.cos(z * 0.13) +
        0.56 * Math.sin(z * 0.24);
      const top = fade * (rise + 0.55 * random());
      const lip = face + 0.15 + 0.76 * random();
      const rows = [
        [face, -0.5, 0x504657],
        [face, top * 0.34, 0x766278],
        [lip, top * 0.86, 0x8e7c94],
        [lip + 0.46, top, top > 2.26 ? 0xb29ca4 : 0x948591],
        [lip + 1.27, top * 0.83, 0x9b8391],
        [5, elevation(edge + 5, z) - 0.6, 0x736582],
      ];
      const base = xyz.length / 3;
      for (const [k, [offset, height, color]] of rows.entries()) {
        xyz.push(side * (edge + offset), height, z);
        tint.setHex(color).multiplyScalar(0.74 + 0.4 * random());
        rgb.push(tint.r, tint.g, tint.b);
        if (base > 0 && k > 0) {
          const b = base + k;
          const a = b - rows.length;
          faces.push(a - 1, b - 1, a, b - 1, b, a);
        }
      }
    }
    const ledge = new T.BufferGeometry();
    ledge.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
    ledge.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
    ledge.setIndex(faces);
    ledge.computeVertexNormals();
    const bank = new T.Mesh(ledge, stone);
    bank.receiveShadow = true;
    root.add(bank);
  }
}
