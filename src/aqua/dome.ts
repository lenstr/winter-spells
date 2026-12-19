import * as T from "three";
import {
  bake,
  ball,
  curve,
  group,
  mesh,
  ring,
  star,
  turn,
  type Point,
} from "../rooms/workshop";
import { parkRadius } from "./plan";
import type { Enamel } from "./park";

export function glassDome(parent: T.Group, p: Enamel) {
  const shell = group(parent);
  const height = 22.44;
  const ribs = 20;
  const door = turn / ribs;
  const level = 1.297;
  const glass = new T.MeshBasicMaterial({
    color: 0x98eeff,
    transparent: true,
    opacity: 0.159,
    side: T.DoubleSide,
    depthWrite: false,
  });
  glass.name = "Стекло купола";
  const panels = group(shell);
  const crown = new T.SphereGeometry(parkRadius, 80, 18, 0, turn, 0, level);
  const walls = new T.SphereGeometry(
    parkRadius,
    72,
    5,
    turn * 0.75 + door,
    turn - 2 * door,
    level,
    turn / 4 - level,
  );
  for (const geo of [crown, walls]) {
    mesh(panels, geo, glass, 0, 0, 0).scale.y = height / parkRadius;
  }
  for (let i = 0; i < ribs; i++) {
    const spoke = group(panels);
    spoke.rotation.y = i * door;
    const profile: Point[] = [];
    for (let n = 0; n <= 22; n++) {
      const a = ((i === 0 ? level : turn / 4) * n) / 22;
      profile.push([0, height * Math.cos(a), -parkRadius * Math.sin(a)]);
    }
    curve(spoke, i % 5 ? p.white : p.gold, profile, 0.062, 28);
    if (i > 0) {
      ball(spoke, p.foam, 0, 0.32, -parkRadius, 0.199);
    }
  }
  for (const a of [level, 0.98, 0.59]) {
    const radius = parkRadius * Math.sin(a);
    const y = height * Math.cos(a);
    ring(panels, p.gold, 0, y, 0, radius, 0.08, true, 80);
    for (let i = 0; i < ribs; i++) {
      ball(
        panels,
        p.foam,
        radius * Math.sin(i * door),
        y,
        -radius * Math.cos(i * door),
        0.136,
      );
    }
  }
  ball(panels, p.gold, 0, height, 0, 0.72, 0.34, 0.72);
  for (const yaw of [0, turn / 4]) {
    star(panels, p.foam, 0, 23.04, 0, 0.72, 6).rotation.y = yaw;
  }
  bake(panels);
  const template = star(new T.Group(), p.foam, 0, 0, 0, 1, 4);
  const sparkle = new T.InstancedMesh(template.geometry, p.foam, ribs);
  sparkle.instanceMatrix.setUsage(T.DynamicDrawUsage);
  sparkle.boundingSphere = new T.Sphere(new T.Vector3(), parkRadius + 1);
  shell.add(sparkle);
  const point = new T.Object3D();
  return (time: number) => {
    for (let i = 0; i < ribs; i++) {
      const progress = (time * 0.17 + (i % 4) / 4) % 1;
      const a = 0.11 + 1.18 * progress;
      const r = parkRadius * Math.sin(a);
      point.position.set(
        -r * Math.sin(i * door),
        height * Math.cos(a),
        -r * Math.cos(i * door),
      );
      point.rotation.y = i * door;
      point.scale.setScalar(0.38 * Math.sin(progress * Math.PI));
      point.updateMatrix();
      sparkle.setMatrixAt(i, point.matrix);
    }
    sparkle.instanceMatrix.needsUpdate = true;
    glass.opacity = 0.144 + 0.025 * Math.cos(time);
  };
}
