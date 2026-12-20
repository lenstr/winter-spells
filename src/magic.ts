import * as T from "three";
import {
  candle,
  gold,
  lightSprite,
  lit,
  mist,
  paint,
  randomSequence,
  ring,
  star,
  starMap,
  tau,
  vec,
} from "./art";
import { ringHeights, stars } from "./rules";

export const spellColors = [0xffad39, 0x52eeff, 0xfb73c3];

export function starGarden() {
  const root = new T.Group();
  const targets = stars.map(([x, y, z]) => {
    const jewel = new T.Group();
    jewel.position.set(x, y, z);
    const gem = new T.Mesh(star, candle);
    gem.scale.set(0.215, 0.284, 0.157);
    const frame = new T.Mesh(ring, gold);
    frame.scale.setScalar(0.276);
    const aura = lightSprite(0xff9f28, 1.18, 0.78);
    const glint = lightSprite(0xfff3a5, 0.9, 0.95, starMap);
    glint.position.z = 0.09;
    jewel.add(frame, gem, aura, glint);
    root.add(jewel);
    return jewel;
  });

  const focus = new T.Group();
  const orbit = new T.Mesh(
    ring,
    new T.MeshBasicMaterial({
      color: 0x84f6ff,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
    }),
  );
  orbit.scale.setScalar(0.457);
  focus.add(orbit);
  const frost = lightSprite(0x20ddff, 1.3, 0.65);
  focus.add(frost);
  for (let i = 0; i < 4; i++) {
    const angle = Math.PI * i * 0.5;
    const glint = lightSprite(0xc0fcff, 0.263, 1, starMap);
    glint.position.set(Math.sin(angle) * 0.459, Math.cos(angle) * 0.459, 0);
    focus.add(glint);
  }
  root.add(focus);
  function update(
    time: number,
    camera: T.Camera,
    caught: number[],
    guided = -1,
  ) {
    focus.visible = false;
    targets.forEach((jewel, i) => {
      jewel.visible = !caught.includes(i);
      if (!jewel.visible) {
        return;
      }
      jewel.position.y = stars[i][1] + 0.134 * Math.sin(2.2 * time + i);
      // A collectable immediately behind the shoulder can otherwise fill the frame.
      const distance = jewel.position.distanceTo(camera.position);
      jewel.scale.setScalar(T.MathUtils.smoothstep(distance, 0.42, 3.54));
      jewel.quaternion.copy(camera.quaternion);
      if (guided === i) {
        focus.visible = true;
        focus.position.copy(jewel.position);
        focus.quaternion.copy(camera.quaternion);
        focus.rotateZ(time * 0.735);
        focus.scale.setScalar(
          jewel.scale.x * (1 + 0.096 * Math.sin(time * 4.74)),
        );
      }
      jewel.children[1].rotation.z = 0.15 * Math.sin(1.7 * time + i);
      jewel.children[0].rotation.y = time * 2.37;
      jewel.children[3].scale.setScalar(0.76 + 0.33 * Math.sin(time * 3 + i));
    });
  }
  return { root, targets, update };
}

export function moonPuzzle() {
  const rand = randomSequence(765);
  const surface = paint(512, (ctx) => {
    ctx.fillStyle = "#ffe39b";
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 136; i++) {
      ctx.fillStyle = i % 3 ? "#a3562972" : "#ffc363a8";
      ctx.beginPath();
      ctx.arc(rand() * 512, rand() * 512, rand() * 36, 0, tau);
      ctx.fill();
    }
  });
  const moon = new T.Mesh(
    new T.SphereGeometry(0.424, 40, 28),
    new T.MeshStandardMaterial({
      map: surface,
      emissiveMap: surface,
      emissive: 0xffbc74,
      emissiveIntensity: 1.36,
    }),
  );
  moon.add(lightSprite(0xffac33, 2.07, 0.59));
  const hoop = new T.Group();
  const band = new T.Mesh(ring, lit(0xffbc47, 3.8));
  band.scale.set(0.82, 0.69, 0.66);
  const edge = new T.Mesh(ring, gold);
  edge.scale.set(0.885, 0.759, 0.47);
  hoop.add(band, edge);
  for (let i = 0; i < 4; i++) {
    const spark = new T.Mesh(star, candle);
    spark.position.set(
      0.9 * Math.cos((i * Math.PI) / 2),
      0.765 * Math.sin((i * Math.PI) / 2),
      0,
    );
    spark.scale.set(0.142, 0.162, 0.13);
    hoop.add(spark);
  }
  function update(t: number, h: number, round: number) {
    const goal = ringHeights[Math.min(round, 2)];
    const aligned = Math.abs(h - goal) <= 0.096;
    moon.position.set(1.13, 1.21 + h * 3.84, 0.74);
    hoop.position.set(1.13, 1.21 + goal * 3.84, 0.73);
    hoop.rotation.z = 0.09 * Math.sin(t * 2.63);
    band.material.color
      .setHex(aligned ? 0x67ffce : 0xffab43)
      .multiplyScalar(3.84);
    moon.rotation.y = t * 0.27;
  }
  return { moon, hoop, update };
}

function sealTexture() {
  return paint(512, (ctx) => {
    ctx.translate(256, 256);
    ctx.strokeStyle = ctx.fillStyle = "#fff";
    ctx.lineWidth = 3;
    ctx.shadowColor = "#fff";
    ctx.shadowBlur = 6;
    for (const radius of [171, 207, 218]) {
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, tau);
      ctx.stroke();
    }
    for (let i = 0; i < 24; i++) {
      ctx.rotate(tau / 24);
      ctx.beginPath();
      ctx.moveTo(0, 203);
      ctx.lineTo(-7, 188);
      ctx.lineTo(0, 175);
      ctx.lineTo(7, 188);
      ctx.closePath();
      if (i % 3 === 0) {
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(0, 251);
        ctx.lineTo(-7, 222);
        ctx.lineTo(-66, 159);
        ctx.quadraticCurveTo(0, 84, 66, 159);
        ctx.lineTo(7, 222);
        ctx.closePath();
      }
      ctx.stroke();
    }
  });
}

function spellSeal(pattern: T.CanvasTexture) {
  const sprite = lightSprite(0xffdf8f, 0, 0, pattern);
  let progress = 1;
  function show(at: T.Vector3, color: number) {
    progress = 0;
    sprite.position.copy(at);
    sprite.material.color.setHex(color).multiplyScalar(2.1);
  }
  function tick(dt: number) {
    progress = Math.min(1, progress + dt * 1.52);
    sprite.visible = progress < 1;
    if (sprite.visible) {
      sprite.material.rotation = 0.56 * progress;
      sprite.material.opacity = Math.sin(Math.PI * Math.sqrt(progress)) * 0.81;
      sprite.scale.setScalar(0.44 + 1.86 * (1 - (1 - progress) ** 3));
    }
  }
  return { sprite, show, tick };
}

const curve = new T.LineCurve3(vec(), vec(0, 0, -1));
export function magic(scene: T.Scene) {
  const root = new T.Group();
  const core = new T.Mesh(
    new T.TubeGeometry(curve, 48, 0.017, 6, false),
    lit(0xffffeb, 3.36),
  );
  const glow = new T.Mesh(
    new T.TubeGeometry(curve, 48, 0.047, 6, false),
    lit(spellColors[0], 1.9),
  );
  glow.material.blending = T.AdditiveBlending;
  glow.material.transparent = true;
  glow.material.opacity = 0.44;
  glow.material.depthWrite = false;
  const strands = [-1, 1].map((side) => {
    const mesh = new T.Mesh(
      new T.TubeGeometry(curve, 48, 0.008, 6, false),
      lit(0xffec8d, 2.1),
    );
    mesh.material.transparent = true;
    mesh.material.depthWrite = false;
    mesh.material.blending = T.AdditiveBlending;
    mesh.userData.side = side;
    return mesh;
  });
  const rays = [core, glow, ...strands];
  for (const ray of rays) {
    ray.frustumCulled = false;
    const vertices = ray.geometry.attributes.position;
    if (vertices instanceof T.BufferAttribute) {
      vertices.setUsage(T.DynamicDrawUsage);
    }
  }
  root.add(...rays);
  let wandColour = 0xffb536;
  const tip = lightSprite(wandColour, 0.69, 0.95);
  const shine = lightSprite(0xffebad, 0.46, 1, starMap);
  const hit = lightSprite(0xffb534, 1.9, 0.95);
  const point = new T.PointLight(0xffac37, 0, 4);
  const glyph = sealTexture();
  const seal = spellSeal(glyph);
  const summon = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
      map: glyph,
      transparent: true,
      opacity: 0,
      color: new T.Color(0x71edff).multiplyScalar(3.21),
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  summon.rotation.x = -Math.PI / 2;
  scene.add(summon);
  function callSteed(pos: T.Vector3, height: number) {
    summon.visible = height < 10;
    if (summon.visible) {
      summon.position.set(pos.x, 0.072, pos.z);
      summon.rotation.z = height * 0.095;
      summon.scale.setScalar(4.6 + height * 0.48);
      summon.material.opacity = 1 - T.MathUtils.smoothstep(height, 1.5, 10);
    }
  }
  const spark = lightSprite(0xfff0a3, 0.95, 0.97, starMap);
  const radiance = lightSprite(0xffc356, 2.6, 0.73);
  root.add(hit, spark, radiance);
  scene.add(root, tip, shine, point, seal.sprite);

  const max = 1600;
  const geometry = new T.BufferGeometry();
  const positions = new T.BufferAttribute(new Float32Array(max * 3), 3);
  const colors = new T.BufferAttribute(new Float32Array(max * 3), 3);
  const particles = Array.from({ length: max }, () => ({
    p: vec(),
    v: vec(),
    color: new T.Color(),
    life: 0,
    maxLife: 0,
  }));
  geometry.setAttribute("position", positions);
  geometry.setAttribute("color", colors);
  const motes = new T.Points(
    geometry,
    new T.PointsMaterial({
      map: mist,
      size: 0.142,
      transparent: true,
      vertexColors: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  motes.material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      "#include <logdepthbuf_vertex>",
      `
      gl_PointSize=min(gl_PointSize,29.)*smoothstep(0.17,1.57,-mvPosition.z);
      #include <logdepthbuf_vertex>
    `,
    );
  };
  motes.frustumCulled = false;
  scene.add(motes);
  let last = 0;
  function burst(
    pos: T.Vector3,
    color: number,
    count = 44,
    strength = 1,
    lifetime = 0.8,
  ) {
    for (let i = 0; i < count; i++) {
      const p = particles[last++ % max];
      p.p.copy(pos);
      p.v
        .randomDirection()
        .multiplyScalar((0.28 + Math.random() * 1.94) * strength);
      p.v.y += 0.86 * strength;
      p.life = p.maxLife = lifetime * (0.44 + Math.random() * 0.56);
      p.color.setHex(color).multiplyScalar(1 + Math.random() * 3);
    }
  }
  const end = vec();
  const head = vec();
  const dir = vec();
  const right = vec();
  const axis = vec();
  const target = vec();
  const offset = vec();
  const basis = vec();
  const colour = new T.Color();
  let active = 0;
  let age = 0;
  let spell = 0;
  let arrived = false;
  let impactSize = 0;
  let impact: (() => void) | undefined;
  function fire(
    target: T.Vector3,
    index: number,
    duration = 0.51,
    count = 43,
    onImpact?: () => void,
  ) {
    // A rapid second cast may replace the beam before its first impact.
    impact?.();
    impact = onImpact;
    if (active <= 0 || spell !== index || duration >= 0.38) {
      age = 0;
      arrived = false;
      impactSize = count;
    }
    end.copy(target);
    active = duration;
    spell = index;
    colour.setHex(spellColors[index]);
    glow.material.color.copy(colour).multiplyScalar(2.35);
    hit.material.color.copy(colour);
    radiance.material.color.copy(colour);
    for (const strand of strands) {
      strand.material.color.copy(colour).multiplyScalar(2.06);
    }
    point.color.copy(colour);
  }

  function animateRay(source: T.Vector3, t: number, dt: number) {
    age += dt;
    dir.subVectors(end, source);
    const length = dir.length();
    dir.normalize();
    basis.set(0, 1, 0);
    if (Math.abs(dir.y) > 0.98) {
      basis.set(1, 0, 0);
    }
    right.crossVectors(dir, basis).normalize();
    axis.crossVectors(right, dir);
    const travel = T.MathUtils.clamp(length * 0.017, 0.076, 0.174);
    const release = Math.max(0, age - 0.053);
    const progress = 1 - Math.pow(1 - Math.min(1, release / travel), 1.33);
    const discharge = T.MathUtils.smoothstep(active, 0, 0.21);
    const start = (1 - discharge) * progress;
    const power = 0.91 + 0.12 * Math.sin(age * 39);
    if (progress >= 1 && !arrived) {
      impact?.();
      impact = undefined;
      seal.show(end, spellColors[spell]);
      burst(end, spellColors[spell], impactSize, 1.08, 1.016);
      arrived = true;
    }
    for (let i = 0; i <= 48; i++) {
      const u = T.MathUtils.lerp(start, progress, i / 48);
      const envelope = Math.sin(u * Math.PI);
      const arc = 0.212 + 0.13 * Math.sin(16 * u - t * 8.6);
      target.lerpVectors(source, end, u);
      target.addScaledVector(axis, envelope * arc);
      target.addScaledVector(
        right,
        envelope * 0.123 * Math.sin(19 * u + t * 11),
      );
      if (Math.random() < dt * 7.4 * discharge) {
        burst(target, spellColors[spell], 1, 0.37, 0.487);
      }
      const twist = 19 * u - t * 15.3;
      const radius = (0.061 + 0.061 * Math.cos(t * 7.1 + 9 * u)) * envelope;
      const across = radius * Math.cos(twist);
      const vertical = radius * Math.sin(twist);
      const thickness = (0.66 + 0.34 * Math.sin(12 * u - t * 29)) * power;
      for (let j = 0; j <= 6; j++) {
        const angle = (tau * j) / 6;
        offset
          .copy(right)
          .multiplyScalar(Math.cos(angle))
          .addScaledVector(axis, Math.sin(angle));
        const idx = i * 7 + j;
        for (const mesh of rays) {
          const side: number = mesh.userData.side ?? 0;
          const r = (side ? 0.0058 : mesh === core ? 0.017 : 0.048) * thickness;
          mesh.geometry.attributes.position.setXYZ(
            idx,
            target.x +
              r * offset.x +
              side * (right.x * across + axis.x * vertical),
            target.y +
              r * offset.y +
              side * (right.y * across + axis.y * vertical),
            target.z +
              r * offset.z +
              side * (right.z * across + axis.z * vertical),
          );
        }
      }
    }
    for (const mesh of rays) {
      mesh.geometry.attributes.position.needsUpdate = true;
    }
    head.copy(target);
    spark.position.copy(head);
    radiance.position.copy(head);
    hit.position.copy(head);
    point.position.copy(head);
    spark.material.rotation = t * 2.85;
    spark.scale.setScalar((arrived ? 1.18 : 0.637) * power);
    spark.material.opacity = discharge * 0.91;
    radiance.material.opacity = discharge * 0.52;
    hit.material.opacity = discharge * 0.6;
    for (const strand of strands) {
      strand.material.opacity = discharge * 0.89;
    }
  }
  function update(dt: number, t: number, source: T.Vector3) {
    tip.position.copy(source);
    shine.position.copy(source);
    shine.material.rotation = t * 1.35;
    tip.scale.setScalar(0.51 + 0.14 * Math.sin(t * 3.76));
    seal.tick(dt);
    active -= dt;
    point.intensity = Math.max(0, Math.min(1, active * 7)) * 4.3;
    root.visible = active > 0;
    if (root.visible) {
      animateRay(source, t, dt);
    } else if (tip.visible && Math.random() < dt * 14.5) {
      burst(source, wandColour, 1, 0.29, 0.69);
    }
    let used = 0;
    for (const p of particles) {
      if (p.life <= 0) {
        continue;
      }
      p.life -= dt;
      p.p.addScaledVector(p.v, dt);
      p.v.y -= dt * 2.68;
      const fade = Math.max(0, p.life / p.maxLife);
      positions.setXYZ(used, p.p.x, p.p.y, p.p.z);
      colors.setXYZ(used, p.color.r * fade, p.color.g * fade, p.color.b * fade);
      used++;
    }
    geometry.setDrawRange(0, used);
    positions.needsUpdate = colors.needsUpdate = true;
  }
  function clear() {
    impact = undefined;
    active = 0;
    seal.tick(1);
    for (const p of particles) {
      p.life = 0;
    }
  }
  return {
    fire,
    burst,
    callSteed,
    tintWand(colour = 0xffb536) {
      wandColour = colour;
      tip.material.color.setHex(colour);
      shine.material.color.setHex(colour).lerp(new T.Color(0xffffff), 0.58);
    },
    showWand(show: boolean) {
      tip.visible = shine.visible = show;
    },
    update,
    clear,
    follow: (point: T.Vector3) => end.copy(point),
  };
}
