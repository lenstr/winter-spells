import * as T from "three";
import { mist, paint, plane, starMap, tau, vec } from "../art";

const colours = ["#38c8ff", "#ffae25", "#ff548e"];
const lights = colours.map((css) => new T.Color(css));
const white = new T.Color(0xfffce4);
const gold = new T.Color(0xffce52);

function rune(symbol: number) {
  return paint(256, (ctx) => {
    ctx.translate(128, 128);
    const colour = colours[symbol];
    // Keep a dark centre even against sunlit snow. Only the rim and
    // sparks add light to the scene beneath the sign.
    const glass = ctx.createRadialGradient(0, 0, 0, 0, 0, 119);
    glass.addColorStop(0, "#10152c");
    glass.addColorStop(0.65, "#141834f2");
    glass.addColorStop(0.85, "#201539e6");
    glass.addColorStop(1, "#20153900");
    ctx.fillStyle = glass;
    ctx.fillRect(-128, -128, 256, 256);
    ctx.beginPath();
    ctx.arc(0, 0, 100, 0, tau);
    ctx.lineWidth = 4;
    ctx.strokeStyle = colour;
    ctx.stroke();

    ctx.lineCap = ctx.lineJoin = "round";
    ctx.beginPath();
    if (symbol === 0) {
      for (let i = 0; i < 6; i++) {
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -81);
        ctx.moveTo(-22, -62);
        ctx.lineTo(0, -40);
        ctx.lineTo(22, -62);
        ctx.rotate(tau / 6);
      }
    } else if (symbol === 1) {
      for (let i = 0; i < 16; i++) {
        const a = (tau * i) / 16;
        const r = i % 2 ? 31 : i % 4 ? 61 : 84;
        ctx.lineTo(r * Math.sin(a), -r * Math.cos(a));
      }
      ctx.closePath();
      const facets = ctx.createLinearGradient(-24, -62, 21, 71);
      facets.addColorStop(0, "#fff9b6");
      facets.addColorStop(0.46, "#ff9416");
      facets.addColorStop(0.55, "#ffd749");
      facets.addColorStop(1, "#fffadc");
      ctx.fillStyle = facets;
      ctx.fill();
    } else {
      ctx.moveTo(0, -38);
      ctx.bezierCurveTo(32, -87, 96, -59, 73, -7);
      ctx.bezierCurveTo(62, 21, 22, 53, 0, 77);
      ctx.bezierCurveTo(-22, 53, -62, 21, -73, -7);
      ctx.bezierCurveTo(-96, -59, -32, -87, 0, -38);
      ctx.closePath();
      ctx.fillStyle = "#da1b5744";
      ctx.fill();
    }
    ctx.lineWidth = symbol === 1 ? 15 : 23;
    ctx.shadowColor = ctx.strokeStyle = colour;
    ctx.shadowBlur = 22;
    ctx.stroke();
    ctx.lineWidth = symbol === 1 ? 6 : 10;
    ctx.strokeStyle = "#fffef0";
    ctx.shadowBlur = 9;
    ctx.stroke();
  });
}

function orbitPattern() {
  return paint(256, (ctx) => {
    ctx.translate(128, 128);
    ctx.strokeStyle = ctx.fillStyle = "#ffffff";
    ctx.shadowColor = "#ffffff";
    ctx.shadowBlur = 5;
    ctx.lineWidth = 2;
    const step = tau / 13;
    for (let i = 0; i < 13; i++) {
      ctx.beginPath();
      ctx.arc(0, 0, 99, 0.07, step - 0.07);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(91, 0);
      ctx.lineTo(99, 4);
      ctx.lineTo(i === 0 ? 122 : 108, 0);
      ctx.lineTo(99, -4);
      ctx.closePath();
      ctx.fill();
      ctx.rotate(step);
    }
  });
}

const transparent = {
  transparent: true,
  depthWrite: false,
  fog: false,
  toneMapped: false,
};

function streamers(parent: T.Group) {
  const steps = 40;
  const map = paint(64, (ctx) => {
    const band = ctx.createLinearGradient(0, 0, 0, 64);
    for (const offset of [0, 1]) {
      band.addColorStop(offset, "#ffffff00");
      band.addColorStop(0.18 + 0.64 * offset, "#ffffff1d");
      band.addColorStop(0.45 + 0.1 * offset, "#ffffff8d");
    }
    band.addColorStop(0.5, "#ffffff");
    ctx.fillStyle = band;
    ctx.fillRect(0, 0, 64, 64);
    ctx.globalCompositeOperation = "destination-in";
    const fade = ctx.createLinearGradient(0, 0, 64, 0);
    fade.addColorStop(0, "#fff");
    fade.addColorStop(1, "#ffffff00");
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, 64, 64);
  });
  const bands = [0, -1, 1].map((side) => {
    const material = new T.MeshBasicMaterial({
      ...transparent,
      map,
      side: T.DoubleSide,
      blending: side ? T.AdditiveBlending : T.NormalBlending,
    });
    material.forceSinglePass = true;
    const geometry = new T.PlaneGeometry(1, 1, steps, 1);
    const mesh = new T.Mesh(geometry, material);
    mesh.frustumCulled = false;
    parent.add(mesh);
    const positions = geometry.getAttribute("position") as T.BufferAttribute;
    positions.setUsage(T.DynamicDrawUsage);
    return { positions, material, side };
  });
  const tangent = vec();
  const eye = vec();
  const across = vec();
  const offset = vec();
  const centre = vec();
  const edge = vec();
  function draw(
    time: number,
    camera: T.PerspectiveCamera,
    origin: T.Vector3,
    target: T.Vector3,
    colour: T.Color,
    rise: number,
    trail: (point: T.Vector3, age: number) => number,
  ) {
    for (let i = 0; i <= steps; i++) {
      const age = i / steps;
      const t = trail(centre, age);
      tangent.subVectors(target, origin);
      tangent.y += rise * 4 * (1 - 2 * t);
      eye.subVectors(camera.position, centre);
      across.crossVectors(eye, tangent);
      if (across.lengthSq() < 1e-6) {
        across.set(1, 0, 0).applyQuaternion(camera.quaternion);
      }
      across.normalize();
      // Twin filaments wind around the bright core of the spell.
      const angle = age * 10 - time * 5.2;
      offset.copy(across).applyAxisAngle(tangent.normalize(), angle);
      offset.multiplyScalar(0.135 * Math.sin(Math.PI * age));
      for (let j = 0; j < bands.length; j++) {
        const { positions, side } = bands[j];
        const radius = (side ? 0.051 : 0.207) * (1 - age * 0.78);
        edge
          .copy(centre)
          .addScaledVector(offset, side)
          .addScaledVector(across, radius);
        positions.setXYZ(i, edge.x, edge.y, edge.z);
        edge.addScaledVector(across, -radius * 2);
        positions.setXYZ(i + steps + 1, edge.x, edge.y, edge.z);
      }
    }
    for (let i = 0; i < bands.length; i++) {
      const { positions, material, side } = bands[i];
      positions.needsUpdate = true;
      material.color.copy(colour).lerp(white, side < 0 ? 0.72 : 0);
    }
  }
  return draw;
}

export function createEcho() {
  const root = new T.Group();
  const signs = colours.map((_, i) => rune(i));
  const glow = new T.Sprite(
    new T.SpriteMaterial({
      ...transparent,
      map: mist,
      blending: T.AdditiveBlending,
    }),
  );
  const orbit = new T.Sprite(
    new T.SpriteMaterial({
      ...transparent,
      map: orbitPattern(),
      blending: T.AdditiveBlending,
    }),
  );
  const face = new T.Sprite(
    new T.SpriteMaterial({ ...transparent, map: signs[0] }),
  );
  face.renderOrder = 6;
  orbit.renderOrder = 7;
  const stream = streamers(root);
  const sparks = new T.InstancedMesh(
    plane,
    new T.MeshBasicMaterial({
      ...transparent,
      map: starMap,
      blending: T.AdditiveBlending,
    }),
    44,
  );
  sparks.renderOrder = 5;
  sparks.frustumCulled = false;
  sparks.instanceMatrix.setUsage(T.DynamicDrawUsage);
  sparks.instanceColor = new T.InstancedBufferAttribute(
    new Float32Array(sparks.count * 3),
    3,
  ).setUsage(T.DynamicDrawUsage);
  root.add(glow, face, orbit, sparks);

  const stamp = new T.Object3D();
  const start = vec();
  const end = vec();
  const point = vec();
  let rise = 0;
  let head = 0;
  let turnaround = 0;
  let extent = 0;

  // Mirror the previous samples about the point of deflection. The old
  // tail winds back on itself instead of jumping to the other side.
  function trail(position: T.Vector3, age: number) {
    const t = Math.max(
      0,
      turnaround - Math.abs(turnaround - head - age * extent),
    );
    position.lerpVectors(start, end, t);
    position.y += 4 * rise * t * (1 - t);
    return t;
  }

  function update(
    time: number,
    camera: T.PerspectiveCamera,
    origin: T.Vector3,
    target: T.Vector3,
    symbol: number,
    travel: number,
    returning: boolean,
  ) {
    start.copy(origin);
    end.copy(target);
    head = travel;
    turnaround = returning ? Math.max(turnaround, travel) : travel;
    const distance = origin.distanceTo(target);
    rise = Math.min(0.83, 0.146 * distance);
    extent = Math.min(0.58, 2.7 / Math.max(1, distance));
    trail(face.position, 0);
    const depth = face.position.distanceTo(camera.position);
    const height =
      (2 * depth * Math.tan((camera.fov * Math.PI) / 360)) / camera.zoom;
    const scale =
      T.MathUtils.clamp(height * 0.134, 1.02, 1.56) *
      (1 + 0.023 * Math.sin(6 * time));
    face.scale.setScalar(scale);
    face.material.map = signs[symbol];
    const colour = lights[symbol];
    glow.position.copy(face.position);
    glow.scale.setScalar(2.26 * scale);
    glow.material.color.copy(colour);
    glow.material.opacity = returning ? 1 : 0.78;
    orbit.position.copy(face.position);
    orbit.material.color.copy(returning ? gold : colour).lerp(white, 0.34);
    orbit.material.rotation = time * 1.49;
    orbit.scale.setScalar(scale * (1.18 + 0.043 * Math.sin(time * 4.2)));
    stream(time, camera, start, end, colour, rise, trail);

    stamp.quaternion.copy(camera.quaternion);
    for (let i = 0; i < sparks.count; i++) {
      const phase = time * (0.62 + 0.13 * (i % 4)) + i * 0.618;
      const age = phase - Math.floor(phase);
      const angle = i * 2.39 + time * 1.63;
      const orbiting = i < 9;
      trail(stamp.position, orbiting ? 0 : age);
      const radius = orbiting
        ? scale * (0.44 + 0.19 * age)
        : 0.041 + age * 0.46;
      point.set(Math.sin(angle), Math.cos(angle), 0);
      point.applyQuaternion(camera.quaternion);
      stamp.position.addScaledVector(point, radius);
      const size = (i % 4 === 0 ? 0.157 : 0.081) * Math.sin(Math.PI * age);
      stamp.scale.setScalar(size);
      stamp.updateMatrix();
      sparks.setMatrixAt(i, stamp.matrix);
      sparks.setColorAt(i, i % 3 ? white : returning ? gold : colour);
    }
    sparks.instanceMatrix.needsUpdate = true;
    sparks.instanceColor!.needsUpdate = true;
  }
  return { root, update };
}
