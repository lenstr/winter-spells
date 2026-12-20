import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { cullStatic } from "./visibility";
import { lanternInstance } from "./lanterns";
import { drawCanvas } from "./canvas";
export { randomSequence } from "./random";

export const tau = Math.PI * 2;
export const up = new T.Vector3(0, 1, 0);
export const vec = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);

export function paint(
  size: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
  sharedKey?: string,
) {
  const canvas = drawCanvas(size, size, draw, sharedKey);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export const mist = paint(128, (ctx) => {
  const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [pos, alpha] of [
    [0, 1],
    [0.12, 0.86],
    [0.27, 0.5],
    [0.55, 0.14],
    [1, 0],
  ]) {
    grad.addColorStop(pos, `rgba(255,255,255,${alpha})`);
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
});

export const starMap = paint(128, (ctx) => {
  ctx.fillStyle = "white";
  ctx.beginPath();
  ctx.moveTo(64, 0);
  ctx.quadraticCurveTo(69, 59, 124, 64);
  ctx.quadraticCurveTo(69, 69, 64, 128);
  ctx.quadraticCurveTo(59, 69, 4, 64);
  ctx.quadraticCurveTo(59, 59, 64, 0);
  ctx.fill();
});

export function lightSprite(
  color: number,
  size: number,
  opacity = 1,
  map = mist,
) {
  const material = new T.SpriteMaterial({
    map,
    color,
    depthWrite: false,
    transparent: true,
    blending: T.AdditiveBlending,
    opacity,
  });
  // Passing a glowing sprite at arm's length must not wash out the whole
  // image. Limit its angular extent in each view, including reflections.
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      "vec2 alignedPosition =",
      `
        float eyeDepth = max(0., -mvPosition.z);
        float extent = max(0.0001, max(scale.x, scale.y));
        float lensLimit = eyeDepth * 0.52;
        scale *= smoothstep(0.21, 1.97, eyeDepth) * min(1., lensLimit / extent);
        vec2 alignedPosition =
      `,
    );
  };
  const sprite = new T.Sprite(material);
  sprite.scale.setScalar(size);
  return sprite;
}

export function shadow(w: number, d: number, opacity = 0.7) {
  const mesh = new T.Mesh(
    plane,
    new T.MeshBasicMaterial({
      map: mist,
      transparent: true,
      color: 0x161330,
      opacity,
      depthWrite: false,
    }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.scale.set(w, d, 1);
  mesh.renderOrder = 1;
  return mesh;
}

export function standard(color: number, roughness = 0.85, metalness = 0) {
  return new T.MeshStandardMaterial({ color, roughness, metalness });
}

// Painted views through glass use unlit materials. Cool them independently
// of the room's lamps and keep the original highlights in the artwork.
const moonlitGlass = new T.Color(0x546bad);
export function tintWindow(
  glass: T.MeshBasicMaterial,
  darkness: number,
  light = 1,
) {
  glass.color.setScalar(light).lerp(moonlitGlass, darkness);
}

export function lit(color: number, brightness: number) {
  return new T.MeshBasicMaterial({
    color: new T.Color(color).multiplyScalar(brightness),
  });
}
export const gold = standard(0xffaf4f, 0.29, 0.72);
export const bronze = standard(0x754133, 0.48, 0.56);
export const timber = standard(0x4c2631);
export const fir = standard(0x13423c);
export const cherry = standard(0xbd1736, 0.33, 0.13);
export const snow = standard(0xe4efff);
snow.userData.snowCover = true;
export const ivory = standard(0xd0b7ad);
// The same Source is shared by cloned masonry textures. Resolve decoding
// explicitly so a bad image cannot leave the loading screen spinning forever.
export function embeddedTexture(url: string, fallback: string) {
  const source = new T.Texture();
  const ready = new Promise<void>((resolve) => {
    function finish(image: HTMLImageElement | HTMLCanvasElement) {
      source.image = image;
      source.needsUpdate = true;
      resolve();
    }
    function substitute() {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 2;
      const paint = canvas.getContext("2d")!;
      paint.fillStyle = fallback;
      paint.fillRect(0, 0, 2, 2);
      finish(canvas);
    }
    if (!url) {
      substitute();
      return;
    }
    const image = new Image();
    image.onload = () => finish(image);
    image.onerror = substitute;
    image.src = url;
  });
  return { texture: source, ready };
}
export const { texture: stoneMap, ready: stoneReady } = embeddedTexture(
  STONE_TEXTURE,
  "#958493",
);
stoneMap.colorSpace = T.SRGBColorSpace;
stoneMap.wrapS = stoneMap.wrapT = T.RepeatWrapping;
stoneMap.anisotropy = 8;
export function masonry(repeatX: number, repeatY: number, color = 0xffffff) {
  const map = stoneMap.clone();
  map.repeat.set(repeatX, repeatY);
  return new T.MeshStandardMaterial({
    map,
    bumpMap: map,
    bumpScale: 0.12,
    color,
  });
}
export const candle = lit(0xffac45, 3.8);
export const lamp = lit(0xffad48, 2.7);
// The same finishes appear on individual objects and on instanced
// scenery. Keep the two vertex shader layouts independent, also when the
// mill, pier and viaduct are drawn again in the lake reflection.
const grouped = new Map<T.Material, T.Material>();
for (const material of [gold, candle, timber, ivory]) {
  const copy = material.clone();
  copy.userData.drawOrder = material.id;
  grouped.set(material, copy);
}
const seedBead = new T.IcosahedronGeometry(1, 0);
export const ball = new T.SphereGeometry(1, 12, 8);
export const pebble = new T.SphereGeometry(1, 7, 5);
export const cube = new T.BoxGeometry();
export const block = new RoundedBoxGeometry(1, 1, 1, 1, 0.08);
export const plane = new T.PlaneGeometry();
export const rod = new T.CylinderGeometry(1, 1, 1, 12);
export const cone = new T.ConeGeometry(1, 1, 12);
export const ring = new T.TorusGeometry(1, 0.035, 6, 40);

export function starShape(points = 8) {
  const shape = new T.Shape();
  for (let i = 0; i < points * 2; i++) {
    const a = (tau * i) / (points * 2);
    const r = i % 2 ? 0.28 : i % 4 ? 0.72 : 1;
    const x = Math.sin(a) * r;
    const y = Math.cos(a) * r;
    if (i === 0) {
      shape.moveTo(x, y);
    } else {
      shape.lineTo(x, y);
    }
  }
  shape.closePath();
  return new T.ExtrudeGeometry(shape, {
    depth: 0.085,
    bevelSize: 0.038,
    bevelThickness: 0.05,
    bevelSegments: 1,
  });
}
export const star = starShape();

type Part = {
  geometry: T.BufferGeometry;
  material: T.Material;
  matrices: T.Matrix4[];
  tints?: T.Color[];
  lamps?: { index: number; center: T.Vector3; secondary: boolean }[];
};
type Finish = T.Material | { material: T.MeshStandardMaterial; tint: T.Color };
const tintedDepth = new T.MeshDepthMaterial();

export class Scenery {
  private parts = new Map<string, Part>();
  private transform = new T.Object3D();
  readonly frame = new T.Matrix4();

  put(
    geometry: T.BufferGeometry,
    finish: Finish,
    x: number,
    y: number,
    z: number,
    sx = 1,
    sy = sx,
    sz = sx,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    if (geometry === pebble && Math.max(sx, sy, sz) <= 0.22) {
      geometry = seedBead;
    }
    const tinted = "tint" in finish;
    const material = tinted ? finish.material : finish;
    const key = geometry.id + ":" + material.uuid + (tinted ? ":tint" : "");
    let pile = this.parts.get(key);
    if (!pile) {
      pile = { geometry, material, matrices: [] };
      this.parts.set(key, pile);
    }
    if (tinted) {
      (pile.tints ??= []).push(finish.tint);
    }
    const transform = this.transform;
    transform.position.set(x, y, z);
    transform.scale.set(sx, sy, sz);
    transform.rotation.set(rx, ry, rz, "YXZ");
    transform.updateMatrix();
    pile.matrices.push(
      new T.Matrix4().multiplyMatrices(this.frame, transform.matrix),
    );
    return pile;
  }

  bulb(
    geometry: T.BufferGeometry,
    material: T.Material,
    x: number,
    y: number,
    z: number,
    sx: number,
    sy = sx,
    sz = sx,
    anchor?: T.Vector3,
  ) {
    const pile = this.put(geometry, material, x, y, z, sx, sy, sz);
    const center = (anchor?.clone() ?? vec(x, y, z)).applyMatrix4(this.frame);
    const lamps = (pile.lamps ??= []);
    lamps.push({
      index: pile.matrices.length - 1,
      center,
      secondary: !!anchor,
    });
  }

  beam(a: T.Vector3, b: T.Vector3, r: number, material: T.Material) {
    const center = a.clone().lerp(b, 0.5);
    const diff = b.clone().sub(a);
    const rotation = new T.Euler().setFromQuaternion(
      new T.Quaternion().setFromUnitVectors(up, diff.normalize()),
      "YXZ",
    );
    this.put(
      rod,
      material,
      center.x,
      center.y,
      center.z,
      r,
      a.distanceTo(b),
      r,
      rotation.x,
      rotation.y,
      rotation.z,
    );
  }

  bake(parent: T.Object3D) {
    for (const {
      geometry,
      material,
      matrices,
      tints,
      lamps,
    } of this.parts.values()) {
      const mesh = new T.InstancedMesh(
        geometry,
        grouped.get(material) ?? material,
        matrices.length,
      );
      matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
      if (lamps) {
        for (const { index, center, secondary } of lamps) {
          lanternInstance(mesh, index, center, secondary);
        }
      }
      if (tints) {
        tints.forEach((tint, i) => mesh.setColorAt(i, tint));
        mesh.customDepthMaterial = tintedDepth;
      }
      mesh.castShadow =
        !material.transparent &&
        material instanceof T.MeshStandardMaterial &&
        geometry !== seedBead &&
        geometry !== star &&
        geometry !== ring &&
        matrices.some((m) => m.getMaxScaleOnAxis() > 0.24);
      mesh.receiveShadow = true;
      if (material.onBeforeCompile === T.Material.prototype.onBeforeCompile) {
        cullStatic(mesh);
      }
      parent.add(mesh);
    }
    this.parts.clear();
  }
}

const amberGlass = lit(0xffc56c, 3.98);
amberGlass.map = paint(256, (ctx) => {
  const flame = ctx.createRadialGradient(128, 148, 19, 128, 133, 164);
  flame.addColorStop(0, "#fffdf5");
  flame.addColorStop(0.74, "#ffcf98");
  flame.addColorStop(1, "#e17d44");
  ctx.fillStyle = flame;
  ctx.fillRect(0, 0, 256, 256);
  const tracery = new Path2D(
    "M0 128 L128 0 L256 128 L128 256Z M0 0 L256 256 M0 256 L256 0",
  );
  tracery.rect(8, 8, 240, 240);
  ctx.strokeStyle = "#552116";
  ctx.lineWidth = 13;
  ctx.stroke(tracery);
  ctx.strokeStyle = "#301220";
  ctx.lineWidth = 7;
  ctx.stroke(tracery);
  ctx.beginPath();
  ctx.moveTo(128, 90);
  for (let i = 1; i <= 16; i++) {
    const angle = (i * Math.PI) / 8;
    const r = i % 2 ? 13 : i % 4 ? 26 : 38;
    ctx.lineTo(128 + Math.sin(angle) * r, 128 - Math.cos(angle) * r);
  }
  ctx.fillStyle = "#582121";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(128, 128, 8, 0, tau);
  ctx.fillStyle = "#fff6bd";
  ctx.fill();
});

export function lantern(set: Scenery, x: number, y: number, z: number, s = 1) {
  set.bulb(cube, amberGlass, x, y, z, 0.32 * s, 0.47 * s, 0.32 * s);
  for (const a of [-1, 1]) {
    for (const b of [-1, 1]) {
      set.put(
        rod,
        bronze,
        x + a * 0.164 * s,
        y,
        z + b * 0.164 * s,
        0.023 * s,
        0.5 * s,
        0.023 * s,
      );
    }
    set.put(
      cube,
      bronze,
      x,
      y + a * 0.25 * s,
      z,
      0.44 * s,
      0.082 * s,
      0.44 * s,
    );
    set.put(cube, gold, x, y + a * 0.22 * s, z, 0.39 * s, 0.022 * s, 0.39 * s);
  }
  set.put(lanternTop, bronze, x, y + s * 0.4, z, s);
  set.put(pebble, gold, x, y + s * 0.54, z, 0.06 * s);
}
const lanternTop = new T.CylinderGeometry(0.11, 0.34, 0.23, 4).rotateY(
  Math.PI / 4,
);
