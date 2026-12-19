import * as T from "three";

export type Warm = (root: T.Group) => Generator<void>;

// Use the same light setup and linear colour target as the main camera.
// No temporary draws, and the detached model cannot cast shadows yet.
export function warmup(
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  camera: T.Camera,
  target: T.WebGLRenderTarget,
): Warm {
  return function* (root) {
    const examples = new Map<T.Material, T.Object3D>();
    const shapes = new Set<T.BufferGeometry>();
    root.traverse((node) => {
      if (!(
        node instanceof T.Mesh ||
        node instanceof T.Points ||
        node instanceof T.Sprite
      )) {
        return;
      }
      if (node.geometry.attributes.position.count > 600) {
        shapes.add(node.geometry);
      }
      if (!Array.isArray(node.material)) {
        examples.set(node.material, node);
      }
    });

    // Let the driver start linking a few programs per frame. A town shares
    // its materials across hundreds of meshes, so use one example of each.
    const models = [...examples.values()];
    const links: T.WebGLProgram[] = [];
    while (models.length) {
      const previous = renderer.getRenderTarget();
      const programs = renderer.info.programs;
      const first = programs?.length ?? 0;
      renderer.setRenderTarget(target);
      try {
        for (let i = 0; i < 10 && models.length; i++) {
          renderer.compile(models.pop()!, camera, scene);
        }
      } finally {
        renderer.setRenderTarget(previous);
      }
      if (programs) {
        links.push(...programs.slice(first));
      }
      yield;
    }

    const maps = new Set<T.Texture>();
    for (const material of examples.keys()) {
      if ("map" in material && material.map instanceof T.Texture) {
        maps.add(material.map);
      }
      if ("bumpMap" in material && material.bumpMap instanceof T.Texture) {
        maps.add(material.bumpMap);
      }
    }
    const textures = [...maps];
    const meshes = [...shapes];
    while (textures.length || meshes.length) {
      for (let i = 0; i < 4 && meshes.length; i++) {
        const geometry = meshes.pop()!;
        if (!geometry.boundingSphere) {
          geometry.computeBoundingSphere();
        }
        if (!geometry.boundingBox) {
          geometry.computeBoundingBox();
        }
      }
      const texture = textures.pop();
      if (texture) {
        renderer.initTexture(texture);
      }
      yield;
    }
    // Three discovers the uniform and attribute locations on first use.
    // Resolve only the variants we just linked, one per spare frame.
    for (const program of links) {
      if (!program.program || !renderer.info.programs?.includes(program)) {
        continue;
      }
      // Avoid forcing an unfinished parallel compile to block this frame.
      if (
        "isReady" in program &&
        typeof program.isReady === "function" &&
        !program.isReady()
      ) {
        continue;
      }
      program.getUniforms();
      yield;
    }
  };
}
