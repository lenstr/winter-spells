import { lanternGlow } from "./lanterns";
import * as T from "three";
import {
  Scenery,
  bronze,
  lantern,
  lightSprite,
  paint,
  randomSequence,
  tau,
  up,
  vec,
} from "./art";
import type { Season } from "./calendar";

export type GrowingSeason = Exclude<Season, "winter">;

const colors = {
  autumn: [0xff9930, 0xf45119, 0xffc33f, 0xe83912, 0xe5641b],
  spring: [0xffb5c5, 0xffdfd6, 0xff8aab, 0xffccd1, 0xf6a2c6],
  summer: [0x81b538, 0x4e963d, 0xb5c938, 0x389640, 0x82bd45],
};

// The same serrated outline is used on the branches and in the leaf litter.
export function mapleLeaf() {
  return new Path2D(
    "M0 0.63 L-0.64 0.72 L-0.56 0.47 L-1 0.18 L-0.8 0.13 L-0.86 -0.29 " +
      "L-0.43 -0.15 L-0.46 -0.45 L-0.24 -0.36 L0 -1 L0.25 -0.36 L0.49 -0.46 " +
      "L0.42 -0.13 L0.91 -0.3 L0.81 0.12 L1 0.17 L0.55 0.46 L0.62 0.72 Z",
  );
}

function leafSpray(blossoms: boolean) {
  const rand = randomSequence(13971);
  const blade = mapleLeaf();
  return paint(512, (ctx) => {
    // Layer lobes from shaded to sunlit. Their ragged edges break up the
    // silhouette even in the middle distance when the individual leaves fade.
    for (let lobe = 0; lobe < 20; lobe++) {
      const t = lobe / 20;
      const a = lobe * 2.4;
      const spread = 146 * Math.sqrt(1 - t);
      const x = 256 + Math.sin(a) * spread;
      const y = 256 + Math.cos(a) * spread - t * 32;
      for (let i = 0; i < 21; i++) {
        const r = Math.sqrt(rand()) * 94;
        const b = rand() * tau;
        const size = 7 + rand() * 16;
        ctx.save();
        ctx.translate(x + r * Math.cos(b), y + r * Math.sin(b));
        ctx.rotate(rand() * tau);
        ctx.scale(size, size * (0.63 + rand() * 0.62));
        const tone = Math.floor(98 + t * 60 + rand() * 99);
        ctx.fillStyle = `rgb(${tone},${tone},${tone})`;
        ctx.fill(blade);
        ctx.strokeStyle = "#fffee15f";
        ctx.lineWidth = 0.068;
        ctx.beginPath();
        ctx.moveTo(0, -0.86);
        ctx.lineTo(0, 0.77);
        ctx.stroke();
        if (blossoms && i > 11) {
          ctx.fillStyle = rand() > 0.32 ? "#fff8ff" : "#f87baf";
          ctx.beginPath();
          for (let k = 0; k < 5; k++) {
            const angle = (k * tau) / 5;
            const px = 0.35 * Math.sin(angle);
            const py = 0.35 * Math.cos(angle);
            ctx.moveTo(px, py);
            ctx.arc(px, py, 0.36, 0, tau);
          }
          ctx.fill();
          ctx.fillStyle = "#ffc028";
          ctx.beginPath();
          ctx.arc(0, 0, 0.17, 0, tau);
          ctx.fill();
        }
        ctx.restore();
      }
    }
  });
}

function barkTexture() {
  const rand = randomSequence(6951);
  return paint(256, (ctx) => {
    ctx.fillStyle = "#704438";
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 520; i++) {
      const x = rand() * 256;
      const y = rand() * 416 - 160;
      ctx.strokeStyle = i % 3 ? "#32192751" : "#ffa45738";
      ctx.lineWidth = 1 + rand() * 4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 11 * rand(), y + 34, x - 5, y + rand() * 180);
      ctx.stroke();
    }
  });
}

const leaves = leafSpray(false);
const flowers = leafSpray(true);
const bark = new T.MeshStandardMaterial({
  map: barkTexture(),
  roughness: 0.94,
});
export const groveMaps = { leaves, flowers, bark: bark.map! };
const limb = new T.CylinderGeometry(0.61, 1, 1, 8, 1, true);
const foldedSpray = new T.PlaneGeometry(1, 1, 2, 1);
foldedSpray.attributes.position.setZ(1, 0.092);
foldedSpray.attributes.position.setZ(4, 0.092);
foldedSpray.computeVertexNormals();
const curvedSpray = new T.PlaneGeometry(1, 1, 2, 2);
curvedSpray.attributes.position.setZ(4, 0.108);
curvedSpray.computeVertexNormals();

export function plantGrove(
  root: T.Group,
  trees: number[][],
  detail = true,
  hangLights = true,
) {
  const rand = randomSequence(73948);
  const wood = new Scenery();
  const sprays: T.Matrix4[] = [];
  const tones: number[] = [];
  const transform = new T.Object3D();

  function branch(start: T.Vector3, tip: T.Vector3, width: number) {
    const center = start.clone().lerp(tip, 0.5);
    const dir = tip.clone().sub(start);
    const pitch = new T.Quaternion().setFromUnitVectors(up, dir.normalize());
    const angles = new T.Euler().setFromQuaternion(pitch, "YXZ");
    wood.put(
      limb,
      bark,
      center.x,
      center.y,
      center.z,
      width,
      start.distanceTo(tip) + width * 0.58,
      width,
      angles.x,
      angles.y,
      angles.z,
    );
  }

  function cluster(center: T.Vector3, radius: number, tone: number) {
    const count = detail ? 10 : 6;
    for (let j = 0; j < count; j++) {
      const a = j * 2.4 + rand() * 0.6;
      const pitch = (j / count - 0.45) * 2.9;
      const r = radius * (0.26 + rand() * 0.41);
      transform.position.copy(center);
      transform.position.x += Math.sin(a) * r;
      transform.position.z += Math.cos(a) * r;
      transform.position.y -= Math.sin(pitch) * r;
      transform.rotation.set(
        pitch * (detail ? 0.76 : 0.52),
        a,
        tau * rand(),
        "YXZ",
      );
      const width = radius * (1.38 + rand() * 0.52);
      transform.scale.set(width, width * 0.89, width);
      transform.updateMatrix();
      sprays.push(transform.matrix.clone());
      tones.push(tone + 0.98 * rand());
    }
  }

  function hangingLight(tip: T.Vector3, length: number) {
    const base = tip.clone();
    base.y -= length;
    wood.beam(tip, base, 0.014, bronze);
    lantern(wood, base.x, base.y - 0.39, base.z, 0.77);
    const halo = lightSprite(0xff9f22, 1.94, 0.93);
    halo.position.copy(base);
    halo.position.y -= 0.39;
    lanternGlow(halo);
    root.add(halo);
  }

  for (const [index, [x, z, h, y = -0.06]] of trees.entries()) {
    const lean = rand() * tau;
    const foot = vec(x, y, z);
    const trunk = vec(
      x + h * 0.034 * Math.sin(lean),
      y + h * 0.29,
      z + h * 0.034 * Math.cos(lean),
    );
    const fork = vec(x, y + h * 0.55, z);
    const crown = vec(
      x - Math.sin(lean) * h * 0.057,
      y + h * 0.86,
      z + h * 0.029,
    );
    branch(foot, trunk, h * 0.064);
    branch(trunk, fork, h * 0.042);
    branch(fork, crown, h * 0.025);
    cluster(crown, h * 0.135, index);
    if (detail) {
      for (let i = 0; i < 7; i++) {
        const angle = i * 0.9 + lean;
        const start = foot.clone().lerp(trunk, 0.22);
        const end = vec(
          x + 0.154 * h * Math.sin(angle),
          y - 0.014 * h,
          z + 0.154 * h * Math.cos(angle),
        );
        branch(start, end, 0.035 * h);
      }
    }
    const count = detail ? 13 : 9;
    for (let i = 0; i < count; i++) {
      const t = i / count;
      const a = i * 2.4 + lean;
      const reach = h * (0.255 - 0.101 * t + rand() * 0.029);
      const start = trunk.clone().lerp(fork, t * 1.28);
      const elbow = vec(
        x + reach * Math.sin(a) * 0.58,
        start.y + h * 0.086,
        z + reach * Math.cos(a) * 0.58,
      );
      const height = y + h * (0.452 + t * 0.335 + rand() * 0.035);
      const end = vec(
        x + Math.sin(a + 0.15) * reach,
        height,
        z + Math.cos(a + 0.15) * reach,
      );
      branch(start, elbow, h * 0.024);
      branch(elbow, end, h * 0.015);
      const tone = rand() < 0.73 ? index : index + 2;
      cluster(end, h * (0.101 + rand() * 0.037), tone);
      const twig = vec(
        x + Math.sin(a - 0.37) * reach * 0.73,
        height + h * 0.057,
        z + Math.cos(a - 0.37) * reach * 0.73,
      );
      if (detail) {
        branch(elbow, twig, h * 0.011);
        if (hangLights && !index && i < 6) {
          hangingLight(end, 1.21 + rand() * 0.61);
        }
      }
      cluster(twig, h * 0.118, tone);
    }
  }
  wood.bake(root);
  const material = new T.MeshStandardMaterial({
    map: leaves,
    alphaTest: 0.41,
    side: T.DoubleSide,
    roughness: 0.91,
  });
  const canopy = new T.InstancedMesh(
    detail ? curvedSpray : foldedSpray,
    material,
    sprays.length,
  );
  sprays.forEach((value, i) => canopy.setMatrixAt(i, value));
  canopy.castShadow = canopy.receiveShadow = detail;
  root.add(canopy);
  return (season: GrowingSeason) => {
    material.map = season === "spring" ? flowers : leaves;
    const palette = colors[season];
    const color = new T.Color();
    for (const [i, tone] of tones.entries()) {
      color.setHex(palette[Math.floor(tone) % palette.length]);
      color.multiplyScalar(0.82 + (tone % 1) * 0.59);
      canopy.setColorAt(i, color);
    }
    if (canopy.instanceColor) {
      canopy.instanceColor.needsUpdate = true;
    }
  };
}
