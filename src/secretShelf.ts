import * as T from "three";
import {
  Scenery,
  block,
  bronze,
  cube,
  gold,
  lightSprite,
  lit,
  paint,
  plane,
  star,
  starMap,
  standard,
  timber,
  vec,
} from "./art";
import type { House } from "./houses";

const bookHeight = 1.41;
const coverDepth = 0.68;

export function secretBookPosition(section: number) {
  const angle = (section * Math.PI) / 6;
  const radius = 9.56 - coverDepth;
  return vec(radius * Math.sin(angle), bookHeight, -radius * Math.cos(angle));
}

export function embroideredCover(house: House) {
  const map = paint(256, (pen) => {
    const binding = pen.createLinearGradient(0, 0, 245, 80);
    binding.addColorStop(0, "#26142d");
    binding.addColorStop(0.22, house.velvet);
    binding.addColorStop(0.72, house.velvet);
    binding.addColorStop(1, "#32152c");
    pen.fillStyle = binding;
    pen.fillRect(0, 0, 256, 256);
    pen.strokeStyle = "#ffda85";
    pen.lineWidth = 5;
    pen.strokeRect(12, 10, 232, 236);
    pen.setLineDash([6, 4]);
    pen.lineWidth = 2;
    pen.strokeRect(23, 19, 210, 218);
    pen.setLineDash([]);
    for (const y of [36, 220]) {
      pen.save();
      pen.translate(128, y);
      pen.rotate(Math.PI / 4);
      pen.fillStyle = "#ffdda3";
      pen.fillRect(-6, -6, 12, 12);
      pen.restore();
    }
    pen.translate(30, 53);
    pen.scale(4.1, 3.15);
    const sign = new Path2D(house.sign);
    pen.fillStyle = "#ffdf93";
    pen.shadowColor = "#" + house.tint.toString(16).padStart(6, "0");
    pen.shadowBlur = 24;
    pen.fill(sign);
    pen.lineWidth = 0.5;
    pen.strokeStyle = "#fff2bc";
    pen.stroke(sign);
    pen.clip(sign);
    pen.shadowBlur = 0;
    pen.strokeStyle = "#9c491e70";
    pen.beginPath();
    for (let i = -48; i < 48; i += 1.3) {
      pen.moveTo(i, 0);
      pen.lineTo(i + 48, 48);
    }
    pen.stroke();
  });
  return new T.MeshBasicMaterial({ map });
}

// A local section looks towards +Z, back into the hall. The runner spans
// radii 8.6 to 11.6, bridging the round wooden floor and the common room.
function passage(set: Scenery, wall: T.Material, house: House) {
  const velvet = standard(new T.Color(house.velvet).getHex());
  const glow = lit(house.tint, 1.55);
  set.put(cube, wall, 0, 7.6, -0.38, 5.24, 8.8, 0.64);
  set.put(cube, timber, 0, -0.07, -0.54, 2.52, 0.134, 3);
  set.put(cube, velvet, 0, 0.002, -0.54, 1.81, 0.008, 3);
  set.put(cube, timber, 0, 3.44, -0.54, 2.71, 0.32, 3);
  for (const direction of [-1, 1]) {
    set.put(cube, wall, direction * 1.98, 1.6, -0.38, 1.28, 3.2, 0.64);
    set.put(cube, wall, direction * 1.37, 1.65, -1.02, 0.26, 3.3, 2.04);
    set.put(cube, timber, direction * 1.23, 0.45, -1.02, 0.055, 0.9, 2.04);
    set.put(cube, gold, direction * 1.23, 0.91, -1.02, 0.055, 0.027, 2.04);
    for (const offset of [0.76, 0.83]) {
      set.put(cube, gold, direction * offset, 0.009, -0.54, 0.021, 0.005, 3);
    }
  }
  for (const z of [-1.94, -0.99, -0.04]) {
    set.put(cube, bronze, 0, 3.25, z, 2.47, 0.1, 0.14);
    set.put(cube, glow, 0, 3.206, z, 1.82, 0.016, 0.034);
    for (const side of [-1, 1]) {
      set.put(block, bronze, side * 1.26, 1.61, z, 0.12, 3.22, 0.19);
      set.put(cube, gold, side * 1.201, 1.61, z, 0.006, 3.22, 0.031);
    }
    set.put(star, gold, 0, 0.01, z, 0.145, 0.235, 0.024, -Math.PI / 2);
  }
  set.put(block, timber, 0, 3.25, 0.35, 2.72, 0.1, 0.61);
  set.put(cube, glow, 0, 3.225, 0.664, 2.57, 0.015, 0.02);
}

export function secretShelf(
  root: T.Group,
  set: Scenery,
  wall: T.Material,
  sliding: Scenery,
  house: House,
) {
  passage(set, wall, house);
  const frame = new T.Group();
  frame.applyMatrix4(set.frame);
  root.add(frame);
  const panel = new T.Group();
  frame.add(panel);
  sliding.put(cube, timber, 0, 1.6, -0.08, 2.48, 3.2, 0.35);
  for (const side of [-1, 1]) {
    sliding.put(block, timber, side * 1.21, 1.59, 0.3, 0.075, 3.18, 0.56);
    sliding.put(cube, gold, side * 1.21, 1.59, 0.587, 0.018, 3.11, 0.02);
  }
  sliding.put(block, bronze, 0, 0.17, 0.3, 2.48, 0.3, 0.55);
  sliding.put(block, bronze, 0, 3.15, 0.3, 2.48, 0.1, 0.55);
  sliding.put(block, gold, 0, bookHeight, 0.46, 0.415, 0.55, 0.4);
  sliding.put(
    plane,
    embroideredCover(house),
    0,
    bookHeight,
    coverDepth,
    0.43,
    0.55,
    1,
  );
  sliding.bake(panel);
  const halo = lightSprite(house.tint, 1.4, 0.37);
  halo.position.set(0, bookHeight, coverDepth + 0.055);
  const glint = lightSprite(0xffebae, 0.26, 0.84, starMap);
  glint.position.set(0.18, bookHeight + 0.24, coverDepth + 0.02);
  panel.add(halo, glint);
  return {
    id: house.id,
    update(time: number, amount: number) {
      // Recess the rails before sliding past the fixed bookcase.
      panel.position.z = -0.87 * T.MathUtils.smoothstep(amount, 0, 0.26);
      panel.position.x = -2.53 * T.MathUtils.smoothstep(amount, 0.16, 1);
      panel.visible = amount < 1;
      const pulse = Math.sin(time * 2.15 + house.tint);
      halo.material.opacity = (0.34 + 0.11 * pulse) * (1 - amount);
      glint.material.rotation = time;
      glint.scale.setScalar(0.24 + 0.12 * pulse);
    },
  };
}
