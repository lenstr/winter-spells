import * as T from "three";
import type { Pack } from "./pack";

declare function saveBlocks(data: string[]): Promise<string[]>;

function stream(values: Float32Array) {
  return new Uint8Array(
    values.buffer,
    values.byteOffset,
    values.byteLength,
  ).toBase64();
}

type Sampler = (time: number) => void;
type Options = { active?: Sampler; sequence?: boolean };

// Only moving pivots receive tracks. All static descendants of a pivot are
// batched as one local model, including repeated details and lamps.
export async function clip(
  pack: Pack,
  name: string,
  root: T.Object3D,
  sample: Sampler,
  seconds = 24,
  rate = 16,
  options: Options = {},
) {
  function frame(t: number, update = sample) {
    update(t);
    root.updateWorldMatrix(true, true);
  }
  frame(0);
  const rest = new Map<T.Object3D, T.Matrix4>();
  root.traverse((node) => {
    if (node !== root && !node.isPoints && !node.isLight) {
      rest.set(node, node.matrix.clone());
    }
  });
  const changing = new Set<T.Object3D>();
  const samplers = options.active ? [sample, options.active] : [sample];
  for (const action of samplers) {
    for (const t of [0.127, 0.758, Math.min(seconds, 2.118)]) {
      frame(t, action);
      for (const [node, pose] of rest) {
        if (
          node.matrix.elements.some(
            (v, i) => Math.abs(v - pose.elements[i]) > 1e-5,
          )
        ) {
          changing.add(node);
        }
      }
    }
  }
  frame(0);
  const nodes = Array.from(rest.keys()).filter((node) => changing.has(node));
  if (!nodes.length) {
    await pack.model(name, root, { local: true, merge: true });
    return;
  }
  const bases = nodes.map((node) => {
    let parent = node.parent!;
    while (parent !== root && !changing.has(parent)) {
      parent = parent.parent!;
    }
    return parent;
  });
  const parents = bases.map((parent) => nodes.indexOf(parent));
  const frames = Math.round(seconds * rate) + (options.sequence ? 1 : 0);
  const matrix = new T.Matrix4();
  const point = new T.Vector3();
  const quaternion = new T.Quaternion();
  const scale = new T.Vector3();
  const buffers: string[] = [];
  for (const action of samplers) {
    const data = new Float32Array(frames * nodes.length * 10);
    for (let f = 0; f < frames; f++) {
      frame(f / rate, action);
      for (const [index, node] of nodes.entries()) {
        matrix
          .copy(bases[index].matrixWorld)
          .invert()
          .multiply(node.matrixWorld);
        matrix.decompose(point, quaternion, scale);
        if (!node.visible || Math.abs(matrix.determinant()) < 1e-12) {
          quaternion.identity();
          scale.setScalar(0.001);
        }
        const offset = (f * nodes.length + index) * 10;
        point.toArray(data, offset);
        quaternion.toArray(data, offset + 3);
        scale.toArray(data, offset + 7);
      }
    }
    buffers.push(stream(data));
  }
  frame(options.sequence ? seconds * 0.26 : 0);
  const [values, active] = await saveBlocks(buffers);
  for (const node of nodes) {
    node.userData.omit = true;
    node.visible = true;
    if (Math.abs(node.scale.x * node.scale.y * node.scale.z) < 1e-12) {
      node.scale.setScalar(1);
    }
  }
  await pack.model(name, root, { local: true, merge: true });
  for (const [i, node] of nodes.entries()) {
    node.userData.omit = false;
    await pack.model(name + "Part" + i, node, { local: true, merge: true });
    node.userData.omit = true;
  }
  for (const node of nodes) {
    delete node.userData.omit;
  }
  pack.motions[name] = {
    values,
    rate,
    frames,
    parents,
    active,
    sequence: options.sequence,
  };
}
