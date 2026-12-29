import type * as T from "three";

// Merged parts keep their material per vertex. Only a group containing
// a luminous finish needs this stream. It costs four bytes per vertex.
export function radiance(material: T.MeshStandardMaterial) {
  const { emissive, emissiveIntensity = 1 } = material;
  if (!emissive || !emissiveIntensity) {
    return undefined;
  }
  if (emissive.r + emissive.g + emissive.b < 0.0001) {
    return undefined;
  }
  function channel(value: number) {
    return Math.round(
      255 * Math.sqrt(Math.min(1, value * emissiveIntensity * 0.25)),
    );
  }
  const textured = material.emissiveMap ? 128 : 0;
  const roughness = Math.round(127 * (material.roughness ?? 0.86));
  return [
    channel(emissive.r),
    channel(emissive.g),
    channel(emissive.b),
    textured + roughness,
  ];
}

export type Finish = {
  mask?: string;
  relief?: number;
  grain?: "frost" | "meadow" | "felt" | "snow" | "paving" | "flag";
};

export async function finish(
  material: T.MeshStandardMaterial,
  name: string,
  picture: (texture: T.Texture) => string | Promise<string>,
): Promise<Finish> {
  const result: Finish = {};
  const { map, emissiveMap, bumpMap, userData } = material;
  // Tailored meshes already carry wool and enamel masks inside UV2.
  // Their data texture is shared across the whole outfit.
  if (map && "isDataTexture" in map && map.isDataTexture) {
    return result;
  }
  if (emissiveMap && emissiveMap !== map) {
    result.mask = await picture(emissiveMap);
  }
  if (bumpMap && bumpMap === map) {
    result.relief = material.bumpScale;
  }
  if (userData.towerFlag) {
    result.grain = "flag";
  } else if (userData.paving) {
    result.grain = "paving";
  } else if (userData.snowField) {
    result.grain = name.includes("winter") ? "frost" : "meadow";
  } else if (userData.snowCover && !material.transparent) {
    result.grain = "snow";
  } else if (userData.fabric && map) {
    result.grain = "felt";
  }
  return result;
}

// Sprite facing is evaluated by each Camera3D. A quad that happens to lie
// parallel to a wall must not turn invisible in the second camera.
export function spriteFrame(transform: T.Matrix4, rotation = 0) {
  const m = transform.elements;
  return [
    Math.hypot(m[0], m[1], m[2]),
    Math.hypot(m[4], m[5], m[6]),
    Math.cos(rotation),
    Math.sin(rotation),
  ];
}
