import * as T from "three";
import {
  bake,
  ball,
  block,
  curve,
  group,
  lit,
  painting,
  panel,
  ring,
  star,
  surface,
} from "../rooms/workshop";
import { doorRadius, sides } from "./kingdomPlan";
import { masonry, shellMedallion } from "./galleries";
import { floorLevel } from "./palacePassage";
import type { Passage } from "./palacePassage";

const gold = surface(0xffbf5f, 0.46, 0.29);
const bronze = surface(0x9b593f, 0.42, 0.38);
const nacre = surface(0xffead3, 0.19, 0.33);
const navy = surface(0x102758, 0.24, 0.33);
const height = 5.68;
const middle = -3.84;

// The two halves of a nautilus inlay meet along the seam. The canvas
// supplies the finest gold wire and scales between the raised brass ribs.
function enamel(inner: boolean) {
  const map = painting(384, 960, (ctx) => {
    const glass = ctx.createLinearGradient(0, 0, 0, 960);
    glass.addColorStop(0, "#102946");
    glass.addColorStop(0.35, inner ? "#683e93" : "#057279");
    glass.addColorStop(0.74, inner ? "#3d276c" : "#04476b");
    glass.addColorStop(1, "#101c43");
    ctx.fillStyle = glass;
    ctx.fillRect(0, 0, 384, 960);
    ctx.lineWidth = 2;
    for (let row = 0; row < 29; row++) {
      for (let i = -1; i < 7; i++) {
        const x = (i + (row % 2) / 2) * 64;
        const y = row * 36;
        ctx.beginPath();
        ctx.arc(x, y, 34, 0, Math.PI);
        ctx.strokeStyle = "rgba(165,241,255,0.19)";
        ctx.stroke();
        ctx.fillStyle = "rgba(0,12,61,0.15)";
        ctx.fill();
      }
    }
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#ffcf7e";
    ctx.strokeRect(21, 28, 342, 904);
    for (const flip of [1, -1]) {
      ctx.save();
      ctx.translate(0, 480);
      ctx.scale(1, flip);
      ctx.beginPath();
      ctx.moveTo(47, 439);
      ctx.bezierCurveTo(240, 368, 305, 190, 273, 59);
      ctx.bezierCurveTo(266, -4, 348, -24, 342, 37);
      ctx.bezierCurveTo(338, 83, 293, 48, 321, 27);
      ctx.stroke();
      for (let j = 0; j < 11; j++) {
        const a = (j * Math.PI) / 20;
        ctx.beginPath();
        ctx.arc(
          246 * Math.cos(a),
          246 * Math.sin(a),
          j % 2 ? 3 : 6,
          0,
          2 * Math.PI,
        );
        ctx.fillStyle = "#ffe4a0";
        ctx.fill();
      }
      ctx.restore();
    }
  });
  return new T.MeshStandardMaterial({ map, roughness: 0.36, metalness: 0.18 });
}

function doorLeaf(glass: T.Material, pearl: T.Material) {
  const leaf = new T.Group();
  block(leaf, navy, 0, 0, 0, doorRadius, height, 0.16);
  for (const face of sides) {
    const relief = group(leaf);
    relief.scale.z = face;
    panel(relief, glass, 0, 0, 0.082, doorRadius, height);
    const crest = group(relief, -doorRadius / 2, 0, 0.09);
    for (const sign of sides) {
      block(relief, gold, sign * 1.058, 0, 0.091, 0.075, height, 0.068);
      block(relief, gold, 0, sign * 2.74, 0.091, doorRadius, 0.09, 0.064);
      curve(
        crest,
        gold,
        [
          [0.09, sign * 2.49, 0],
          [0.92, sign * 2.25, 0],
          [1.71, sign * 1.43, 0],
          [1.7, sign * 0.86, 0],
        ],
        0.034,
      );
      star(crest, gold, 1.75, sign * 1.99, 0, 0.21, 4);
      ball(crest, pearl, 1.75, sign * 1.99, 0.045, 0.067);
    }
    for (const radius of [0.58, 1.14, 1.23]) {
      const arc = new T.TorusGeometry(radius, 0.042, 6, 28, Math.PI);
      const rim = new T.Mesh(arc, gold);
      rim.rotation.z = -Math.PI / 2;
      crest.add(rim);
    }
    for (let i = -4; i <= 4; i++) {
      const spoke = group(crest);
      spoke.rotation.z = i * 0.34;
      ball(spoke, i % 2 ? nacre : gold, 0.852, 0, 0, 0.264, 0.087, 0.045);
    }
    ball(crest, gold, 0.26, 0, 0, 0.229, 0.456, 0.075);
    ball(crest, pearl, 0.26, 0, 0.05, 0.154, 0.334, 0.054);
  }
  bake(leaf);
  return leaf;
}

function secretPanels(root: T.Group, passage: Passage) {
  const shell = new T.Group();
  const hatch = passage.hatches.find((entry) => !entry.royal)!;
  masonry(shell, gold, -6.68, [{ ...hatch.wall, x: 0, z: 0 }]);
  for (const angle of [0, Math.PI]) {
    shellMedallion(shell, gold, 0, 0, angle);
  }
  bake(shell);
  const grille = new T.Group();
  for (let i = -4; i <= 4; i++) {
    const x = i * 0.428;
    block(grille, gold, x, -3.85, 0, 0.082, height, 0.077);
    for (const y of [-5.64, -2.14]) {
      block(grille, bronze, x, y, 0, 0.32, 0.32, 0.09).rotation.z = Math.PI / 4;
      ball(grille, nacre, x, y, 0, 0.113);
    }
  }
  for (const y of [-5.64, -2.14]) {
    block(grille, gold, 0, y, 0, 3.98, 0.085, 0.083);
  }
  bake(grille);
  const stars = sides.map((side) => lit(side < 0 ? 0x65fff8 : 0xff9bc3, 1));
  const seals = new T.Group();
  block(seals, navy, 0, 0, 0, 2.38, 1.14, 0.17);
  for (const [index, side] of sides.entries()) {
    for (const face of sides) {
      ring(seals, gold, side * 0.59, 0, face * 0.11, 0.46, 0.044);
      star(seals, stars[index], side * 0.59, 0, face * 0.14, 0.406);
    }
  }
  bake(seals);
  const models = passage.hatches.map(({ royal, wall }) => {
    const mesh = royal ? grille.clone() : shell.clone();
    mesh.position.set(wall.x, 0, wall.z);
    if (royal) {
      mesh.rotation.y = Math.PI / 2;
      const locks = seals.clone();
      locks.position.y = -3.76;
      mesh.add(locks);
    }
    root.add(mesh);
    return mesh;
  });
  const mainSeal = seals.clone();
  mainSeal.position.set(0, -3.76, passage.portals[1].z + 0.38);
  root.add(mainSeal);
  const warm = new T.Color(0xffc96a);
  const dark = new T.Color(0x655785);
  const colours = [new T.Color(0x65fff8), new T.Color(0xff9bc3)];
  return (time: number) => {
    for (const [index, hatch] of passage.hatches.entries()) {
      const mesh = models[index];
      mesh.visible = hatch.amount < 0.98;
      mesh.position.y = -(Math.abs(floorLevel) - 0.75) * hatch.amount;
    }
    mainSeal.visible = !passage.watch?.granted;
    for (const [index, side] of sides.entries()) {
      const lit = passage.watch?.isLit(side);
      const pulse = 0.5 + 0.5 * Math.sin(time * 2.7 + index);
      stars[index].color
        .copy(lit ? colours[index] : dark)
        .lerp(warm, lit ? 0 : pulse * 0.26);
      if (lit) {
        stars[index].color.multiplyScalar(1.7 + pulse);
      }
    }
  };
}

export function royalDoors(root: T.Group, passage: Passage) {
  const drawHatches = secretPanels(root, passage);
  const frames = group(root);
  const tideEnamel = enamel(false);
  const throneEnamel = enamel(true);
  const gates = passage.portals.map((portal, index) => {
    const pearl = lit(index ? 0xffc28e : 0x80fff8, 1.8);
    const leaf = doorLeaf(index === 1 ? throneEnamel : tideEnamel, pearl);
    const pair = sides.map((side, i) => {
      const x = portal.x + side * (portal.radius + 0.16);
      const post = group(frames, x, middle, portal.z);
      block(post, bronze, 0, 0, 0, 0.31, height, 0.68);
      for (const facing of sides) {
        const edge = group(post, 0, 0, 0.34 * facing);
        block(edge, gold, 0, 0, 0, 0.23, height, 0.054);
        block(edge, navy, 0, 0, 0, 0.134, height, 0.072);
        for (const y of [-2.32, -1.16, 0, 1.16, 2.32]) {
          ring(edge, gold, 0, y, 0, 0.115, 0.034);
          ball(edge, pearl, 0, y, 0, 0.1);
        }
      }
      const moving = i ? leaf : leaf.clone();
      moving.scale.x = (side * portal.radius) / doorRadius;
      moving.position.set(portal.leaves[i].x, middle, portal.z);
      root.add(moving);
      return moving;
    });
    block(
      frames,
      gold,
      portal.x,
      -1.09,
      portal.z,
      2 * portal.radius + 0.72,
      0.23,
      0.72,
    );
    return (time: number) => {
      pearl.color.setScalar(
        1.6 + 0.3 * Math.sin(time * 2.6) + 2.3 * portal.amount,
      );
      pearl.color.multiply(index ? amber : sea);
      for (const [i, object] of pair.entries()) {
        object.position.x = portal.leaves[i].x;
        object.visible = portal.amount < 1;
      }
    };
  });
  const sea = new T.Color(0x80fff8);
  const amber = new T.Color(0xffc28e);
  bake(frames);
  return (time: number) => {
    drawHatches(time);
    for (const gate of gates) {
      gate(time);
    }
  };
}
