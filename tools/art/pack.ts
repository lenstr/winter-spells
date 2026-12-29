import * as T from "three";
import { fixtures, ranges, sources } from "ref/lanterns";
import { materials } from "ref/character/model";
import { finish, radiance, spriteFrame, type Finish } from "./finish";

declare function savePicture(data: string): Promise<string>;
declare function saveBlocks(data: string[]): Promise<string[]>;
declare function savePack(name: string, value: object): Promise<void>;

type Picture = HTMLCanvasElement | HTMLImageElement | ImageBitmap;
const pictures = new WeakMap<object, Promise<string>>();
const identity = new T.Matrix4();
const white = new T.Color();
const origin = new T.Vector3();
const quad = new T.PlaneGeometry(1, 1);

function pictureID(texture: T.Texture) {
  const image = texture.image as Picture;
  if (!image?.width) {
    return "";
  }
  let pending = pictures.get(image);
  if (!pending) {
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 1536 / Math.max(image.width, image.height));
    canvas.width = Math.round(image.width * scale);
    canvas.height = Math.round(image.height * scale);
    const brush = canvas.getContext("2d")!;
    if (texture.isDataTexture) {
      const data = new Uint8ClampedArray(image.data);
      brush.putImageData(new ImageData(data, image.width, image.height), 0, 0);
    } else {
      brush.drawImage(image, 0, 0, canvas.width, canvas.height);
    }
    const encoded = canvas.toDataURL("image/webp", 0.9);
    pending = savePicture(encoded.split(",")[1]);
    pictures.set(image, pending);
  }
  return pending;
}

function packTransform(matrix: T.Matrix4) {
  const m = matrix.elements;
  return [
    m[0],
    m[4],
    m[8],
    m[12],
    m[1],
    m[5],
    m[9],
    m[13],
    m[2],
    m[6],
    m[10],
    m[14],
  ];
}

function round(value: number) {
  return Math.round(value * 4096) / 4096;
}

function compact(point: T.Vector3) {
  return point.toArray().map(round);
}

function serialize(array: ArrayBufferView) {
  return new Uint8Array(
    array.buffer,
    array.byteOffset,
    array.byteLength,
  ).toBase64();
}

function selected(root: T.Object3D, visit: (node: T.Object3D) => void) {
  if (!root.visible || root.userData.omit) {
    return;
  }
  visit(root);
  if (root.isLOD) {
    selected(root.levels[0].object, visit);
  } else {
    for (const child of root.children) {
      selected(child, visit);
    }
  }
}

function linearToByte(value: number) {
  const c =
    value <= 0.0031308
      ? value * 12.92
      : 1.055 * Math.pow(value, 1 / 2.4) - 0.055;
  return Math.min(1, Math.max(0, Math.round(255 * c) / 255));
}

type Surface = T.MeshStandardMaterial & {
  isMeshBasicMaterial?: boolean;
  rotation?: number;
};
type Part = {
  geometry: T.BufferGeometry;
  surface: Surface;
  transform: T.Matrix4;
  color: T.Color;
  uv: T.Matrix3 | null;
  light: number;
  metal: number;
  isSprite: boolean;
  joint: number;
  lamp?: number;
  emission?: number[];
};

type Skin = {
  names: string[];
  parents: number[];
  transforms: number[][];
  indices: Map<T.Object3D, number>;
};

function skeleton(root: T.Object3D): Skin {
  // Expression bones are hidden by zero scale in the source. Store their
  // neutral bind pose here. Godot selects exactly one pose while animating.
  root.traverse((node) => {
    if (node.isBone && node.scale.lengthSq() < 0.00001) {
      node.scale.setScalar(1);
    }
  });
  root.updateWorldMatrix(true, true);
  const names: string[] = [];
  const parents: number[] = [];
  const transforms: number[][] = [];
  const indices = new Map<T.Object3D, number>();
  function joints(node: T.Object3D, parent: number, anchor: T.Matrix4) {
    if (node.userData.joint || node.isBone || node === root) {
      const index = names.length;
      names.push(node.userData.joint || "joint" + index);
      parents.push(parent);
      const local = anchor.clone().invert().multiply(node.matrixWorld);
      transforms.push(
        packTransform(local).map((n) => Math.round(n * 1e6) / 1e6),
      );
      indices.set(node, index);
      parent = index;
      anchor = node.matrixWorld;
    }
    for (const child of node.children) {
      joints(child, parent, anchor);
    }
  }
  joints(root, -1, root.matrixWorld);
  return { names, parents, transforms, indices };
}

function boneFor(node: T.Object3D, skin: Skin | null): number {
  while (skin && node) {
    const index = skin.indices.get(node);
    if (index !== undefined) {
      return index;
    }
    node = node.parent;
  }
  return 0;
}

type MaterialSlot = {
  picture: string;
  finish: Finish;
  style: string;
  joint: number;
  parts: Part[];
};

function allocate(
  length: number,
  skin: boolean,
  texture: boolean,
  count: number,
  luminous: boolean,
  sprite: boolean,
) {
  return {
    vertices: new Float32Array(length * 3),
    normals: new Float32Array(length * 3),
    colors: new Float32Array(length * 4),
    uv: new Float32Array(texture ? length * 2 : 0),
    finish: new Float32Array(length * 2),
    indices: new Int32Array(count),
    bones: new Int32Array(skin ? length * 4 : 0),
    weights: new Float32Array(skin ? length * 4 : 0),
    radiance: new Uint8Array(luminous ? length * 4 : 0),
    billboard: new Float32Array(sprite ? length * 4 : 0),
  };
}

// A fully static island needs one ArrayMesh per finish. Identical repeated
// details can keep a single local mesh and a MultiMesh transform buffer.
async function surfaceData(
  parts: Part[],
  skinned: boolean,
  texture: boolean,
  clothing = false,
) {
  let length = 0;
  let count = 0;
  for (const { geometry } of parts) {
    const n = geometry.attributes.position.count;
    length += n;
    count += Math.min(geometry.drawRange.count, geometry.index?.count ?? n);
  }
  const luminous = parts.some((part) => part.emission);
  const arrays = allocate(
    length,
    skinned,
    texture,
    count,
    luminous,
    parts[0].isSprite,
  );
  const position = new T.Vector3();
  const normal = new T.Vector3();
  const uv = new T.Vector2();
  const normalMatrix = new T.Matrix3();
  const shade = new T.Color();
  let vertex = 0;
  let next = 0;
  for (const part of parts) {
    const { geometry, transform, surface, color, light, metal, joint } = part;
    const frame = part.isSprite
      ? spriteFrame(transform, surface.rotation)
      : null;
    const attr = geometry.attributes;
    const source = geometry.index;
    const n = attr.position.count;
    const useColor = surface.vertexColors && attr.color;
    const limit = Math.min(geometry.drawRange.count, source?.count ?? n);
    const first = geometry.drawRange.start;
    const inverted =
      transform.determinant() < 0 !== (surface.side === T.BackSide);
    const sign = inverted ? 1 : 2;
    for (let i = first; i < first + limit; i += 3) {
      arrays.indices[next++] = vertex + (source ? source.getX(i) : i);
      arrays.indices[next++] =
        vertex + (source ? source.getX(i + sign) : i + sign);
      arrays.indices[next++] =
        vertex + (source ? source.getX(i + 3 - sign) : i + 3 - sign);
    }
    normalMatrix.getNormalMatrix(transform);
    for (let i = 0; i < n; i++) {
      const index = i + vertex;
      if (frame) {
        position.setFromMatrixPosition(transform);
        arrays.billboard.set(frame, index * 4);
      } else {
        position.fromBufferAttribute(attr.position, i).applyMatrix4(transform);
      }
      if (part.emission) {
        arrays.radiance.set(part.emission, index * 4);
      }
      arrays.vertices[index * 3] = round(position.x);
      arrays.vertices[index * 3 + 1] = round(position.y);
      arrays.vertices[index * 3 + 2] = round(position.z);
      if (attr.normal) {
        normal
          .fromBufferAttribute(attr.normal, i)
          .applyNormalMatrix(normalMatrix);
      } else {
        normal.set(0, 1, 0);
      }
      if (surface.side === T.BackSide) {
        normal.negate();
      }
      arrays.normals[index * 3] = Math.round(normal.x * 511) / 511;
      arrays.normals[index * 3 + 1] = Math.round(normal.y * 511) / 511;
      arrays.normals[index * 3 + 2] = Math.round(normal.z * 511) / 511;
      const wool =
        clothing && (surface.userData.fabric || attr.tailoring?.getX(i));
      const enamel =
        clothing && (attr.tailoring?.getY(i) || surface.roughness <= 0.26);
      if (texture && attr.uv && (!clothing || wool)) {
        uv.fromBufferAttribute(attr.uv, i);
        if (clothing && attr.tailoring) {
          uv.x *= 4;
          uv.y *= 2;
        } else if (part.uv) {
          uv.applyMatrix3(part.uv);
        }
        arrays.uv[index * 2] = round(uv.x);
        arrays.uv[index * 2 + 1] = round(
          clothing || surface.map?.flipY === false ? uv.y : 1 - uv.y,
        );
      }
      shade.copy(color);
      if (useColor) {
        shade.r *= attr.color.getX(i);
        shade.g *= attr.color.getY(i);
        shade.b *= attr.color.getZ(i);
      }
      arrays.colors[index * 4] = linearToByte(shade.r);
      arrays.colors[index * 4 + 1] = linearToByte(shade.g);
      arrays.colors[index * 4 + 2] = linearToByte(shade.b);
      const opacity =
        useColor && attr.color.itemSize === 4 ? attr.color.getW(i) : 1;
      arrays.colors[index * 4 + 3] = attr.depthAtPoint
        ? attr.depthAtPoint.getX(i)
        : (surface.opacity ?? 1) * opacity;
      const shiny = attr.tailoring?.getZ(i) ? 0.56 : metal;
      arrays.finish[index * 2] = light || -shiny;
      // Positive IDs address switches. The unused negative range selects
      // wool and enamel, avoiding extra draw calls for cuffs and jewellery.
      arrays.finish[index * 2 + 1] = part.lamp || (wool ? -1 : enamel ? -2 : 0);
      if (skinned) {
        if (attr.skinIndex) {
          const map = geometry.userData.joints;
          for (let j = 0; j < 4; j++) {
            const sourceIndex = attr.skinIndex.getComponent(i, j);
            arrays.bones[index * 4 + j] = map[sourceIndex];
            arrays.weights[index * 4 + j] = attr.skinWeight.getComponent(i, j);
          }
        } else {
          arrays.bones[index * 4] = joint;
          arrays.weights[index * 4] = 1;
        }
      }
    }
    if (geometry.userData.bulbs) {
      for (const { first, count, lamp } of geometry.userData.bulbs) {
        for (let i = first; i < first + count; i++) {
          arrays.finish[(vertex + i) * 2 + 1] = lamp;
        }
      }
    }
    vertex += n;
  }
  const used = Object.entries(arrays).filter(([, data]) => data.byteLength);
  const ids = await saveBlocks(used.map(([, data]) => serialize(data)));
  return Object.fromEntries(used.map(([key], i) => [key, ids[i]]));
}

export class Pack {
  readonly motions: Record<string, object> = {};
  private objects: Record<string, object> = {};
  private referenced = new Set<number>();
  private lamps = new Map<string, number>();
  private lights: number[][] = [];
  private draws = 0;
  private triangles = 0;

  private fixture(point: T.Vector3) {
    const key = point
      .toArray()
      .map((v) => Math.round(v * 10))
      .join(".");
    let index = this.lamps.get(key);
    if (!index) {
      this.lights.push(compact(point));
      index = this.lights.length;
      this.lamps.set(key, index);
    }
    this.referenced.add(index);
    return index;
  }

  async model(
    name: string,
    root: T.Object3D,
    options: {
      rig?: boolean;
      local?: boolean;
      filter?: (node: T.Object3D) => boolean;
      cell?: number;
      tailored?: boolean;
      merge?: boolean;
    } = {},
  ) {
    this.referenced.clear();
    root.updateWorldMatrix(true, true);
    const skin = options.rig ? skeleton(root) : null;
    const basis =
      options.local || skin ? root.matrixWorld.clone().invert() : identity;
    const groups = new Map<string, MaterialSlot>();
    const visible: T.Mesh[] = [];
    selected(root, (node) => {
      if (!(node.isMesh || node.isSprite) || !node.layers.isEnabled(0)) {
        return;
      }
      if (!node.material.visible || node.material.opacity < 0.006) {
        return;
      }
      if (options.filter && !options.filter(node)) {
        return;
      }
      visible.push(node);
    });
    for (const mesh of visible) {
      const surface = mesh.material as Surface;
      if (Array.isArray(surface)) {
        throw new Error("Please split material groups on " + mesh.name);
      }
      const geometry = mesh.isSprite ? quad : mesh.geometry;
      if (!geometry.attributes.position || geometry.drawRange.count === 0) {
        continue;
      }
      const matrix = new T.Matrix4().multiplyMatrices(basis, mesh.matrixWorld);
      const map = surface.map;
      const image = map && !map.isDataTexture ? await pictureID(map) : "";
      const layers = await finish(surface, name, pictureID);
      const emission = radiance(surface);
      const layersKey = JSON.stringify(layers);
      const uvMap = map ?? surface.emissiveMap;
      if (uvMap?.matrixAutoUpdate) {
        uvMap.updateMatrix();
      }
      const additive = surface.blending === T.AdditiveBlending;
      const style =
        surface.userData.mirror ||
        (mesh.isSprite
          ? "halo"
          : additive
            ? "add"
            : surface.alphaTest > 0
              ? "cut"
              : surface.transparent
                ? "blend"
                : surface.side === T.DoubleSide
                  ? "both"
                  : "opaque");
      const rgb = surface.color ?? white;
      const light =
        surface.isMeshBasicMaterial || mesh.isSprite || additive
          ? Math.max(1, rgb.r, rgb.g, rgb.b)
          : 0;
      const joint = boneFor(mesh, skin);
      let pattern = "";
      if (options.tailored && skin) {
        const part = skin.names[joint];
        const section =
          part === "head" || part === "eyes"
            ? "head"
            : part.startsWith("arm") || part.startsWith("leg")
              ? "limbs"
              : "coat";
        let parent = mesh;
        while (parent && !parent.userData.seasons) {
          parent = parent.parent;
        }
        pattern = section + (parent?.userData.seasons?.join("-") ?? "");
      }
      if (mesh.isSkinnedMesh && skin) {
        geometry.userData.joints = mesh.skeleton.bones.map((b) =>
          skin.indices.get(b),
        );
      }
      const attached = fixtures.get(mesh);
      const parts = ranges.get(geometry);
      if (parts) {
        geometry.userData.bulbs = parts.map(({ center, first, count }) => ({
          first,
          count,
          lamp: this.fixture(center.clone().applyMatrix4(matrix)),
        }));
      }
      const bulb = sources.get(mesh);
      const meshLamp = bulb
        ? this.fixture(bulb.getWorldPosition(origin).applyMatrix4(basis))
        : 0;
      const count = mesh.isInstancedMesh ? mesh.count : 1;
      const local = new T.Matrix4();
      for (let i = 0; i < count; i++) {
        const transform = matrix.clone();
        const color = rgb.clone();
        if (light) {
          color.multiplyScalar(1 / light);
        }
        if (mesh.isInstancedMesh) {
          mesh.getMatrixAt(i, local);
          transform.multiply(local);
          if (mesh.instanceColor) {
            const tint = new T.Color();
            mesh.getColorAt(i, tint);
            color.multiply(tint);
          }
        }
        if (Math.abs(transform.determinant()) < 1e-13) {
          continue;
        }
        const fixture = attached?.[i];
        const lamp = fixture
          ? this.fixture(fixture.center.clone().applyMatrix4(matrix))
          : meshLamp;
        const cell = options.cell;
        const position = origin.setFromMatrixPosition(transform);
        const area = cell
          ? Math.round(position.x / cell) + "." + Math.round(position.z / cell)
          : "";
        const key = [style, image, area, pattern, layersKey].join(":");
        let slot = groups.get(key);
        if (!slot) {
          slot = { picture: image, style, joint, finish: layers, parts: [] };
          groups.set(key, slot);
        }
        slot.parts.push({
          geometry,
          surface,
          transform,
          color,
          light,
          joint,
          lamp,
          metal: surface.metalness ?? 0,
          uv: uvMap?.matrix.clone() ?? null,
          emission,
          isSprite: !!mesh.isSprite,
        });
      }
    }
    const surfaces: object[] = [];
    for (const { picture, style, parts, finish: layers } of groups.values()) {
      const textured = !!picture || !!layers.mask || layers.grain === "flag";
      const shared = new Map<string, Part[]>();
      const singles: Part[] = [];
      for (const part of parts) {
        const { geometry, transform, surface, light, metal, lamp } = part;
        if (
          skin ||
          options.merge ||
          transform.determinant() < 0 ||
          geometry.userData.bulbs
        ) {
          singles.push(part);
          continue;
        }
        const key = [
          geometry.id,
          surface.opacity,
          light,
          metal,
          part.uv?.elements.join(","),
          part.emission?.join(","),
          lamp,
        ].join(":");
        if (!shared.has(key)) {
          shared.set(key, []);
        }
        shared.get(key)!.push(part);
      }
      for (const pile of shared.values()) {
        const first = pile[0];
        if (
          (pile.length < 6 &&
            pile.length * first.geometry.attributes.position.count < 15000) ||
          pile.length === 1 ||
          first.lamp
        ) {
          singles.push(...pile);
          continue;
        }
        const data = new Float32Array(pile.length * 16);
        let cursor = 0;
        for (const { transform, color } of pile) {
          const m = packTransform(transform);
          data.set(
            m.map((v) => Math.round(v * 1e6) / 1e6),
            cursor,
          );
          data.set(
            [
              linearToByte(color.r),
              linearToByte(color.g),
              linearToByte(color.b),
              1,
            ],
            cursor + 12,
          );
          cursor += 16;
        }
        const [instances] = await saveBlocks([serialize(data)]);
        const arrays = await surfaceData(
          [{ ...first, color: white, transform: identity }],
          false,
          textured,
        );
        surfaces.push({ style, picture, ...layers, arrays, instances });
      }
      if (singles.length) {
        const clothing =
          !!skin &&
          !textured &&
          style === "opaque" &&
          (options.tailored ||
            singles.some((p) => p.geometry.attributes.tailoring));
        const arrays = await surfaceData(
          singles,
          !!skin,
          textured || !!clothing,
          !!clothing,
        );
        if (clothing) {
          surfaces.push({
            style: options.tailored ? "costume" : "uniform",
            picture: await pictureID(materials.wool.map!),
            arrays,
          });
        } else {
          surfaces.push({ style, picture, ...layers, arrays });
        }
      }
      for (const { geometry } of parts) {
        const total =
          geometry.index?.count ?? geometry.attributes.position.count;
        this.triangles += Math.min(geometry.drawRange.count, total) / 3;
      }
    }
    this.draws += surfaces.length;
    this.objects[name] = {
      fixtures: [...this.referenced],
      surfaces,
      skeleton: skin && {
        names: skin.names,
        parents: skin.parents,
        transforms: skin.transforms,
      },
    };
  }

  async write(name: string, metadata: Record<string, unknown> = {}) {
    console.log(
      `${name}: ${Object.keys(this.objects).length} models, ${this.draws} batches, ${Math.round(this.triangles / 1000)}k triangles, ${this.lights.length} lights`,
    );
    const properties = Object.keys(this.motions).length
      ? { motions: this.motions }
      : {};
    await savePack(name, {
      objects: this.objects,
      lights: this.lights,
      ...properties,
      ...metadata,
    });
  }
}
