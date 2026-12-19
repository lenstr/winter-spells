import * as T from "three";
import { lightSprite, shadow, starMap, tau, vec } from "./art";
import type { createWorld } from "./world";
import type { Music } from "./music";

type World = Awaited<ReturnType<typeof createWorld>>;
const palette = [
  0xffcf56, 0x71edff, 0xfd96e3, 0xffdb77, 0x60ffe8, 0xbd9afe, 0xff9868,
];
const duration = 14.75;

function shootingStar(stage: T.Group, tint: number) {
  const spark = lightSprite(tint, 1.34, 1, starMap);
  const haze = lightSprite(tint, 2.1, 0.82);
  const trail = new T.BufferGeometry();
  const length = 69;
  const path = new T.Float32BufferAttribute(new Float32Array(length * 3), 3);
  const shade = new T.Float32BufferAttribute(new Float32Array(length * 3), 3);
  const colour = new T.Color(tint);
  for (let i = 0; i < length; i++) {
    const power = 3.82 * (1 - i / length) ** 2.4;
    shade.setXYZ(i, colour.r * power, colour.g * power, colour.b * power);
  }
  path.setUsage(T.DynamicDrawUsage);
  trail.setAttribute("position", path);
  trail.setAttribute("color", shade);
  const material = new T.PointsMaterial({
    vertexColors: true,
    transparent: true,
    map: starMap,
    size: 0.36,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
  const motes = new T.Points(trail, material);
  motes.frustumCulled = false;
  stage.add(motes, spark, haze);
  const at = vec();
  return (time: number, index: number, origin: T.Vector3) => {
    const start = 3.15 + index * 0.238;
    const age = time - start;
    const visible = age > 0 && time < 12.5;
    motes.visible = spark.visible = haze.visible = visible;
    if (!visible) {
      return;
    }
    const turn = tau * (index / 7 + 0.25);
    const destination = vec(
      Math.cos(turn) * 7.2,
      12.45 + 5.7 * Math.sin(turn),
      -12.31,
    );
    for (let i = 0; i < length; i++) {
      const delay = i / length;
      const t = Math.max(0, age - 0.542 * delay);
      const orbit = T.MathUtils.smootherstep(t, 0.01, 2.09);
      const release = T.MathUtils.smootherstep(t + start, 8.52, 12.41);
      const angle = turn + 0.48 * (t + start) - 0.936 * Math.sin(0.7 * t);
      const radius = 2.066 + 0.57 * Math.sin(t * 2.7) + release * 2.92;
      const rise = 4.36 + 1.12 * orbit + radius * Math.sin(angle);
      at.set(
        radius * Math.cos(angle),
        rise,
        5.38 + 1.21 * Math.sin(angle * 2.23),
      );
      at.lerp(origin, 1 - orbit);
      at.lerp(destination, release);
      if (i === 0) {
        spark.position.copy(at);
        haze.position.copy(at);
      }
      path.setXYZ(i, at.x, at.y, at.z);
    }
    const size =
      (0.684 +
        0.13 * Math.sin(time * 5.13 + turn) +
        1.4 * T.MathUtils.smoothstep(time, 8.2, 10.38)) *
      (1 - T.MathUtils.smoothstep(time, 11.76, 12.5));
    spark.scale.setScalar(size);
    haze.scale.setScalar(size * 1.72);
    material.size = 0.357 * size;
    path.needsUpdate = true;
  };
}

// The same models leave the travelling group for a short performance in
// the courtyard. All transform changes are undone even when the scene is skipped.
export function finale(world: World, music: Music) {
  const { traveler, view } = world;
  const { camera } = view;
  const { heroes } = traveler;
  const player = heroes[0].root.parent!;
  const stage = new T.Group();
  stage.name = "Семь огней";
  stage.visible = false;
  const sparks = palette.map((tint) => shootingStar(stage, tint));
  const glows = heroes.map(() => {
    const glow = lightSprite(0xffc653, 0.317, 1);
    const star = lightSprite(0xffecb2, 0.381, 1, starMap);
    stage.add(glow, star);
    return { glow, star };
  });
  const seats = [
    { x: -1.84, z: 10.7, yaw: -0.338 },
    { x: 1.75, z: 10.98, yaw: 0.45 },
    { x: -0.138, z: 10.054, yaw: -0.059 },
  ];
  for (const seat of seats) {
    const patch = shadow(1.33, 0.852, 0.84);
    patch.position.set(seat.x, 0.024, seat.z);
    stage.add(patch);
  }
  view.scene.add(stage);
  const anchor = vec();
  const savedCamera = new T.PerspectiveCamera();
  let time = 0;
  let activeHero = 0;
  function start(hero: number) {
    activeHero = hero;
    savedCamera.copy(camera, false);
    traveler.stop();
    traveler.resetInputs();
    traveler.showParty(false);
    world.showWand(false);
    time = 0;
    for (const [index, actor] of heroes.entries()) {
      const { x, z, yaw } = seats[index];
      actor.root.position.set(x, 0, z);
      actor.root.rotation.y = yaw;
      actor.root.visible = true;
      stage.add(actor.root);
    }
    stage.visible = true;
    music.play("lift", 0.86);
  }

  function end() {
    if (!stage.visible) {
      return;
    }
    for (const actor of heroes) {
      actor.root.position.set(0, 0, 0);
      actor.root.rotation.set(0, 0, 0);
      actor.root.scale.setScalar(1);
      player.add(actor.root);
    }
    stage.visible = false;
    traveler.showParty(true);
    world.showWand(true);
    traveler.hero(activeHero);
    camera.position.copy(savedCamera.position);
    camera.quaternion.copy(savedCamera.quaternion);
    camera.zoom = savedCamera.zoom;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    view.focus(0);
    music.release();
  }

  function actors() {
    for (const [index, actor] of heroes.entries()) {
      const age = time - 0.236 * index;
      const rise = T.MathUtils.smootherstep(age, 2.086, 3.33);
      const cast = rise * (1 - T.MathUtils.smoothstep(age, 8.77, 10.3));
      const yaw = seats[index].yaw;
      const faceCamera = 1 - T.MathUtils.smootherstep(age, 1.31, 2.76);
      actor.root.rotation.y =
        yaw + faceCamera * (index === 0 ? -0.57 : index === 1 ? 0.68 : 0.281);
      actor.update(world.elapsed, 0, cast);
      const { glow, star } = glows[index];
      actor.tip.getWorldPosition(glow.position);
      star.position.copy(glow.position);
      glow.scale.setScalar(0.35 + cast * 0.32);
      star.scale.setScalar(0.29 + cast * (0.283 + 0.06 * Math.sin(13 * time)));
    }
    for (const [i, tick] of sparks.entries()) {
      tick(time, i, glows[i % 3].glow.position);
    }
  }

  function frame() {
    const portrait = camera.aspect < 0.92;
    if (time < 2.592) {
      const pan = T.MathUtils.smootherstep(time, 0, 2.6);
      camera.position.set(
        -1.85 + 1.67 * pan,
        1.337 + 0.15 * pan,
        6.37 + 1.18 * pan,
      );
      anchor.set(-0.141, 1.166 + 0.118 * pan, 10.054);
      camera.zoom = portrait ? 1.31 : 1.074;
      view.focus(camera.position.distanceTo(anchor), 0.9, false);
    } else {
      const reveal = T.MathUtils.smootherstep(time, 2.592, 7.51);
      const lift = T.MathUtils.smootherstep(time, 7.3, 14.73);
      const wide = portrait ? 0.31 : 1;
      camera.position.set(
        3.369 * (1 - reveal) * wide - 2.084 * lift * wide,
        0.857 + 2.123 * reveal + 7.82 * lift,
        15.178 + 1.473 * reveal - 2.74 * lift,
      );
      anchor.set(
        0,
        1.357 + 3.478 * reveal + 7.313 * lift,
        9.12 - 5.73 * reveal - 15.532 * lift,
      );
      camera.zoom = portrait ? 0.86 : 1 + lift * 0.17;
      view.focus(0);
    }
    camera.lookAt(anchor);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }
  function advance(dt: number) {
    const previous = time;
    time += dt;
    const cue = (at: number) => previous < at && time >= at;
    if (cue(2.634)) {
      music.play("wand", 0.92);
    }
    for (let i = 0; i < 7; i++) {
      if (cue(3.15 + i * 0.238)) {
        music.play("star", 0.94 + i * 0.088, -6.8, (i - 3) / 6);
      }
    }
    if (cue(8.63)) {
      music.play("lift", 0.968);
    }
    if (cue(11.62)) {
      music.play("seal");
      music.play("fireworks", 0.97);
    }
    actors();
    frame();
    return time >= duration;
  }
  return {
    start,
    end,
    advance,
    get active() {
      return stage.visible;
    },
    get age() {
      return time;
    },
  };
}
