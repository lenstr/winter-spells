import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { Parts, type Point } from "../character/model";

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
const cloth = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.73,
});

// Each piece follows a single joint. Bake it in the bind pose so the walking
// cycle, hands, blinking eyes and held objects all fit into one draw call.
export class Puppet {
  private bones: T.Bone[] = [];
  private shapes: T.BufferGeometry[] = [];

  joint(parent: T.Bone | null, at: Point) {
    const bone = new T.Bone();
    bone.position.set(...at);
    parent?.add(bone);
    this.bones.push(bone);
    return bone;
  }

  dress(bone: T.Bone, pieces: Parts) {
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
      const joints = new Uint16Array(n * 4);
      const weights = new Float32Array(n * 4);
      for (let vertex = 0; vertex < n; vertex++) {
        joints[vertex * 4] = index;
        weights[vertex * 4] = 1;
      }
      shape.setAttribute("skinIndex", new T.BufferAttribute(joints, 4));
      shape.setAttribute("skinWeight", new T.BufferAttribute(weights, 4));
      this.shapes.push(shape);
    }
  }

  geometry() {
    const geometry = mergeGeometries(this.shapes);
    this.shapes.length = 0;
    return geometry;
  }

  finish(geometry: T.BufferGeometry) {
    const mesh = new T.SkinnedMesh(geometry, cloth);
    mesh.add(this.bones[0]);
    mesh.bind(new T.Skeleton(this.bones));
    mesh.boundingSphere = new T.Sphere(new T.Vector3(0, 1.08, 0), 1.6);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }
}
