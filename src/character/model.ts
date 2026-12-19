import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DataTexture,
  Float32BufferAttribute,
  Group,
  LinearFilter,
  LinearMipmapLinearFilter,
  Material,
  Mesh,
  MeshDepthMaterial,
  MeshStandardMaterial,
  RepeatWrapping,
  SphereGeometry,
  Vector3,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { smoothNormals } from "../geometry";
import { FixedPath } from "../fixedPath";

export type Point = [number, number, number];
export const tau = Math.PI * 2;

function weave() {
  const size = 256;
  const pixels = new Uint8Array(size * size * 4);
  let seed = 41;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      seed = (seed * 16807) % 2147483647;
      // Opposite diagonals make pairs of stitches in each row of knit.
      const bend = Math.abs((x % 8) - 4);
      const loop = 0.5 + 0.5 * Math.cos(tau * (y * 0.125 - bend * 0.22));
      const light = 171 + loop * 52 + (seed % 33);
      const offset = (y * size + x) * 4;
      pixels.fill(light, offset, offset + 3);
      pixels[offset + 3] = 255;
    }
  }
  const map = new DataTexture(pixels, size, size);
  map.wrapS = map.wrapT = RepeatWrapping;
  map.magFilter = LinearFilter;
  map.minFilter = LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.repeat.set(3.12, 1.32);
  map.anisotropy = 4;
  map.needsUpdate = true;
  return map;
}

export const materials = {
  satin: new MeshStandardMaterial({ vertexColors: true, roughness: 0.69 }),
  wool: new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.93,
    map: weave(),
  }),
  gold: new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.29,
    metalness: 0.3,
    emissive: 0x5c3007,
  }),
  gloss: new MeshStandardMaterial({ vertexColors: true, roughness: 0.25 }),
};

materials.wool.userData.fabric = true;
materials.wool.bumpMap = materials.wool.map;
materials.wool.bumpScale = 0.009;
materials.satin.userData.silk = true;

type Finish = keyof typeof materials;

// Keep a material per morph layout. Sharing one with rigid parts makes Three
// rebuild its shader parameters every time the two alternate in a draw list.
export function morphBinding() {
  const surfaces = new Map<Material, Material>();
  const depth = new MeshDepthMaterial();
  return (part: Mesh) => {
    const source = part.material as Material;
    let surface = surfaces.get(source);
    if (!surface) {
      surface = source.clone();
      surface.userData.drawOrder = source.id;
      surfaces.set(source, surface);
    }
    part.material = surface;
    part.customDepthMaterial = depth;
    part.updateMorphTargets();
  };
}

// The profile can change without moving a seam or changing connectivity.
type RingLayout = { uv: BufferAttribute; index: BufferAttribute };
const layouts = new Map<string, RingLayout>();

function ringLayout(layers: number, sides: number) {
  const key = `${layers}x${sides}`;
  const cached = layouts.get(key);
  if (cached) {
    return cached;
  }
  const count = layers * sides;
  const uv = new BufferAttribute(new Float32Array(count * 2), 2);
  const Index = count > 65535 ? Uint32Array : Uint16Array;
  const faces = new Index((layers - 1) * sides * 6);
  let next = 0;
  for (let row = 0; row < layers; row++) {
    for (let i = 0; i < sides; i++) {
      uv.setXY(row * sides + i, i / sides, row / (layers - 1));
      if (row === 0) {
        continue;
      }
      const a = (row - 1) * sides + i;
      const b = (row - 1) * sides + ((i + 1) % sides);
      faces[next++] = a;
      faces[next++] = b;
      faces[next++] = a + sides;
      faces[next++] = b;
      faces[next++] = b + sides;
      faces[next++] = a + sides;
    }
  }
  const layout = { uv, index: new BufferAttribute(faces, 1) };
  layouts.set(key, layout);
  return layout;
}

// Rings are ordered from bottom to top, starting at the centre of the back.
export function rings(
  layers: number,
  sides: number,
  sample: (angle: number, row: number) => Point,
) {
  const layout = ringLayout(layers, sides);
  const positions = new BufferAttribute(
    new Float32Array(layers * sides * 3),
    3,
  );
  let vertex = 0;
  for (let row = 0; row < layers; row++) {
    for (let i = 0; i < sides; i++) {
      const [x, y, z] = sample((i * tau) / sides, row);
      positions.setXYZ(vertex++, x, y, z);
    }
  }
  const shape = new BufferGeometry();
  shape.setAttribute("position", positions);
  shape.setAttribute("uv", layout.uv);
  shape.setIndex(layout.index);
  smoothNormals(shape);
  return shape;
}

type Row = [height: number, radius: number, depth?: number];

export function lathe(rows: Row[], sides = 32) {
  return rings(rows.length, sides, (angle, row) => {
    const [y, radius, depth = radius] = rows[row]!;
    return [Math.sin(angle) * radius, y, Math.cos(angle) * depth];
  });
}

function strand(path: Point[], radii: number[], sides: number, steps: number) {
  const curve = new FixedPath(path.map((point) => new Vector3(...point)));
  const { normals, binormals } = curve.computeFrenetFrames(steps, false);
  const centres = curve.getSpacedPoints(steps);
  const vector = new Vector3();
  const point: Point = [0, 0, 0];
  return rings(steps + 1, sides, (angle, row) => {
    const t = (row / steps) * (radii.length - 1);
    const i = Math.floor(t);
    const r = radii[i]! + ((radii[i + 1] ?? radii[i]!) - radii[i]!) * (t - i);
    vector
      .copy(centres[row]!)
      .addScaledVector(normals[row]!, r * Math.cos(angle))
      .addScaledVector(binormals[row]!, r * Math.sin(angle))
      .toArray(point);
    return point;
  });
}

// The same handful of tessellations is used for hundreds of faces, buttons
// and locks of hair. Only positions and normals change when shaping an oval.
const spheres = new Map<string, SphereGeometry>();
function sphere(resolution: number, rows: number) {
  const key = `${resolution}x${rows}`;
  let unit = spheres.get(key);
  if (!unit) {
    unit = new SphereGeometry(1, resolution, rows);
    spheres.set(key, unit);
  }
  const shape = new BufferGeometry();
  shape.setIndex(unit.index);
  shape.setAttribute("uv", unit.attributes.uv);
  shape.setAttribute("position", unit.attributes.position.clone());
  shape.setAttribute("normal", unit.attributes.normal.clone());
  return shape;
}

type Part<Slot> = { geometry: BufferGeometry; tint: number | Slot };

// Rigid details share one draw per finish. A skinned costume can leave
// named colours for the wearer instead of baking them into the pattern.
export class Parts<Slot extends string = never> {
  private buckets = new Map<Finish, Part<Slot>[]>();

  add(shape: BufferGeometry, tint: number | Slot, finish: Finish = "satin") {
    const count = shape.getAttribute("position").count;
    const colours = new Float32Array(count * 3);
    if (typeof tint === "number") {
      const colour = new Color(tint);
      for (let i = 0; i < count; i++) {
        colour.toArray(colours, 3 * i);
      }
    }
    shape.setAttribute("color", new BufferAttribute(colours, 3));
    if (!this.buckets.has(finish)) {
      this.buckets.set(finish, []);
    }
    this.buckets.get(finish)!.push({ geometry: shape, tint });
    return shape;
  }

  oval(
    centre: Point,
    size: Point,
    tint: number | Slot,
    finish: Finish = "satin",
    tilt = 0,
    resolution = 14,
    rows = Math.max(6, Math.floor(resolution * 0.68)),
  ) {
    const shape = sphere(resolution, rows);
    shape
      .scale(...size)
      .rotateZ(tilt)
      .translate(...centre);
    return this.add(shape, tint, finish);
  }

  cord(
    path: Point[],
    radii: number[] | number,
    tint: number | Slot,
    finish: Finish = "satin",
    sides = 6,
    steps = 8,
  ) {
    const widths = typeof radii === "number" ? [radii] : radii;
    return this.add(strand(path, widths, sides, steps), tint, finish);
  }

  jewel(
    centre: Point,
    radius: number,
    yaw = 0,
    tilt = 0,
    rays = 8,
    stretch = 1,
  ) {
    const points = [0, 0, radius * 0.28];
    for (let i = 0; i < rays * 2; i++) {
      const angle = (Math.PI * i) / rays;
      const length = i % 2 ? 0.27 : i % 4 ? 0.72 : 1;
      points.push(
        -Math.sin(angle) * length * radius,
        Math.cos(angle) * length * radius * stretch,
        0,
      );
    }
    const facets: number[] = [];
    const back = points.length / 3;
    points.push(0, 0, -radius * 0.18);
    for (let i = 0; i < rays * 2; i++) {
      const next = ((i + 1) % (rays * 2)) + 1;
      facets.push(0, i + 1, next, back, next, i + 1);
    }
    const shape = new BufferGeometry();
    shape.setAttribute("position", new Float32BufferAttribute(points, 3));
    shape.setAttribute(
      "uv",
      new Float32BufferAttribute(new Float32Array((points.length / 3) * 2), 2),
    );
    shape.setIndex(facets);
    smoothNormals(shape);
    shape
      .rotateX(tilt)
      .rotateY(yaw)
      .translate(...centre);
    this.add(shape, 0xffc657, "gold");
    const colours = shape.getAttribute("color");
    for (let i = 1; i < colours.count - 1; i++) {
      if (i % 4 === 3) {
        colours.setXYZ(i, 0.8, 0.31, 0.025);
      }
      if (i % 4 === 1) {
        colours.setXYZ(i, 1, 0.83, 0.39);
      }
    }
  }

  take() {
    const parts = this.buckets;
    this.buckets = new Map();
    return parts;
  }

  attach(this: Parts, parent: Group) {
    for (const [finish, parts] of this.take()) {
      const geometry = mergeGeometries(parts.map((part) => part.geometry));
      const mesh = new Mesh(geometry, materials[finish]);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parent.add(mesh);
    }
  }
}

export function bone(parent: Group, position: Point) {
  const joint = new Group();
  joint.position.set(...position);
  parent.add(joint);
  return joint;
}
