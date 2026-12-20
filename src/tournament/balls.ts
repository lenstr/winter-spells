import * as T from "three";
import { lightSprite, starMap, tau, vec } from "../art";
import { Parts } from "../character/model";
import { stream } from "../guidance";

function quaffle() {
  const root = new T.Group();
  root.name = "Квоффл";
  const parts = new Parts();
  parts.oval([0, 0, 0], [0.27, 0.27, 0.27], 0xeb1619, "gloss", 0, 24, 16);
  for (let i = 0; i < 3; i++) {
    parts.add(
      new T.TorusGeometry(0.269, 0.008, 5, 28).rotateY((i * tau) / 6),
      0x7b111c,
      "gloss",
    );
    for (const sign of [-1, 1]) {
      const curve = new T.TorusGeometry(0.062, 0.011, 5, 12);
      curve.translate(0, 0, 0.26 * sign).rotateY(((i + 0.5) * tau) / 6);
      parts.add(curve, 0xffb051, "gold");
    }
  }
  parts.attach(root);
  root.add(lightSprite(0xff3f19, 1.65, 0.38));
  return root;
}

function bludger() {
  const root = new T.Group();
  root.name = "Бладжер";
  const parts = new Parts();
  parts.oval([0, 0, 0], [0.238, 0.238, 0.238], 0x1d1b32, "gloss", 0, 20, 12);
  for (const side of [-1, 1]) {
    parts.add(
      new T.TorusGeometry(0.235, 0.012, 5, 24).translate(0, 0, 0.041 * side),
      0xc14d24,
      "gold",
    );
  }
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12;
    parts.oval(
      [0.232 * Math.sin(a), 0.232 * Math.cos(a), 0],
      [0.021, 0.021, 0.021],
      0xc59372,
      "gold",
      0,
      6,
      3,
    );
  }
  parts.attach(root);
  return root;
}

function snitch() {
  const root = new T.Group();
  root.name = "Золотой снитч";
  const orb = new Parts();
  orb.oval([0, 0, 0], [0.157, 0.157, 0.157], 0xffbd19, "gold", 0, 22, 14);
  for (const sign of [-1, 1]) {
    orb.add(
      new T.TorusGeometry(0.153, 0.011, 5, 22).rotateX(sign * 0.94),
      0xffe98d,
      "gold",
    );
    orb.jewel([0, 0, 0.159 * sign], 0.078);
  }
  orb.attach(root);
  const feathers = new Parts();
  for (let i = 0; i < 5; i++) {
    const tip = 0.476 - i * 0.059;
    const edge = 0.12 - 0.066 * i;
    feathers.cord(
      [
        [0, 0, 0],
        [0.165, edge * 0.38, i * 0.012],
        [tip, edge, i * 0.037],
      ],
      [0.016, 0.031, 0.002],
      i % 2 ? 0xffe2a2 : 0xfff8da,
      "gloss",
      5,
      6,
    );
  }
  const right = new T.Group();
  feathers.attach(right);
  const left = right.clone();
  left.rotation.y = Math.PI;
  left.position.x = -0.133;
  right.position.x = 0.133;
  const glow = lightSprite(0xffbd33, 2.71, 0.88);
  const glint = lightSprite(0xfff3b1, 1.66, 0.8, starMap);
  root.add(right, left, glow, glint);
  const update = (t: number) => {
    const flap = 0.26 + 0.85 * Math.sin(t * 27);
    right.rotation.z = flap;
    left.rotation.z = flap;
    root.rotation.y = t * 1.6;
    glint.material.rotation = -t * 0.83;
    glint.material.opacity = 0.51 + 0.39 * Math.sin(t * 5);
  };
  return { root, update };
}

// Short, world-space glints help the eye follow the smallest ball. Drop
// the previous trail if a new game starts on a different flight path.
function lightTrail(root: T.Group) {
  const sparks = stream(root, 26, 0.31);
  const path = Array.from({ length: sparks.count }, () => vec());
  let count = 0;
  let first = 0;
  return (time: number, position: T.Vector3) => {
    const moved = path[first].distanceToSquared(position);
    if (moved > 16) {
      count = 0;
    }
    if (count === 0 || moved >= 0.018) {
      first = (first + 1) % path.length;
      path[first].copy(position);
      count = Math.min(count + 1, path.length);
    }
    for (let i = 0; i < count; i++) {
      const p = path[(first + path.length - i) % path.length];
      const u = i / path.length;
      const phase = i * 2.61 + time * 3.1;
      const energy = (1 - u) ** 2 * 3.4;
      sparks.vertices.setXYZ(
        i,
        p.x + 0.14 * u * Math.sin(phase),
        p.y + u * 0.18 * Math.cos(phase),
        p.z,
      );
      sparks.tints.setXYZ(i, energy, energy * 0.59, energy * 0.125);
    }
    sparks.show(count);
  };
}

export function matchBalls(root: T.Group) {
  const red = quaffle();
  const iron = bludger();
  const gold = snitch();
  const trail = lightTrail(root);
  const models = [red, iron, iron.clone(), gold.root];
  root.add(...models);
  return (time: number, balls: readonly T.Vector3[]) => {
    for (let i = 0; i < models.length; i++) {
      models[i].position.copy(balls[i]);
    }
    red.rotation.set(0.4, time * 2.4, time);
    iron.rotation.set(time * 4.1, 0.21, 0);
    models[2].rotation.set(0.63, -time * 4.8, 0);
    gold.update(time);
    trail(time, gold.root.position);
  };
}
