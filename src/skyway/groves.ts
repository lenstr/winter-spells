import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { groveMaps } from "../courtyardTrees";
import { bareNeedles, needleMap } from "../estate/spruce";
import { randomSequence } from "../random";
import type { Season } from "../calendar";

// Keep a single instanced draw per species and parcel. Use the same sprays
// as in the courtyard, with fewer subdivisions in the outer valley.
function foliage(map: T.Texture) {
  const material = new T.MeshLambertMaterial({
    map,
    vertexColors: true,
    side: T.DoubleSide,
    alphaTest: 0.27,
  });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.barkMap = { value: groveMaps.bark };
    // Branch UVs start at V=2. The trunks keep their natural colour even
    // when the canopy has an autumn or blossom tint.
    shader.vertexShader = shader.vertexShader.replace(
      "#include <color_vertex>",
      `#include <color_vertex>
       if (uv.y > 1.5) vColor.rgb = color.rgb;`,
    );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nuniform sampler2D barkMap;",
      )
      .replace(
        "#include <map_fragment>",
        `
        if (vMapUv.y > 1.5) {
          diffuseColor *= texture2D(barkMap, vMapUv - vec2(0.,2.));
        } else {
          diffuseColor *= texture2D(map, vMapUv);
        }`,
      );
  };
  return material;
}

function limb(from: T.Vector3, to: T.Vector3, radius: number) {
  const mesh = new T.CylinderGeometry(
    radius * 0.46,
    radius,
    from.distanceTo(to),
    6,
    1,
    true,
  );
  const axis = to.clone().sub(from).normalize();
  mesh.applyQuaternion(
    new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), axis),
  );
  const middle = to.clone().lerp(from, 0.5);
  mesh.translate(middle.x, middle.y, middle.z);
  const uv = mesh.getAttribute("uv");
  for (let i = 0; i < uv.count; i++) {
    uv.setY(i, uv.getY(i) + 2);
  }
  return mesh;
}

function treeShape(broad: boolean) {
  const rand = randomSequence(broad ? 1710 : 132);
  const wood = [
    limb(
      new T.Vector3(0, -0.21, 0),
      new T.Vector3(0, broad ? 0.72 : 0.97, 0),
      0.047,
    ),
  ];
  const sprays: T.BufferGeometry[] = [];
  if (broad) {
    for (let i = 0; i < 13; i++) {
      const progress = i / 13;
      const turn = 2.4 * i;
      const side = Math.cos(turn);
      const forward = Math.sin(turn);
      const reach = 0.222 * (1 - progress ** 2);
      const centre = new T.Vector3(
        side * reach,
        0.48 + 0.368 * progress,
        forward * reach,
      );
      if (i % 2 === 0) {
        wood.push(limb(new T.Vector3(0, centre.y - 0.19, 0), centre, 0.022));
      }
      for (let j = 0; j < 3; j++) {
        const size = 0.35 + rand() * 0.12;
        const patch = new T.PlaneGeometry(size, size, 2, 1);
        patch.attributes.position.setZ(1, 0.055);
        patch.attributes.position.setZ(4, 0.055);
        patch.rotateX(-0.3 - j * 0.5).rotateY(-turn + j * 1.26);
        patch.translate(centre.x, centre.y, centre.z);
        sprays.push(patch);
      }
    }
  } else {
    for (let i = 0; i < 8; i++) {
      const taper = i / 8;
      const count = 9 - Math.floor(i * 0.68);
      for (let j = 0; j < count; j++) {
        const angle = (2 * Math.PI * (j + rand() * 0.3)) / count + i * 1.73;
        const length = (0.32 - 0.277 * taper) * (0.9 + rand() * 0.2);
        const width = length * (1.4 + taper);
        const base = 0.43 + 0.64 * taper + rand() * 0.035;
        const patch = new T.PlaneGeometry(width, 1, 2, 1);
        const points = patch.attributes.position;
        const uv = patch.attributes.uv;
        for (let k = 0; k < points.count; k++) {
          const out = uv.getY(k);
          const lateral = points.getX(k);
          const y =
            base - Math.abs(lateral) * 0.43 - out * (length * 0.49 + 0.055);
          points.setXYZ(k, lateral * (0.46 + out * 0.54), y, length * out);
        }
        patch.rotateY(angle);
        sprays.push(patch);
      }
    }
  }
  const shape = mergeGeometries([...wood, ...sprays]);
  const positions = shape.getAttribute("position");
  const color = new T.BufferAttribute(new Float32Array(positions.count * 3), 3);
  for (let i = 0; i < color.count; i++) {
    const height = positions.getY(i);
    const light = 0.49 + height * 1.09;
    color.setXYZ(i, light, light, light);
  }
  shape.setAttribute("color", color);
  shape.computeVertexNormals();
  return shape;
}

export function groves() {
  const pine = foliage(bareNeedles);
  const maple = foliage(groveMaps.leaves);
  return {
    shapes: [treeShape(false), treeShape(true)],
    materials: [pine, maple],
    refresh(season: Season) {
      pine.map = season === "winter" ? needleMap : bareNeedles;
      maple.map = season === "spring" ? groveMaps.flowers : groveMaps.leaves;
    },
  };
}
