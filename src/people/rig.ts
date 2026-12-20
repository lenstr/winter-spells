import * as T from "three";
import { seasons, type Season } from "../calendar";
import { Parts, type Point, materials } from "../character/model";
import { combine, type Piece } from "../rooms/batch";
import {
  costumeColours,
  type Palette,
  type Swatch,
  type Tint,
} from "./palette";

export type Profession =
  | "mentor"
  | "keeper"
  | "librarian"
  | "astronomer"
  | "warden"
  | "skater"
  | "pupil";

export interface Look {
  job: Profession;
  coat: number;
  trim: number;
  scarf: number;
  hair: number;
  skin: number;
  eyes: number;
}

export { gilt } from "./palette";
export const linen = 0xffecc9;
export const leather = 0x542c26;
export const ink = 0x261424;
const clothDepth = new T.MeshDepthMaterial();
const cloth = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.73,
});

// A per-vertex finish lets gold, velvet and eyes share one skinned draw.
// Each part is a separate island in the merged mesh.
cloth.onBeforeCompile = (shader) => {
  shader.uniforms.knit = { value: materials.wool.map };
  shader.vertexShader =
    `
      attribute vec3 tailoring;
      varying vec3 vTailoring;
      varying vec2 vThread;
    ` +
    shader.vertexShader.replace(
      "#include <begin_vertex>",
      `
        #include <begin_vertex>
        vTailoring = tailoring;
        vThread = uv * vec2(4., 2.);
      `,
    );
  shader.fragmentShader =
    `
      uniform sampler2D knit;
      varying vec3 vTailoring;
      varying vec2 vThread;
    ` +
    shader.fragmentShader
      .replace(
        "#include <color_fragment>",
        `
          #include <color_fragment>
          float fibres = vTailoring.x;
          float enamel = vTailoring.y;
          float jewellery = vTailoring.z;
          float weft = texture2D(knit, vThread).r;
          diffuseColor.rgb *= 1. + fibres * (weft - 0.8) * 1.48;
        `,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `
      #include <roughnessmap_fragment>
      roughnessFactor=0.61+fibres*0.25-enamel*0.42-jewellery*0.33;
    `,
      )
      .replace(
        "#include <metalnessmap_fragment>",
        `
      #include <metalnessmap_fragment>
      metalnessFactor=jewellery*0.41;
    `,
      )
      .replace(
        "#include <opaque_fragment>",
        `
          float edge = pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 2.88);
          vec3 rimLight =
              mix(vec3(0.35, 0.54, 1.), vec3(1., 0.55, 0.19), 0.5 + normal.x * 0.45);
          outgoingLight +=
              rimLight * edge * (0.058 + 0.12 * fibres + diffuseColor.rgb * 0.63);
          outgoingLight += diffuseColor.rgb * (0.058 + 0.24 * jewellery + 0.18 * enamel);
          #include <opaque_fragment>
        `,
      );
};

type Garment = Piece & {
  dye: Tint;
  when: readonly Season[];
  joint: number;
  finish: number;
};

// Bake the pieces in the bind pose so the walking cycle, hands, blinking
// eyes and held objects all fit into one draw call.
export class Puppet {
  private bones: T.Bone[] = [];
  private shapes: Garment[] = [];
  private anchors = new Map<
    T.BufferGeometry,
    { joint: number; weights: Float32Array }
  >();

  joint(parent: T.Bone | null, at: Point) {
    const bone = new T.Bone();
    bone.position.set(...at);
    parent?.add(bone);
    this.bones.push(bone);
    return bone;
  }

  dress(
    bone: T.Bone,
    pieces: Parts<Swatch>,
    when: readonly Season[] = seasons,
  ) {
    const joint = this.bones.indexOf(bone);
    bone.updateWorldMatrix(true, false);
    const transform = bone.matrixWorld.clone();
    for (const [material, shapes] of pieces.take()) {
      const finish = ["wool", "gloss", "gold"].indexOf(material);
      for (const { geometry, tint } of shapes) {
        this.shapes.push({
          geometry,
          transform,
          joint,
          finish,
          when,
          dye: tint,
        });
      }
    }
  }

  // Keep the blend data separate from the shared vertex layout. Only
  // flexible pieces need a second joint, e.g. lips attached to the jaw.
  anchorTo(surface: T.BufferGeometry, bone: T.Bone, weights: Float32Array) {
    this.anchors.set(surface, { joint: this.bones.indexOf(bone), weights });
  }

  private bindPose() {
    const geometry = combine(this.shapes);
    const count = geometry.attributes.position.count;
    const JointIndex = this.bones.length <= 256 ? Uint8Array : Uint16Array;
    const joints = new JointIndex(count * 4);
    const weights = new Uint8Array(count * 4);
    const flexible = this.anchors.size > 0;
    const fullWeight = flexible ? 255 : 1;
    const finishes = new Uint8Array(count * 3);
    let vertex = 0;
    for (const piece of this.shapes) {
      const end = vertex + piece.geometry.attributes.position.count;
      if (piece.geometry.userData.lanternGlass) {
        geometry.userData.lanternGlass = { first: vertex, end };
      }
      const anchor = this.anchors.get(piece.geometry);
      const first = vertex;
      for (; vertex < end; vertex++) {
        joints[vertex * 4] = piece.joint;
        weights[vertex * 4] = fullWeight;
        if (piece.finish >= 0) {
          finishes[vertex * 3 + piece.finish] = 1;
        }
      }
      if (anchor) {
        for (let i = first; i < end; i++) {
          const weight = Math.round(anchor.weights[i - first] * fullWeight);
          joints[i * 4 + 1] = anchor.joint;
          weights[i * 4 + 1] = weight;
          weights[i * 4] = fullWeight - weight;
        }
      }
    }
    this.anchors.clear();
    geometry.setAttribute("tailoring", new T.BufferAttribute(finishes, 3));
    geometry.setAttribute("skinIndex", new T.BufferAttribute(joints, 4));
    geometry.setAttribute(
      "skinWeight",
      new T.BufferAttribute(weights, 4, flexible),
    );
    return geometry;
  }

  geometry() {
    const geometry = this.bindPose();
    this.shapes.length = 0;
    return geometry;
  }

  seasonalGeometry() {
    // Keep a single copy of each vertex and one rig for every costume.
    // Switching the triangle range also preserves the animated pose.
    const geometry = this.bindPose();
    const source = geometry.getIndex()!;
    const size = this.shapes.reduce(
      (total, { geometry, when }) =>
        total + geometry.getIndex()!.count * when.length,
      0,
    );
    const indices =
      source.array instanceof Uint32Array
        ? new Uint32Array(size)
        : new Uint16Array(size);
    let cursor = 0;
    const ranges = seasons.map((season) => {
      const first = cursor;
      let offset = 0;
      for (const { geometry, when } of this.shapes) {
        const length = geometry.getIndex()!.count;
        if (when.includes(season)) {
          indices.set(source.array.subarray(offset, offset + length), cursor);
          cursor += length;
        }
        offset += length;
      }
      return { first, count: cursor - first };
    });
    const colours = costumeColours(
      this.shapes,
      geometry.attributes.color.array,
    );
    this.shapes.length = 0;
    geometry.setIndex(new T.BufferAttribute(indices, 1));
    return (palette: Palette) => {
      // Independent draw range and colours, shared immutable buffers.
      const outfit = new T.BufferGeometry();
      const color = colours(palette);
      outfit.setIndex(geometry.index);
      for (const [key, attribute] of Object.entries(geometry.attributes)) {
        outfit.setAttribute(key, key === "color" ? color : attribute);
      }
      function setSeason(season: Season) {
        const range = ranges[seasons.indexOf(season)];
        outfit.setDrawRange(range.first, range.count);
      }
      setSeason("winter");
      function switchGlass(on: boolean) {
        const { first, end } = geometry.userData.lanternGlass;
        const start = first * 3;
        if (on) {
          color.array.set(
            geometry.attributes.color.array.subarray(start, end * 3),
            start,
          );
        } else {
          color.array.fill(0.046, start, end * 3);
        }
        color.addUpdateRange(start, (end - first) * 3);
        color.needsUpdate = true;
      }
      return { geometry: outfit, setSeason, switchGlass };
    };
  }

  // A pattern is never animated. Only its independent copies can change
  // pose, including eyes, fingers and the held lantern.
  instantiate(geometry: T.BufferGeometry) {
    const rig = new Puppet();
    const copies = new Map<T.Object3D, T.Bone>();
    for (const original of this.bones) {
      const bone = original.clone(false);
      if (original.parent) {
        copies.get(original.parent)!.add(bone);
      }
      rig.bones.push(bone);
      copies.set(original, bone);
    }
    return {
      bone: (source: T.Bone) => copies.get(source)!,
      mesh: rig.finish(geometry),
    };
  }

  finish(geometry: T.BufferGeometry) {
    const mesh = new T.SkinnedMesh(geometry, cloth);
    mesh.customDepthMaterial = clothDepth;
    mesh.add(this.bones[0]);
    mesh.bind(new T.Skeleton(this.bones));
    mesh.boundingSphere = new T.Sphere(new T.Vector3(0, 1.08, 0), 1.6);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }
}
