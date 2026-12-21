import * as T from "three";
import { lightSprite, starMap } from "../art";
import type { House } from "../houses";
import {
  addHearth,
  armchair,
  fabrics,
  stairs,
  wayfinding,
} from "../commonRoom";
import { lantern } from "../rooms/decor";
import {
  bake,
  ball,
  bar,
  block,
  curve,
  cylinder,
  group,
  lathe,
  lit,
  mesh,
  painting,
  panel,
  ring,
  rng,
  star,
  surface,
  turn,
  type Point,
} from "../rooms/workshop";

type Decor = ReturnType<typeof fabrics>;
const disc = new T.CircleGeometry(1, 64);
const moonlight = lit(0xa6c8ff, 2.1);
const amethyst = surface(0x282044, 0.2, 0.48);
const enamel = surface(0x172346, 0.32, 0.34);

function heavens() {
  const map = painting(1536, 512, (ctx) => {
    const random = rng(3057);
    const night = ctx.createLinearGradient(0, 0, 0, 512);
    night.addColorStop(0, "#171045");
    night.addColorStop(0.56, "#253580");
    night.addColorStop(1, "#a459bc");
    ctx.fillStyle = night;
    ctx.fillRect(0, 0, 1536, 512);
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 320; i++) {
      const x = random() * 1536;
      const y =
        212 + 124 * Math.cos((x * turn) / 1536) + (random() - 0.5) * 118;
      const radius = random() * 77 + 23;
      const mist = ctx.createRadialGradient(x, y, 0, x, y, radius);
      mist.addColorStop(0, i % 3 ? "#8433a916" : "#397af722");
      mist.addColorStop(1, "#38238e00");
      ctx.fillStyle = mist;
      ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
    for (let i = 0; i < 1430; i++) {
      const x = random() * 1536;
      const y = random() * 512;
      const size = 0.36 + random() ** 3 * 1.6;
      ctx.fillStyle = i % 4 ? "#baf4ff" : "#ffba4c";
      ctx.beginPath();
      ctx.arc(x, y, size, 0, turn);
      ctx.fill();
      if (i % 34 === 0) {
        ctx.fillRect(x - 6, y - 0.7, 12, 1.4);
        ctx.fillRect(x - 0.7, y - 5, 1.4, 10);
      }
    }
  });
  return new T.MeshBasicMaterial({ map, side: T.DoubleSide });
}

// The sky moves behind the stationary brass ribs. The round opening in
// the ceiling leaves a closed surface between the dome and the corners.
function observatory(room: T.Group, root: T.Group, p: Decor) {
  const vault = group(room, 0, 8.2, -5.5);
  const ceiling = new T.Shape();
  ceiling.moveTo(-4.8, -5.5);
  ceiling.lineTo(-4.8, 5.5);
  ceiling.lineTo(4.8, 5.5);
  ceiling.lineTo(4.8, -5.5);
  ceiling.closePath();
  const aperture = new T.Path();
  aperture.absarc(0, 0, 4.52, 0, turn, false);
  ceiling.holes.push(aperture);
  mesh(vault, new T.ShapeGeometry(ceiling, 48), amethyst, 0, 0, 0).rotation.x =
    Math.PI / 2;
  const sky = heavens();
  const dome = mesh(
    root,
    new T.SphereGeometry(4.58, 72, 24, 0, turn, 0, Math.PI / 2),
    sky,
    0,
    8.199,
    -5.5,
  );
  dome.scale.y = 0.58;
  for (let i = 0; i < 12; i++) {
    const a = (turn * i) / 12;
    const rib = group(vault);
    rib.rotation.y = a;
    const profile: Point[] = [];
    for (let j = 0; j <= 8; j++) {
      const t = (j * turn) / 32;
      profile.push([4.498 * Math.cos(t), 2.581 * Math.sin(t), 0]);
    }
    curve(rib, p.brass, profile, 0.049, 18);
    star(rib, p.light, 0, -0.237, -4.45, 0.158);
    bar(rib, p.gold, [0, 0, -4.45], [0, -0.19, -4.45], 0.014);
  }
  for (const angle of [0, 0.29, 0.68, 1.11, 1.42]) {
    ring(
      vault,
      p.gold,
      0,
      2.58 * Math.sin(angle),
      0,
      4.5 * Math.cos(angle),
      angle ? 0.035 : 0.105,
      true,
      80,
    );
  }
  ball(vault, p.light, 0, 2.44, 0, 0.239);

  for (const side of [-1, 1]) {
    block(room, amethyst, side * 4.93, 4.1, -5.5, 0.26, 8.2, 11);
    block(room, p.stone, side * 3, 1.6, 0.13, 3.6, 3.2, 0.26);
    block(room, p.wood, side * 1.31, 1.6, -0.048, 0.22, 3.2, 0.138);
    for (const z of [-0.217, -3.775, -7.226, -10.761]) {
      const x = side * 4.679;
      cylinder(room, enamel, x, 4.09, z, 0.138, 0.165, 8.18);
      for (const y of [0.193, 1.06, 5.51, 7.88]) {
        cylinder(room, p.brass, x, y, z, 0.208, 0.207, 0.114);
      }
      curve(
        room,
        p.brass,
        [
          [x, 5.54, z],
          [x * 0.94, 6.76, z],
          [x * 0.77, 7.66, z],
          [x * 0.53, 8.028, z],
        ],
        0.065,
      );
    }
    for (const [index, z] of [-1.97, -5.5, -8.963].entries()) {
      const bay = group(room, side * 4.755, 5.133, z);
      bay.rotation.y = (-side * Math.PI) / 2;
      if (index === 1) {
        mesh(bay, disc, sky, 0, 0.04, 0).scale.setScalar(1.615);
        for (const r of [0.936, 1.478, 1.605]) {
          ring(bay, p.gold, 0, 0.04, 0.047, r, 0.039);
        }
        for (let i = 0; i < 16; i++) {
          const ray = group(bay, 0, 0.04, 0.059);
          ray.rotation.z = (i * turn) / 16;
          bar(ray, p.brass, [0, 0.936, 0], [0, 1.597, 0], 0.023);
          star(ray, moonlight, 0, 1.228, 0, 0.091, 4);
        }
      } else {
        panel(bay, p.window, 0, 0.296, 0, 2.51, 3.497);
        block(bay, p.brass, 0, -1.458, 0, 2.711, 0.104, 0.16);
      }
      const low = side < 0 && index < 2;
      if (low) {
        const dial = group(room, -4.739, 1.88, z);
        dial.rotation.y = Math.PI / 2;
        mesh(dial, disc, p.carpet, 0, 0, 0).scale.setScalar(1.202);
        ring(dial, p.brass, 0, 0, 0.052, 1.22, 0.062);
        ring(dial, p.gold, 0, 0, 0.071, 1.109, 0.017);
      }
    }
    for (const z of [-3.775, -7.226]) {
      const x = side * 4.425;
      const y = side > 0 ? 6.24 : 3.37;
      lantern(room, p, x, y, z, 0.616);
      bar(room, p.iron, [x, y + 0.98, z], [4.71 * side, y + 0.98, z], 0.041);
    }
  }
  block(room, amethyst, 0, 5.7, 0.13, 9.6, 5, 0.26);
  block(room, p.brass, 0, 3.293, -0.045, 2.941, 0.186, 0.137);
  const moon = group(room, 0, 5.51, -0.07);
  moon.rotation.y = Math.PI;
  mesh(moon, disc, sky, 0, 0, 0).scale.setScalar(1.82);
  ring(moon, p.gold, 0, 0, 0.021, 1.83, 0.081);
  ball(moon, p.light, 0, 0, 0.108, 0.719, 0.719, 0.153);
  ball(moon, enamel, 0.269, 0.149, 0.144, 0.6, 0.61, 0.15);
  for (let i = 0; i < 12; i++) {
    const a = (turn * i) / 12;
    star(
      moon,
      p.light,
      1.381 * Math.sin(a),
      1.381 * Math.cos(a),
      0.073,
      i % 3 ? 0.071 : 0.158,
    );
  }
  return dome;
}

function astrolabeFloor(room: T.Group, p: Decor) {
  block(room, enamel, 0, -0.106, -5.5, 9.6, 0.207, 11);
  const chart = group(room, -2.04, 0, -3.75);
  for (const r of [1.32, 1.57, 2.118, 2.197, 2.245]) {
    ring(chart, p.brass, 0, -0.004, 0, r, 0.015, true, 80);
  }
  for (let i = 0; i < 48; i++) {
    const tick = group(chart);
    tick.rotation.y = (i * turn) / 48;
    block(tick, p.gold, 0, 0.003, 2.057, 0.022, 0.011, i % 4 ? 0.054 : 0.166);
    if (i % 4 === 0) {
      star(tick, p.gold, 0, 0.012, 1.812, 0.134, 4).rotation.x = -Math.PI / 2;
    }
  }
  for (const offset of [0, 0.058]) {
    block(room, p.brass, 0, 0.003, -0.484 - offset, 9.6, 0.009, 0.026);
    block(room, p.brass, 1.604 + offset, 0.003, -5.5, 0.026, 0.009, 11);
  }
  const rug = mesh(room, disc, p.carpet, -2.52, 0.013, -8.439);
  rug.rotation.x = -Math.PI / 2;
  rug.scale.setScalar(2.236);
  armchair(room, p, -9.56, -1.122, -2.2);
  armchair(room, p, -6.54, -2.694, -3.15);
}

function telescope(stand: T.Group, p: Decor) {
  const mount = group(stand, -1.066, 0.835, 0);
  cylinder(mount, p.gold, 0, 0.064, 0, 0.097, 0.175, 0.128);
  cylinder(mount, p.brass, 0, 0.44, 0, 0.061, 0.061, 0.798);
  for (const side of [-1, 1]) {
    bar(mount, p.gold, [0, 0.668, 0], [side * 0.153, 0.937, 0], 0.032);
    ball(mount, p.brass, side * 0.153, 0.937, 0, 0.057);
  }
  const scope = group(mount, 0, 0.94, 0);
  scope.rotation.x = 2.13;
  cylinder(scope, enamel, 0, 0, 0, 0.101, 0.176, 1.043, 26);
  cylinder(scope, p.gold, 0, 0.614, 0, 0.061, 0.061, 0.215);
  for (const [y, r] of [
    [-0.503, 0.209],
    [-0.371, 0.182],
    [0.064, 0.148],
    [0.498, 0.121],
    [0.739, 0.091],
  ]) {
    cylinder(scope, p.gold, 0, y, 0, r, r, 0.057, 24);
  }
  cylinder(scope, moonlight, 0, -0.535, 0, 0.17, 0.171, 0.008, 24);
  cylinder(scope, p.iron, 0, 0.775, 0, 0.068, 0.068, 0.038, 20);
  cylinder(scope, moonlight, 0, 0.795, 0, 0.037, 0.037, 0.004, 20);
}

function planet(colour: string, cloud: string) {
  const map = painting(256, 128, (ctx) => {
    ctx.fillStyle = colour;
    ctx.fillRect(0, 0, 256, 128);
    const random = rng(182);
    for (let i = 0; i < 32; i++) {
      const y = random() * 128;
      ctx.globalAlpha = 0.15 + random() * 0.58;
      ctx.strokeStyle = cloud;
      ctx.lineWidth = 0.8 + random() * 5;
      ctx.beginPath();
      for (let x = 0; x <= 256; x += 2) {
        ctx.lineTo(
          x,
          y +
            5 * Math.sin((x * turn) / 128 + i * 0.23) +
            2 * Math.cos((x * turn) / 64),
        );
      }
      ctx.stroke();
    }
  });
  return new T.MeshStandardMaterial({
    map,
    emissiveMap: map,
    emissive: 0xd6bdd9,
    roughness: 0.36,
  });
}

function orrery(room: T.Group, root: T.Group, p: Decor) {
  const stand = group(room, -2.04, 0, -3.75);
  lathe(stand, enamel, [
    [0, 0.01],
    [1.268, 0.01],
    [1.284, 0.104],
    [1.133, 0.18],
    [1.105, 0.66],
    [1.336, 0.748],
    [1.336, 0.824],
    [0, 0.824],
  ]);
  for (const [y, r] of [
    [0.106, 1.266],
    [0.191, 1.127],
    [0.615, 1.123],
    [0.759, 1.32],
    [0.812, 1.346],
  ]) {
    ring(stand, p.gold, 0, y, 0, r, 0.027, true);
  }
  for (let i = 0; i < 24; i++) {
    const radial = group(stand);
    radial.rotation.y = (i * turn) / 24;
    star(
      radial,
      i % 3 ? p.gold : p.light,
      0,
      0.397,
      1.146,
      i % 3 ? 0.065 : 0.132,
    );
    block(radial, p.gold, 0, 0.831, 1.239, 0.023, 0.029, 0.1);
  }
  const table = mesh(stand, disc, p.carpet, 0, 0.829, 0);
  table.scale.setScalar(1.122);
  table.rotation.x = -Math.PI / 2;
  telescope(stand, p);
  // Offset the post so the outer planet clears the telescope mount.
  const post = group(stand, 0.145);
  lathe(post, p.gold, [
    [0.32, 0.832],
    [0.29, 0.924],
    [0.12, 0.973],
    [0.076, 1.077],
    [0.033, 1.31],
  ]);
  mesh(post, new T.SphereGeometry(0.236, 28, 16), p.light, 0, 1.556, 0);
  const corona = lightSprite(0xffac43, 1.67, 0.74);
  corona.position.set(
    stand.position.x + post.position.x,
    1.556,
    stand.position.z,
  );
  root.add(corona);
  const system = group(root);
  system.position.copy(corona.position);
  const orbiters = [
    ["#852c47", "#ffc24a", 0.093],
    ["#1836ad", "#7de7ff", 0.132],
    ["#531874", "#ebb3ff", 0.116],
  ] as const;
  const rails = group(post, 0, 1.556, 0);
  const planets = orbiters.map(([colour, cloud, r], i) => {
    const radius = 0.404 + i * 0.239;
    const orbit = group(system);
    orbit.rotation.z = i === 1 ? 0.23 : -0.31;
    orbit.rotation.x = i === 1 ? -0.26 : 0.086;
    const track = group(rails);
    track.quaternion.copy(orbit.quaternion);
    ring(track, p.gold, 0, 0, 0, radius, 0.011, true);
    const arm = group(orbit);
    const globe = mesh(
      arm,
      new T.SphereGeometry(r, 24, 16),
      planet(colour, cloud),
      radius,
      0,
      0,
    );
    if (i === 2) {
      ring(arm, p.gold, radius, 0, 0, r * 1.48, 0.017, true).rotation.z = 0.47;
    }
    return { arm, globe };
  });
  return (time: number) => {
    corona.material.opacity = 0.68 + 0.078 * Math.sin(time * 1.72);
    planets.forEach(({ arm, globe }, i) => {
      arm.rotation.y = (i * turn) / 3 + time * (0.232 + 0.45 / (i + 1));
      globe.rotation.y = 0.32 * time + i;
    });
  };
}

function starFigures(root: T.Group, p: Decor) {
  const orbit = group(root, 0, 3.814, -5.5);
  const runes = [
    [
      [-0.92, 0.22],
      [-0.58, 0.52],
      [-0.14, 0.27],
      [0.12, 0.6],
      [0.13, 0.19],
      [0.592, 0.37],
      [0.89, 0.13],
      [0.17, -0.28],
      [-0.614, -0.268],
      [-0.748, 0.01],
    ],
    [
      [-0.94, 0.45],
      [-0.54, 0.08],
      [-0.14, 0.31],
      [0.187, -0.19],
      [0.53, 0.016],
      [0.91, 0.54],
    ],
    [
      [-0.85, -0.447],
      [-0.51, 0.45],
      [-0.36, 0.05],
      [0, 0.52],
      [0.21, 0.03],
      [0.57, 0.28],
      [0.82, -0.447],
    ],
  ];
  for (const [i, points] of runes.entries()) {
    const pivot = group(orbit);
    pivot.rotation.y = (i * turn) / 3;
    let last: Point | undefined;
    for (const [x, y] of points) {
      const z = 1.81 - 0.211 * x * x;
      const at: Point = [x, y, z];
      if (last) {
        bar(pivot, moonlight, last, at, 0.009);
      }
      star(pivot, p.bulb, x, y, z, Math.abs(y) > 0.32 ? 0.092 : 0.051, 4);
      last = at;
    }
  }
  bake(orbit);
  return orbit;
}

function comet(root: T.Group) {
  const meteor = group(root);
  const core = group(meteor);
  ball(core, moonlight, 0, 0, 0, 0.186);
  const halo = lightSprite(0x887aff, 2.27, 0.94);
  core.add(halo, lightSprite(0xfffed8, 0.962, 1, starMap));
  const path = new T.CatmullRomCurve3(
    [
      new T.Vector3(-1.895, 1.556, -3.75),
      new T.Vector3(-2.39, 2.97, -6.78),
      new T.Vector3(0.11, 3.31, -8.51),
      new T.Vector3(1.364, 2.58, -6.74),
      new T.Vector3(-0.31, 1.825, -4.59),
    ],
    true,
  );
  const streak = new T.BufferGeometry();
  const dust = new T.Float32BufferAttribute(new Float32Array(408 * 3), 3);
  const tint = new T.Float32BufferAttribute(
    new Float32Array(dust.count * 3),
    3,
  );
  for (let i = 0; i < dust.count; i++) {
    const distance = i / dust.count;
    tint.setXYZ(i, 1 - distance * 0.62, 1 - distance, 1.48 - distance);
  }
  streak.setAttribute("position", dust);
  streak.setAttribute("color", tint);
  streak.boundingSphere = new T.Sphere(new T.Vector3(0, 3, -6), 5);
  const sparks = new T.Points(
    streak,
    new T.PointsMaterial({
      vertexColors: true,
      size: 0.093,
      map: starMap,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  meteor.add(sparks);
  const point = new T.Vector3();
  return (spell: number) => {
    meteor.visible = spell > 0;
    if (!meteor.visible) {
      return;
    }
    const walk = 2 * (1 - spell);
    const scale = Math.min(1, Math.sin(Math.PI * spell) * 4);
    core.scale.setScalar(scale);
    path.getPoint(walk % 1, core.position);
    sparks.material.opacity = scale;
    for (let i = 0; i < dust.count; i++) {
      const lag = i / dust.count;
      const spread = 0.03 + 0.36 * lag * lag;
      path.getPoint(Math.max(0, walk - 0.37 * lag) % 1, point);
      dust.setXYZ(
        i,
        point.x + Math.sin(17 * i) * spread,
        point.y + Math.cos(1.3 * i) * spread,
        point.z + Math.sin(8 * i) * spread,
      );
    }
    dust.needsUpdate = true;
  };
}

export function starLounge(house: House) {
  const root = new T.Group();
  root.name = "Гостиная · " + house.name;
  const room = group(root);
  const p = fabrics(house);
  const dome = observatory(room, root, p);
  astrolabeFloor(room, p);
  const revolve = orrery(room, root, p);
  stairs(room, p, 1);
  wayfinding(room, p, house, false, -1);
  wayfinding(room, p, house, true, 1);
  bake(room);
  const fire = addHearth(root, p, -1, -8.66);
  const figures = starFigures(root, p);
  const flare = comet(root);
  function update(time: number, spell = 0) {
    flare(spell);
    dome.rotation.y = time * 0.016;
    figures.rotation.y = time * 0.131;
    figures.position.y = 3.814 + Math.sin(time * 0.644) * 0.141;
    revolve(time);
    fire(time);
  }
  update(0);
  return { root, update };
}
