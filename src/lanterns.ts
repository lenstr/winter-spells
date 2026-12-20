import * as T from "three";
import { split } from "./duo";
import type { lanternSight } from "./lanternSight";

type Range = {
  center: T.Vector3;
  first: number;
  count: number;
  glow: boolean;
};

const ranges = new WeakMap<T.BufferGeometry, Range[]>();
const sources = new WeakMap<T.Mesh, T.Mesh>();

// A light may span several materials. Keep its identity through the same
// transforms as the vertices, even when a finished piece is baked again.
export function markLantern(bulb: T.Mesh, ...halos: T.Mesh[]) {
  sources.set(bulb, bulb);
  for (const halo of halos) {
    sources.set(halo, bulb);
  }
}

export function lanternSource(mesh: T.Mesh, inverse: T.Matrix4) {
  const bulb = sources.get(mesh);
  if (!bulb) {
    return;
  }
  const center = new T.Vector3()
    .setFromMatrixPosition(bulb.matrixWorld)
    .applyMatrix4(inverse);
  return { center, glow: bulb !== mesh };
}

export function registerLanternPart(
  geometry: T.BufferGeometry,
  center: T.Vector3,
  first: number,
  count: number,
  glow: boolean,
) {
  const list = ranges.get(geometry) ?? [];
  list.push({ center, first, count, glow });
  ranges.set(geometry, list);
}

export function copyLanternParts(
  target: T.BufferGeometry,
  source: T.BufferGeometry,
  transform: T.Matrix4,
  offset: number,
) {
  const parts = ranges.get(source);
  if (!parts) {
    return;
  }
  for (const part of parts) {
    registerLanternPart(
      target,
      part.center.clone().applyMatrix4(transform),
      offset + part.first,
      part.count,
      part.glow,
    );
  }
}

type Switch = (on: boolean) => void;
type Fixture = {
  center: T.Vector3;
  glow: boolean;
  radius?: number;
  joint?: T.Object3D;
  switchLight: Switch;
};

const fixtures = new WeakMap<T.Object3D, Fixture[]>();
const dim = new T.Color(0.008, 0.015, 0.038);
const black = new T.Color(0);
const white = new T.Color(1, 1, 1);

export function lanternInstance(
  mesh: T.InstancedMesh,
  index: number,
  center: T.Vector3,
  secondary: boolean,
) {
  const parts = fixtures.get(mesh) ?? [];
  const matrix = new T.Matrix4();
  mesh.getMatrixAt(index, matrix);
  if (!mesh.geometry.boundingSphere) {
    mesh.geometry.computeBoundingSphere();
  }
  parts.push({
    center,
    glow: secondary,
    radius: mesh.geometry.boundingSphere!.radius * matrix.getMaxScaleOnAxis(),
    switchLight(on) {
      mesh.setColorAt(index, on ? white : dim);
      mesh.instanceColor!.needsUpdate = true;
    },
  });
  fixtures.set(mesh, parts);
}

export function lanternGlow(node: T.Object3D, offset = new T.Vector3()) {
  const mask = node.layers.mask;
  fixtures.set(node, [
    {
      center: offset,
      glow: true,
      switchLight(on) {
        node.layers.mask = on ? mask : 0;
      },
    },
  ]);
}

// A hand-held lamp moves with its owner. Its name stays constant while
// the position for the tip of the spell follows the animated joint.
export function carriedLantern(
  body: T.SkinnedMesh,
  name: string,
  glow: T.Sprite,
  switchGlass: Switch,
) {
  body.userData.lanternAnchor = name;
  const mask = glow.layers.mask;
  fixtures.set(body, [
    {
      center: new T.Vector3(),
      glow: false,
      radius: 0.16,
      joint: glow,
      switchLight(on) {
        glow.layers.mask = on ? mask : 0;
        switchGlass(on);
      },
    },
  ]);
}

type Surface =
  T.Mesh<T.BufferGeometry, T.Material> | T.Points<T.BufferGeometry, T.Material>;

function bulbRadius(geometry: T.BufferGeometry, part: Range) {
  const position = geometry.attributes.position;
  const point = new T.Vector3();
  let squared = 0;
  for (let i = part.first; i < part.first + part.count; i++) {
    point.fromBufferAttribute(position, i);
    squared = Math.max(squared, point.distanceToSquared(part.center));
  }
  return Math.sqrt(squared);
}

// Keep one draw per batch. Only a batch which actually loses a light needs
// private colours. Nearby windows, candles and other lamps keep their tint.
function bakedFixtures(node: Surface, parts: Range[]) {
  let colors: T.BufferAttribute;
  const original = node.geometry.getAttribute("color");
  function prepare() {
    const source = node.geometry;
    const geometry = new T.BufferGeometry();
    for (const [name, attribute] of Object.entries(source.attributes)) {
      geometry.setAttribute(name, attribute);
    }
    geometry.setIndex(source.index);
    geometry.setDrawRange(source.drawRange.start, source.drawRange.count);
    geometry.groups = source.groups;
    geometry.boundingBox = source.boundingBox;
    geometry.boundingSphere = source.boundingSphere;
    colors = new T.BufferAttribute(
      new Float32Array(source.attributes.position.count * 3).fill(1),
      3,
    );
    if (original) {
      colors.copyArray(original.array);
    }
    geometry.setAttribute("color", colors);
    node.geometry = geometry;
    if (!node.material.vertexColors) {
      const material = node.material.clone();
      material.vertexColors = true;
      node.material = material;
    }
  }
  return parts.map((part) => {
    const { center, first, count, glow } = part;
    return {
      center,
      glow,
      radius: glow ? 0 : bulbRadius(node.geometry, part),
      switchLight(on: boolean) {
        if (!colors) {
          prepare();
        }
        for (let i = first; i < first + count; i++) {
          if (on && original) {
            colors.setXYZ(
              i,
              original.getX(i),
              original.getY(i),
              original.getZ(i),
            );
          } else {
            const value = on ? white : glow ? black : dim;
            colors.setXYZ(i, value.r, value.g, value.b);
          }
        }
        colors.addUpdateRange(first * 3, count * 3);
        colors.needsUpdate = true;
      },
    };
  });
}

function findFixtures(node: T.Object3D) {
  const attached = fixtures.get(node);
  if (attached) {
    return attached;
  }
  if (node instanceof T.Mesh || node instanceof T.Points) {
    const parts = ranges.get(node.geometry);
    if (parts) {
      return bakedFixtures(node, parts);
    }
  }
}

function anchorFor(node: T.Object3D) {
  for (let parent: T.Object3D | null = node; parent; parent = parent.parent) {
    if (parent.userData.lanternAnchor) {
      return parent;
    }
  }
}

function keyAt(point: T.Vector3) {
  return [point.x, point.y, point.z].map((n) => Math.round(n * 100)).join("/");
}

export type LanternTarget = {
  key: string;
  position: T.Vector3;
  radius: number;
};

function mount(node: T.Object3D, parts: Fixture[]) {
  const anchor = anchorFor(node);
  const local = node.matrixWorld.clone();
  if (anchor) {
    local.premultiply(anchor.matrixWorld.clone().invert());
  }
  const lights = parts.map(
    ({ center, glow, switchLight, joint, radius = 0.39 }) => {
      const key =
        (anchor?.userData.lanternAnchor ?? "") +
        keyAt(center.clone().applyMatrix4(local));
      const position = center.clone().applyMatrix4(node.matrixWorld);
      return {
        key,
        position,
        center,
        glow,
        radius,
        joint,
        switchLight,
        on: true,
      };
    },
  );
  return { lights, anchor, revision: -1 };
}

type Switches = { revision: number; dark: Map<string, T.Vector3> };
type Host = Window & { winterSpellsLights?: Switches };

function sharedLights() {
  const host = (split ? window.parent : window) as Host;
  return (host.winterSpellsLights ??= { revision: 0, dark: new Map() });
}

export class Lanterns {
  private mounted = new WeakMap<T.Object3D, ReturnType<typeof mount> | null>();
  private targets: LanternTarget[] = [];

  constructor(
    private firstVisible: ReturnType<typeof lanternSight>,
    private state: Switches = sharedLights(),
  ) {}

  get revision() {
    return this.state.revision;
  }

  isDark(key: string) {
    return this.state.dark.has(key);
  }

  reset() {
    this.state.dark.clear();
    this.state.revision++;
  }

  toggle(lamp: LanternTarget) {
    if (!this.state.dark.delete(lamp.key)) {
      this.state.dark.set(lamp.key, lamp.position.clone());
    }
    this.state.revision++;
  }

  darkNear(x: number, z: number, radius: number) {
    for (const pos of this.state.dark.values()) {
      if (pos.y < 6 && (x - pos.x) ** 2 + (z - pos.z) ** 2 < radius ** 2) {
        return true;
      }
    }
    return false;
  }

  beginFrame() {
    this.targets.length = 0;
  }

  // Called during the renderer's existing walk, after updating world matrices.
  // Detached towns and hidden rooms can't intercept a spell.
  visit(node: T.Object3D) {
    let batch = this.mounted.get(node);
    if (batch === null) {
      return;
    }
    if (batch === undefined) {
      const parts = findFixtures(node);
      if (!parts) {
        this.mounted.set(node, null);
        return;
      }
      batch = mount(node, parts);
      this.mounted.set(node, batch);
    }
    const changed = batch.revision !== this.state.revision;
    for (const lamp of batch.lights) {
      if (changed) {
        const on = !this.state.dark.has(lamp.key);
        if (on !== lamp.on) {
          lamp.switchLight(on);
          lamp.on = on;
        }
      }
      if (!lamp.glow) {
        if (lamp.joint) {
          if (!lamp.joint.visible) {
            continue;
          }
          lamp.position.setFromMatrixPosition(lamp.joint.matrixWorld);
        } else if (batch.anchor) {
          lamp.position.copy(lamp.center).applyMatrix4(node.matrixWorld);
        }
        this.targets.push(lamp);
      }
    }
    batch.revision = this.state.revision;
  }

  pick(camera: T.PerspectiveCamera, x: number, y: number, assist: boolean) {
    const screen = new T.Vector3();
    const scale = innerHeight / (2 * Math.tan((camera.fov * Math.PI) / 360));
    const hits = [];
    for (const lamp of this.targets) {
      const distance = lamp.position.distanceToSquared(camera.position);
      if (distance > 52 ** 2 || distance < 0.16) {
        continue;
      }
      screen.copy(lamp.position).applyMatrix4(camera.matrixWorldInverse);
      const depth = -screen.z;
      screen.applyMatrix4(camera.projectionMatrix);
      if (
        screen.z < 0 ||
        screen.z >= 1 ||
        Math.abs(screen.x) > 1 ||
        Math.abs(screen.y) > 1
      ) {
        continue;
      }
      const px = ((screen.x + 1) * innerWidth) / 2;
      const py = ((1 - screen.y) * innerHeight) / 2;
      const size = (Math.max(0.23, lamp.radius) * scale) / depth;
      const radius = Math.max(assist ? innerHeight * 0.245 : 18, size);
      const delta = (px - x) ** 2 + (py - y) ** 2;
      if (delta < radius ** 2) {
        hits.push({
          lamp,
          index: lamp.key,
          x: px,
          y: py,
          size,
          delta,
          depth: depth - lamp.radius - 0.15,
        });
      }
    }
    if (hits.length) {
      hits.sort((a, b) => a.delta - b.delta || a.depth - b.depth);
      return hits[this.firstVisible(hits)];
    }
  }
}

// Keep the shared animated PointsMaterial when individual halos go dark.
// The point itself can sit just in front of the glass to avoid clipping.
export function lanternHalos(centers: T.Vector3[], points = centers) {
  const geometry = new T.BufferGeometry().setFromPoints(points);
  const colors = new Float32Array(centers.length * 3).fill(1);
  geometry.setAttribute("color", new T.BufferAttribute(colors, 3));
  centers.forEach((center, i) => {
    registerLanternPart(geometry, center, i, 1, true);
  });
  return geometry;
}
