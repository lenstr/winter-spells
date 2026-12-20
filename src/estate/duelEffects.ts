import * as T from "three";
import {
  ball,
  lightSprite,
  lit,
  mist,
  paint,
  starMap,
  tau,
  up,
  vec,
} from "../art";

import { rivals } from "./rivals";

function seal(guard: boolean) {
  const map = paint(384, (ctx) => {
    ctx.translate(192, 192);
    ctx.strokeStyle = ctx.fillStyle = guard ? "#8ffbff" : "#ffffff";
    ctx.shadowColor = guard ? "#13a3ff" : "#ffffff";
    ctx.shadowBlur = 7;
    ctx.lineWidth = 3;
    for (const radius of [129, 164, 173]) {
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, tau);
      ctx.stroke();
    }
    ctx.beginPath();
    for (let i = 0; i < 32; i++) {
      ctx.rotate(tau / 32);
      if (i % 4 === 0) {
        ctx.moveTo(0, 184);
        ctx.lineTo(-10, 148);
        ctx.lineTo(0, 109);
        ctx.lineTo(10, 148);
        ctx.closePath();
      } else {
        ctx.moveTo(4, 147);
        ctx.arc(0, 147, 4, 0, tau);
      }
    }
    ctx.fill();
    ctx.shadowColor = guard ? "#ffb12f" : "#ffffff";
    ctx.strokeStyle = guard ? "#ffe8a6" : "#ffffff";
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      ctx.rotate(tau / 8);
      ctx.moveTo(0, 115);
      ctx.quadraticCurveTo(9, 58, 38, 92);
      ctx.quadraticCurveTo(61, 58, 81, 81);
    }
    ctx.stroke();
  });
  const segments = guard ? 20 : 1;
  const geometry = new T.PlaneGeometry(2, 2, segments, segments);
  if (guard) {
    // Curve the rim back around the shoulders, leaving the centre clear.
    const points = geometry.attributes.position;
    for (let i = 0; i < points.count; i++) {
      const radiusSq = points.getX(i) ** 2 + points.getY(i) ** 2;
      points.setZ(i, -0.42 * radiusSq);
    }
  }
  const material = new T.MeshBasicMaterial({
    map,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
  });
  return new T.Mesh(geometry, material);
}

function makeEffects(scene: T.Scene) {
  const root = new T.Group();
  const circle = seal(false);
  const shield = seal(true);
  const bolt = new T.Group();
  const core = new T.Mesh(ball, lit(0xffffff, 1));
  // Keep the star and the coloured halo visible through the core.
  core.material.depthWrite = false;
  core.scale.setScalar(0.109);
  const halo = lightSprite(0xffffff, 1.18, 0.9);
  const star = lightSprite(0xfffce5, 0.46, 0.72, starMap);
  bolt.add(core, halo, star);

  const count = 54;
  const points = new T.BufferAttribute(new Float32Array(count * 3), 3);
  points.setUsage(T.DynamicDrawUsage);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", points);
  const sparks = new T.Points(
    geometry,
    new T.PointsMaterial({
      map: mist,
      size: 0.151,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexColors: true,
    }),
  );
  const light = new T.BufferAttribute(new Float32Array(count * 3), 3);
  for (let i = 0; i < count; i++) {
    const strength = (1 - i / count) * (i % 4 === 0 ? 3.2 : 1.6);
    light.setXYZ(i, strength, strength, strength);
  }
  geometry.setAttribute("color", light);
  sparks.frustumCulled = false;
  root.add(circle, shield, bolt, sparks);
  scene.add(root);

  return { root, circle, shield, bolt, core, halo, star, sparks, points };
}

export function duelEffects(scene: T.Scene) {
  let effects: ReturnType<typeof makeEffects> | undefined;
  const axis = vec();
  const across = vec();
  const vertical = vec();
  const ember = vec();
  const tint = new T.Color();
  function update(
    time: number,
    rival: number,
    origin: T.Vector3,
    target: T.Vector3,
    charge: number,
    travel: number,
    guard: number,
  ) {
    effects ??= makeEffects(scene);
    const { root, circle, shield, bolt, core, halo, star, sparks, points } =
      effects;
    root.visible = true;
    axis.subVectors(target, origin).normalize();
    across.crossVectors(axis, up).normalize();
    vertical.crossVectors(across, axis);
    tint.setHex(rivals[rival].colour);
    circle.position.copy(origin).addScaledVector(axis, 0.46);
    circle.visible = charge > 0;
    if (circle.visible) {
      circle.lookAt(target);
      circle.rotateZ(time * 0.87);
      circle.scale.setScalar(0.31 + charge * 0.51);
      circle.material.opacity = Math.sqrt(charge);
      circle.material.color.copy(tint).multiplyScalar(2.4);
    }
    shield.visible = guard > 0;
    if (shield.visible) {
      shield.position.copy(target).addScaledVector(axis, -0.62);
      shield.lookAt(origin);
      shield.rotateZ(-time * 1.24);
      shield.scale.setScalar(1.37 - guard * 0.32);
      shield.material.opacity = guard;
    }
    const flying = travel >= 0;
    bolt.visible = flying || circle.visible;
    sparks.visible = flying;
    if (!bolt.visible) {
      return;
    }
    core.material.color.copy(tint).multiplyScalar(2.6);
    halo.material.color.copy(tint).multiplyScalar(1.8);
    star.material.rotation = time * 3.11;
    bolt.scale.setScalar(
      (flying ? 1 : charge) * (1 + 0.07 * Math.sin(time * 9)),
    );
    if (!flying) {
      bolt.position.copy(circle.position);
      return;
    }

    // Sample the same arc for the core and its wake, even at low frame rates.
    sparks.material.color.copy(tint).multiplyScalar(1.84);
    let used = 0;
    for (let i = 0; i < points.count; i++) {
      const age = i / points.count;
      const progress = travel - age * 0.57;
      if (progress < 0) {
        break;
      }
      ember.lerpVectors(circle.position, target, progress);
      ember.y += 0.32 * Math.sin(progress * Math.PI);
      const angle = 2.4 * i + time * 6;
      const radius = age * (0.18 + 0.12 * Math.cos(i * 5));
      ember.addScaledVector(across, radius * Math.cos(angle));
      ember.addScaledVector(vertical, radius * Math.sin(angle));
      if (i === 0) {
        bolt.position.copy(ember);
      }
      points.setXYZ(used++, ember.x, ember.y, ember.z);
    }
    sparks.geometry.setDrawRange(0, used);
    points.needsUpdate = true;
  }
  return {
    update,
    hide() {
      if (effects) {
        effects.root.visible = false;
      }
    },
  };
}
