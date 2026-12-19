import * as T from "three";
import type { Palette } from "./materials";
import {
  bake,
  ball,
  bar,
  block,
  cylinder,
  group,
  lathe,
  lit,
  mesh,
  painting,
  panel,
  radial,
  ring,
  rng,
  star,
  surface,
  turn,
} from "./workshop";

const axleHeight = 3.62;

function plinth(stage: T.Group, p: Palette) {
  panel(stage, p.shade, 0, 0.015, 0, 9.824, 9.824).rotation.x = -Math.PI / 2;
  panel(stage, p.shade, 0, 0.017, 0, 7.654, 7.654).rotation.x = -Math.PI / 2;
  cylinder(stage, p.brass, 0, 0.09, 0, 2.904, 3.012, 0.153, 80);
  cylinder(stage, p.midnight, 0, 0.35, 0, 2.452, 2.716, 0.432, 80);
  cylinder(stage, p.gold, 0, 0.587, 0, 2.559, 2.525, 0.087, 80);
  cylinder(stage, p.midnight, 0, 0.64, 0, 2.456, 2.458, 0.045, 80);
  for (const [y, r, d] of [
    [0.065, 3.026, 0.054],
    [0.156, 2.773, 0.047],
    [0.192, 2.687, 0.022],
    [0.541, 2.531, 0.029],
    [0.667, 2.332, 0.016],
    [0.672, 1.851, 0.018],
    [0.672, 1.311, 0.028],
    [0.466, 3.102, 0.054],
    [0.536, 3.103, 0.019],
  ]) {
    ring(stage, p.gold, 0, y, 0, r, d, true, 88);
  }
  for (let i = 0; i < 32; i++) {
    const bracing = group(stage);
    bracing.rotation.y = (turn * i) / 32;
    const emblem = star(
      bracing,
      p.gold,
      0,
      0.365,
      2.609,
      i % 2 === 0 ? 0.178 : 0.107,
      i % 2 === 0 ? 8 : 4,
    );
    emblem.rotation.x = -0.542;
    if (i % 4 === 0) {
      cylinder(bracing, p.brass, 0, 0.24, 3.103, 0.046, 0.069, 0.47, 12);
      cylinder(bracing, p.gold, 0, 0.079, 3.103, 0.089, 0.138, 0.156, 12);
      ball(bracing, p.gold, 0, 0.529, 3.103, 0.111, 0.145, 0.111);
    }
    panel(bracing, p.shade, 0, 0.018, 3.074, 1.521, 0.726).rotation.x =
      -Math.PI / 2;
    block(
      bracing,
      p.brass,
      0,
      0.667,
      2.087,
      0.022,
      0.013,
      i % 4 === 0 ? 0.401 : 0.218,
    );
  }
  const stand = [
    [0.924, 0.646],
    [0.921, 0.78],
    [0.704, 0.846],
    [0.664, 0.929],
    [0.619, 0.95],
    [0.5, 1.309],
    [0.452, 1.389],
    [0.319, 1.416],
    [0.21, 1.755],
    [0.194, 2.695],
    [0.355, 2.794],
    [0.376, 2.901],
    [0.173, 2.946],
    [0.153, 4.459],
    [0.261, 4.562],
    [0.247, 4.731],
    [0.079, 4.84],
  ];
  lathe(stage, p.brass, stand, 56);
  cylinder(stage, p.midnight, 0, 2.167, 0, 0.218, 0.218, 0.848, 36);
  for (const [y, r, d] of [
    [0.758, 0.914, 0.048],
    [0.858, 0.694, 0.046],
    [1.317, 0.532, 0.039],
    [1.418, 0.438, 0.046],
    [1.796, 0.293, 0.047],
    [2.603, 0.294, 0.046],
    [2.85, 0.371, 0.042],
    [4.62, 0.273, 0.038],
  ]) {
    ring(stage, p.gold, 0, y, 0, r, d, true);
  }
  for (let i = 0; i < 8; i++) {
    const rail = group(stage);
    rail.rotation.y = (turn * i) / 8;
    bar(rail, p.gold, [0, 1.823, 0.284], [0, 2.601, 0.284], 0.017);
    bar(rail, p.gold, [0, 0.938, 0.592], [0, 1.387, 0.472], 0.034);
  }
  ball(stage, p.gold, 0, 4.867, 0, 0.144);
}

function cog(
  parent: T.Group,
  p: Palette,
  x: number,
  y: number,
  z: number,
  r: number,
  n: number,
) {
  const wheel = group(parent, x, y, z);
  ring(wheel, p.brass, 0, 0, 0, r, r * 0.117, false, 36);
  ring(wheel, p.gold, 0, 0, r * 0.094, r * 0.974, r * 0.024, false, 36);
  cylinder(wheel, p.gold, 0, 0, 0, r * 0.286, r * 0.286, 0.256).rotation.x =
    Math.PI / 2;
  ball(wheel, p.brass, 0, 0, 0.131, r * 0.161);
  for (let i = 0; i < n; i++) {
    const tooth = group(wheel);
    tooth.rotation.z = (turn * i) / n;
    block(
      tooth,
      p.brass,
      0,
      r * 1.126,
      0,
      (r * 2.83) / n,
      r * 0.199,
      r * 0.194,
    );
    if (i % 4 === 0) {
      block(tooth, p.gold, 0, r * 0.517, 0, 0.087, r * 0.84, 0.093);
    }
  }
  bake(wheel);
  return wheel;
}

function solarDisc(scene: T.Group, p: Palette) {
  const sun = group(scene, 0, axleHeight, 0);
  const goldFire = surface(0xffaf39, 0.36, 0.37);
  goldFire.emissive.set(0xff7c0e).multiplyScalar(0.74);
  const rays = group(sun);
  for (let i = 0; i < 16; i++) {
    const root = group(rays);
    root.rotation.z = (turn * i) / 16;
    const flame = new T.Shape();
    flame.moveTo(-0.109, 0.502);
    flame.quadraticCurveTo(-0.14, 0.687, 0.013, 0.815);
    flame.quadraticCurveTo(0.119, 0.921, 0.052, 1.064);
    flame.bezierCurveTo(0.244, 0.837, 0.034, 0.749, 0.092, 0.505);
    flame.closePath();
    const ray = mesh(
      root,
      new T.ExtrudeGeometry(flame, {
        depth: 0.065,
        bevelThickness: 0.035,
        bevelSize: 0.013,
        bevelSegments: 2,
        curveSegments: 5,
      }),
      i % 2 === 0 ? goldFire : p.gold,
      0,
      0,
      -0.032,
    );
    ray.scale.y = i % 2 === 0 ? 0.996 : 0.774;
  }
  ring(rays, p.gold, 0, 0, 0, 0.537, 0.072, false, 64);
  ring(rays, p.light, 0, 0, 0.183, 0.482, 0.026, false, 64);
  const radiant = surface(0xffcb53, 0.4, 0.32);
  radiant.emissive.set(0xff881a).multiplyScalar(0.69);
  mesh(rays, new T.IcosahedronGeometry(0.525, 4), radiant, 0, 0, 0);
  bake(rays);
  const flare = radial(0xff9621, 0.58);
  panel(sun, flare, 0, 0, 0.563, 3.08, 3.08);
  panel(sun, flare, 0, 0, -0.563, 3.08, 3.08);
  star(sun, p.bulb, 0, 0, 0.563, 0.148, 4);
  return (time: number) => {
    rays.rotation.z = 0.075 * time;
    flare.opacity = 0.263 + Math.cos(1.57 * time) * 0.09;
  };
}

function stripedPlanet(parent: T.Group, p: Palette) {
  const map = painting(1024, 512, (ctx) => {
    ctx.fillStyle = "#1285aa";
    ctx.fillRect(0, 0, 1024, 512);
    const rand = rng(245);
    for (let i = 0; i < 185; i++) {
      const row = rand() * 542 - 15;
      ctx.strokeStyle = ["#1359a4", "#53ffe2", "#0ecacf", "#073674", "#49d8fa"][
        i % 5
      ];
      ctx.globalAlpha = 0.34 + 0.29 * rand();
      ctx.beginPath();
      for (let x = 0; x <= 1024; x += 8) {
        const a = (x * turn) / 1024;
        ctx.lineTo(
          x,
          row +
            17 * Math.sin(a * 4 + row / 70) +
            4 * Math.cos(a * 11 + row / 20),
        );
      }
      ctx.lineWidth = 3 + rand() * 12;
      ctx.stroke();
    }
  });
  const enamel = new T.MeshStandardMaterial({
    map,
    emissiveMap: map,
    emissive: 0x50c0d0,
    emissiveIntensity: 0.42,
    roughness: 0.24,
    metalness: 0.25,
  });
  mesh(parent, new T.SphereGeometry(0.465, 40, 28), enamel, 0, 0, 0);
  for (const h of [-0.179, -0.148, 0.241]) {
    ring(
      parent,
      p.gold,
      0,
      h,
      0,
      Math.sqrt(0.465 ** 2 - h ** 2),
      0.012,
      true,
      42,
    );
  }
}

function crystal(parent: T.Group, p: Palette) {
  const gem = surface(0xff2870, 0.313, 0.217);
  gem.flatShading = true;
  gem.emissive.setHex(0x9a0631);
  mesh(parent, new T.IcosahedronGeometry(0.478, 1), gem, 0, 0, 0);
  for (let i = 0; i < 3; i++) {
    const rim = ring(parent, p.gold, 0, 0, 0, 0.492, 0.011);
    rim.rotation.y = (i * turn) / 6;
  }
}

function emerald(parent: T.Group, p: Palette) {
  const jade = surface(0x30db95, 0.2, 0.19);
  jade.flatShading = true;
  jade.emissive.set(0x0b482e);
  mesh(parent, new T.IcosahedronGeometry(0.487, 1), jade, 0, 0, 0);
  const orbit = group(parent);
  orbit.rotation.z = -0.32;
  ring(orbit, p.gold, 0, 0, 0, 0.679, 0.034, true);
  ring(orbit, p.gold, 0, 0, 0, 0.747, 0.012, true);
}

const colors = [0x35edff, 0xff427f, 0x24ee91];
const planets = [stripedPlanet, crystal, emerald];

function planet(scene: T.Group, stage: T.Group, p: Palette, index: number) {
  const radius = [2.215, 2.687, 3.175][index];
  const track = group(stage, 0, axleHeight, 0);
  track.rotation.order = "ZXY";
  track.rotation.x = Math.PI / 2 - [0.7, 0.643, 0.566][index];
  track.rotation.z = [-0.18, 0.098, 0.213][index];
  ring(track, p.gold, 0, 0, 0, radius, 0.029, false, 112);
  ring(track, p.brass, 0, 0, 0, radius + 0.044, 0.009, false, 112);
  for (let i = 0; i < 12; i++) {
    const part = group(track);
    part.rotation.z = (i * turn) / 12;
    cylinder(part, p.brass, radius, 0, 0, 0.064, 0.064, 0.132, 12);
    ball(part, p.gold, radius, 0, 0, 0.078);
  }
  const orbit = group(scene, 0, axleHeight, 0);
  orbit.quaternion.copy(track.quaternion);
  const target = group(orbit);
  const body = group(target);
  planets[index](body, p);
  bake(body);
  const halo = radial(colors[index], 0.38);
  const shine = panel(target, halo, 0, 0, 0, 2.48, 2.48);
  const echo = lit(colors[index], 3.24);
  echo.transparent = true;
  echo.depthWrite = false;
  echo.blending = T.AdditiveBlending;
  const pulse = ring(target, echo, 0, 0, 0, 0.651, 0.017, false, 56);
  let impactTime = -10;
  let previous = 0;
  return {
    target,
    update(time: number, activity: number) {
      if (activity > previous + 0.08) {
        impactTime = time;
      }
      previous = activity;
      const elapsed = Math.max(0, time - impactTime);
      const angle = 2.96 + (turn * index) / 3 + time * 0.212;
      const impact = Math.max(activity, Math.exp(-elapsed * 2.8));
      target.position.set(
        radius * Math.cos(angle),
        radius * Math.sin(angle),
        0,
      );
      target.quaternion.copy(orbit.quaternion).invert();
      body.rotation.y = 0.325 * time + 2.78 * index;
      body.rotation.z = 0.171 + 0.131 * Math.sin(time * 0.77 + index);
      body.scale.setScalar(1 + 0.165 * impact);
      halo.opacity = 0.33 + 0.635 * impact;
      shine.rotation.z = angle;
      pulse.visible = elapsed < 0.7;
      pulse.scale.setScalar(0.79 + elapsed * 1.88);
      echo.opacity = Math.max(0, 0.821 - elapsed * 1.21);
    },
  };
}

export function orrery(scene: T.Group, stage: T.Group, p: Palette) {
  plinth(stage, p);
  const lightSun = solarDisc(scene, p);
  const gears = [
    cog(scene, p, -0.465, 1.018, 0.586, 0.316, 20),
    cog(scene, p, 0.081, 0.901, 0.582, 0.191, 12),
    cog(scene, p, 0.645, 1.097, 0.579, 0.347, 20),
  ];
  const bodies = planets.map((_, idx) => planet(scene, stage, p, idx));
  return {
    targets: bodies.map((orb) => orb.target),
    update(time: number, activity: number[]) {
      lightSun(time);
      gears.forEach(
        (g, i) => (g.rotation.z = (i === 1 ? -0.621 : 0.373) * time),
      );
      bodies.forEach((b, i) => b.update(time, activity[i] ?? 0));
    },
  };
}
