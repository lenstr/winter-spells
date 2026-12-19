import * as T from "three";
import { seasons, type Season } from "../calendar";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { Parts, type Point, materials } from "../character/model";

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

export const gilt = 0xffc662;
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

// Each piece follows a single joint. Bake it in the bind pose so the walking
// cycle, hands, blinking eyes and held objects all fit into one draw call.
export class Puppet {
  private bones: T.Bone[] = [];
  private shapes: { surface: T.BufferGeometry; when: readonly Season[] }[] = [];

  joint(parent: T.Bone | null, at: Point) {
    const bone = new T.Bone();
    bone.position.set(...at);
    parent?.add(bone);
    this.bones.push(bone);
    return bone;
  }

  dress(bone: T.Bone, pieces: Parts, when: readonly Season[] = seasons) {
    const holder = new T.Group();
    pieces.attach(holder);
    const index = this.bones.indexOf(bone);
    bone.updateWorldMatrix(true, false);
    for (const child of holder.children) {
      if (!(child instanceof T.Mesh)) {
        continue;
      }
      const shape = child.geometry as T.BufferGeometry;
      shape.applyMatrix4(bone.matrixWorld);
      const n = shape.getAttribute("position").count;
      const finishes = new Uint8Array(n * 3);
      if (
        child.material === materials.wool ||
        child.material === materials.gloss ||
        child.material === materials.gold
      ) {
        const index =
          child.material === materials.wool
            ? 0
            : child.material === materials.gloss
              ? 1
              : 2;
        for (let vertex = 0; vertex < n; vertex++) {
          finishes[vertex * 3 + index] = 1;
        }
      }
      shape.setAttribute("tailoring", new T.BufferAttribute(finishes, 3));
      const joints = new Uint16Array(n * 4);
      const weights = new Float32Array(n * 4);
      for (let vertex = 0; vertex < n; vertex++) {
        joints[vertex * 4] = index;
        weights[vertex * 4] = 1;
      }
      shape.setAttribute("skinIndex", new T.BufferAttribute(joints, 4));
      shape.setAttribute("skinWeight", new T.BufferAttribute(weights, 4));
      this.shapes.push({ surface: shape, when });
    }
  }

  geometry() {
    const geometry = mergeGeometries(this.shapes.map((piece) => piece.surface));
    this.shapes.length = 0;
    return geometry;
  }

  seasonalGeometry() {
    // Keep a single copy of each vertex and one rig for every costume.
    // Switching the triangle range also preserves the animated pose.
    const geometry = mergeGeometries(this.shapes.map((piece) => piece.surface));
    const source = geometry.getIndex()!;
    const size = this.shapes.reduce(
      (total, { surface, when }) =>
        total + surface.getIndex()!.count * when.length,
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
      for (const { surface, when } of this.shapes) {
        const length = surface.getIndex()!.count;
        if (when.includes(season)) {
          indices.set(source.array.subarray(offset, offset + length), cursor);
          cursor += length;
        }
        offset += length;
      }
      return { first, count: cursor - first };
    });
    this.shapes.length = 0;
    geometry.setIndex(new T.BufferAttribute(indices, 1));
    function setSeason(season: Season) {
      const range = ranges[seasons.indexOf(season)];
      geometry.setDrawRange(range.first, range.count);
    }
    setSeason("winter");
    return { geometry, setSeason };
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
