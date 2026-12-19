import * as T from "three";
import {
  block,
  candle,
  lightSprite,
  paint,
  star,
  starMap,
  tau,
  vec,
} from "./art";
import type { Save } from "./rules";
import { distance, sites, type Point } from "./land";

export function letterAction(pos: Point, save: Save) {
  if (save.medals.includes("letter")) {
    return;
  }
  if (!save.letter && distance(pos, sites.owls) < 3.15) {
    return "Взять письмо";
  }
  if (save.letter && distance(pos, sites.garden) < 3.15) {
    return "Разбудить цветок";
  }
}

function envelope() {
  const stamp = paint(256, (ctx) => {
    ctx.fillStyle = "#ffe7b0";
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = "#bf7e44";
    ctx.lineWidth = 5;
    ctx.strokeRect(7, 7, 242, 242);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(128, 151);
    ctx.lineTo(256, 0);
    ctx.moveTo(0, 256);
    ctx.lineTo(108, 128);
    ctx.moveTo(256, 256);
    ctx.lineTo(148, 128);
    ctx.stroke();
    ctx.fillStyle = "#99283a";
    ctx.beginPath();
    ctx.ellipse(128, 144, 26, 38, 0, 0, tau);
    ctx.fill();
  });
  const mail = new T.Mesh(
    block,
    new T.MeshStandardMaterial({
      map: stamp,
      emissive: 0x9c5e1b,
      emissiveIntensity: 0.43,
    }),
  );
  mail.scale.set(0.61, 0.42, 0.049);
  const seal = new T.Mesh(star, candle);
  seal.position.set(0, -0.064, 0.66);
  seal.scale.set(0.085, 0.134, 0.1);
  mail.add(seal);
  return mail;
}

export function owlPost(save: Save) {
  const root = new T.Group();
  const mail = envelope();
  const halo = lightSprite(0xffaf42, 1.41, 0.53);
  const message = new T.Group();
  message.add(halo, mail);
  const bloom = new T.Group();
  const petal = new T.SphereGeometry(1, 14, 9);
  petal.scale(0.095, 0.207, 0.065);
  petal.translate(0, 0.17, 0);
  const rose = new T.MeshStandardMaterial({
    color: 0xff7aaf,
    emissive: 0xff236b,
    emissiveIntensity: 0.88,
  });
  const iris = new T.MeshStandardMaterial({
    color: 0xffc7cf,
    emissive: 0xff885c,
    emissiveIntensity: 1.26,
  });
  for (let i = 0; i < 14; i++) {
    const leaf = new T.Mesh(petal, i % 2 ? rose : iris);
    leaf.rotation.order = "ZXY";
    leaf.rotation.set(i % 2 ? -0.22 : 0.48, 0, (tau * i) / 14);
    if (i % 2 === 0) {
      leaf.scale.setScalar(0.79);
    }
    bloom.add(leaf);
  }
  bloom.add(
    lightSprite(0xffbc53, 0.59, 1, starMap),
    lightSprite(0xff6997, 1.62, 0.48),
  );
  const blossom = vec(30.89, 6.51, -15.3);
  bloom.position.copy(blossom);
  bloom.rotation.y = -Math.PI / 2;
  root.add(message, bloom);
  let size = save.medals.includes("letter") ? 1 : 0;
  function update(
    t: number,
    dt: number,
    pos: T.Vector3,
    heading: number,
    airborne: boolean,
  ) {
    const delivered = save.medals.includes("letter");
    bloom.visible = delivered;
    if (delivered) {
      size = T.MathUtils.damp(size, 1, 4, dt);
      bloom.scale.setScalar(size * (1.08 + 0.07 * Math.sin(t * 2.9)));
      bloom.rotation.z = 0.28 * Math.sin(t * 0.92);
    }
    message.visible = !delivered && !airborne;
    if (!message.visible) {
      return;
    }
    const bob = Math.sin(t * 2.63) * 0.073;
    if (save.letter) {
      message.position
        .set(0.68, 1.79 + bob, -0.15)
        .applyAxisAngle(T.Object3D.DEFAULT_UP, heading)
        .add(pos);
      message.rotation.y = heading;
      message.scale.setScalar(0.53);
    } else {
      message.position.set(-30.8, 5.13 + bob, -16.22);
      message.rotation.y = Math.PI / 2;
      message.scale.setScalar(1);
    }
    message.rotation.z = Math.sin(t * 1.67) * 0.15;
  }
  return { root, update, blossom, mail: message };
}
