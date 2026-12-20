import * as T from "three";
import { paint, vec } from "./art";
import {
  floorHeight,
  meadowStart,
  inCottage,
  inPassage,
  onLake,
  placeAt,
} from "./land";

function snowMarks() {
  return paint(256, (ctx) => {
    // Two stamps, a welted boot and a fox paw. The lower lip catches skylight.
    function sole() {
      ctx.beginPath();
      ctx.roundRect(16, 23, 96, 132, [48, 48, 28, 28]);
      ctx.roundRect(22, 165, 84, 66, [12, 12, 29, 29]);
    }
    function paw() {
      ctx.beginPath();
      ctx.moveTo(163, 174);
      ctx.bezierCurveTo(150, 166, 175, 114, 192, 114);
      ctx.bezierCurveTo(211, 114, 233, 165, 221, 174);
      ctx.bezierCurveTo(211, 181, 201, 171, 192, 171);
      ctx.bezierCurveTo(182, 171, 174, 181, 163, 174);
      for (const [side, height] of [
        [-36, 115],
        [-13, 93],
        [13, 93],
        [36, 115],
      ]) {
        ctx.moveTo(192 + side, height);
        ctx.ellipse(192 + side, height, 10, 16, side * 0.012, 0, Math.PI * 2);
      }
    }
    for (const stamp of [sole, paw]) {
      ctx.save();
      ctx.shadowOffsetY = 3;
      ctx.shadowBlur = 6;
      ctx.shadowColor = "#ffffff";
      stamp();
      ctx.fillStyle = "#edefff";
      ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.translate(0, -4);
      stamp();
      ctx.clip();
      const depth = ctx.createLinearGradient(0, 0, 92, 158);
      depth.addColorStop(0, "#3e4263");
      depth.addColorStop(1, "#69618c");
      ctx.fillStyle = depth;
      ctx.fill();
      ctx.restore();
    }
    ctx.strokeStyle = "#c2c1e491";
    ctx.lineWidth = 5;
    for (const y of [65, 90, 115, 187, 209]) {
      ctx.beginPath();
      ctx.moveTo(32, y - 9);
      ctx.lineTo(64, y);
      ctx.lineTo(96, y - 9);
      ctx.stroke();
    }
  });
}

function onSnow(point: T.Vector3) {
  return (
    (point.z > meadowStart || floorHeight(point.x, point.z) < 0.01) &&
    placeAt(point) === "yard" &&
    !inCottage(point) &&
    !inPassage(point.x, point.z) &&
    !onLake(point)
  );
}

// Align both the footprints and the contact shadows to the local slope.
const normal = new T.Vector3();
const vertical = new T.Vector3(0, 1, 0);
const slope = new T.Quaternion();
export function tiltOnHills(mark: T.Object3D, terrain?: typeof floorHeight) {
  const { x, z } = mark.position;
  if (!terrain && z <= meadowStart) {
    return;
  }
  const sample = terrain ?? floorHeight;
  const dx = sample(x - 0.5, z) - sample(x + 0.5, z);
  const dz = sample(x, z - 0.5) - sample(x, z + 0.5);
  // A probe across a bridge railing hits the riverbed, not the deck.
  normal
    .set(Math.abs(dx) > 1.2 ? 0 : dx, 1, Math.abs(dz) > 1.2 ? 0 : dz)
    .normalize();
  mark.quaternion.premultiply(slope.setFromUnitVectors(vertical, normal));
}

// Both sets of prints share one draw call. Fade values live on the GPU so
// that only the two stamps that just touched down need new transforms.
export function printTrail() {
  const count = 140;
  const geometry = new T.PlaneGeometry(1, 1);
  const started = new T.InstancedBufferAttribute(
    new Float32Array(count).fill(-11),
    1,
  );
  const kind = new T.InstancedBufferAttribute(new Float32Array(count), 1);
  geometry.setAttribute("started", started);
  geometry.setAttribute("paw", kind);
  const now = { value: 0 };
  const material = new T.MeshBasicMaterial({
    transparent: true,
    map: snowMarks(),
    depthWrite: false,
  });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.seconds = now;
    shader.vertexShader =
      `
        attribute float started;
        attribute float paw;
        varying float depression;
        uniform float seconds;
      ` +
      shader.vertexShader.replace(
        "#include <uv_vertex>",
        `
      #include <uv_vertex>
      vMapUv.x=(vMapUv.x+paw)*0.5;
      depression=0.37*(1.-smoothstep(1.7,9.5,seconds-started));
    `,
      );
    shader.fragmentShader =
      "varying float depression;\n" +
      shader.fragmentShader.replace(
        "#include <map_fragment>",
        "#include <map_fragment>\ndiffuseColor.a*=depression;",
      );
  };
  const root = new T.InstancedMesh(geometry, material, count);
  root.name = "Следы на свежем снегу";
  root.count = 0;
  root.frustumCulled = false;
  root.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const pose = new T.Object3D();
  pose.rotation.order = "YXZ";
  pose.rotation.x = -Math.PI / 2;
  let index = 0;
  let lastTime = -11;
  function stamp(point: T.Vector3, yaw: number, animal: boolean) {
    if (!onSnow(point)) {
      return;
    }
    lastTime = now.value;
    const slot = index % count;
    index++;
    const ground = floorHeight(point.x, point.z);
    pose.position.set(point.x, ground + (animal ? 0.008 : 0.007), point.z);
    pose.rotation.set(-Math.PI / 2, yaw, 0);
    tiltOnHills(pose);
    if (animal) {
      pose.scale.set(0.165, 0.33, 1);
    } else {
      pose.scale.set(0.229, 0.423, 1);
    }
    pose.updateMatrix();
    root.setMatrixAt(slot, pose.matrix);
    root.count = Math.min(index, count);
    started.setX(slot, now.value);
    kind.setX(slot, animal ? 1 : 0);
    started.needsUpdate =
      kind.needsUpdate =
      root.instanceMatrix.needsUpdate =
        true;
  }
  const paw = vec();
  const lastPaw = vec();
  let side = 1;
  function reset() {
    index = 0;
    lastTime = -11;
    root.count = 0;
    root.visible = false;
    lastPaw.setScalar(0);
  }
  function update(
    time: number,
    boot: T.Vector3 | undefined,
    yaw: number,
    friend: T.Vector3,
    angle: number,
    moving: number,
    landing?: T.Vector3[],
  ) {
    now.value = time;
    if (landing) {
      for (const foot of landing) {
        stamp(foot, yaw, false);
      }
    } else if (boot) {
      stamp(boot, yaw, false);
    }
    if (moving > 0.15 && lastPaw.distanceToSquared(friend) > 0.236) {
      lastPaw.copy(friend);
      side = -side;
      const right = Math.cos(angle),
        forward = Math.sin(angle);
      for (const lead of [0.12, -0.13]) {
        paw.set(
          friend.x + right * side * 0.064 - forward * lead,
          0,
          friend.z - forward * side * 0.064 - right * lead,
        );
        stamp(paw, angle, true);
      }
    }
    root.visible = now.value - lastTime < 9.5;
  }
  return { root, update, reset };
}
