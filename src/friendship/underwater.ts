import * as T from "three";
import { paint, randomSequence, tau, vec } from "../art";
import type { Point } from "../land";
import { gate, RescueMission, swimLimit } from "./rescue";
import {
  reefCameraBlocked,
  kingdom,
  swimCamera,
  underIce,
  swimLevel,
} from "./kingdom";
import {
  entrance,
  mosaicAt,
  nearbyMember,
  underwaterLocation,
  type Member,
} from "./kingdomPlan";
import { moonPool, type Dive } from "./dive";
import { organ, wingInside, wingMosaicAt } from "./wingPlan";
import { palacePassage, type Passage } from "./palacePassage";
import { PalaceWatch } from "./palaceWatch";
import {
  lakeFloor,
  sandLevel,
  seabed,
  strokeBlend,
  waterline,
} from "./lakeFloor";

const surfaceVertex = `
  varying vec3 world;
  void main() {
    vec4 p = modelMatrix * vec4(position, 1.);
    world = p.xyz;
    gl_Position = projectionMatrix * viewMatrix * p;
  }
`;

const ripples = `
  varying vec3 world;
  uniform float seconds;

  float caustics(vec2 p) {
    vec2 wave = vec2(0.);
    float t = seconds * 0.47;
    for (int i = 0; i < 3; i++) {
      p = mat2(.8, .6, -.6, .8) * p;
      wave += sin(p + wave.yx * .85 + vec2(t, -t));
      p *= 1.63;
      t *= -1.24;
    }
    float light = abs(wave.x * .64 + wave.y * .78);
    return .18 / (.18 + light * light * 12.);
  }
`;

function rim() {
  const edges = 48;
  const rand = randomSequence(629);
  const position: number[] = [];
  const tint: number[] = [];
  const faces: number[] = [];
  for (let i = 0; i < edges; i++) {
    const angle = (i * tau) / edges;
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    const radius = moonPool.radius - 0.17 + rand() * 0.15;
    const thickness = 0.09 + 0.073 * rand();
    const width = 0.22 + 0.18 * rand();
    const lip = new T.Color(0x49c8f2).multiplyScalar(0.7 + rand());
    const frost = new T.Color(0xe4ffff).multiplyScalar(1.05 + rand() * 0.51);
    function vertex(r: number, y: number, color: T.Color) {
      position.push(c * r, y, s * r);
      tint.push(color.r, color.g, color.b);
    }
    vertex(radius, 0.01, lip);
    vertex(radius + 0.042, thickness, lip);
    vertex(radius + width * 0.34, thickness + 0.017, frost);
    vertex(radius + width, -0.003, frost);
    for (let j = 0; j < 3; j++) {
      const a = i * 4 + j;
      const b = ((i + 1) % edges) * 4 + j;
      faces.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(tint, 3));
  geo.setIndex(faces);
  return new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true }));
}

function createOpening(seconds: T.IUniform<number>) {
  const root = new T.Group();
  root.name = "Полынья у пристани";
  const water = new T.Mesh(
    new T.CircleGeometry(moonPool.radius, 72).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      uniforms: { seconds, center: { value: root.position } },
      vertexShader: surfaceVertex,
      fragmentShader: `
        ${ripples}
        uniform vec3 center;
        void main() {
          vec2 p = world.xz - center.xz;
          float d = length(p);
          float angle = atan(p.y, p.x);
          float rim = smoothstep(1.1, 2.1, d);
          float wave = sin(17. * d - 2.9 * seconds + sin(angle * 3.)) * .5 + .5;
          float glint = caustics(p * 4.);
          vec3 pool = mix(vec3(.006, .091, .22), vec3(.015,.66,.85), rim);
          pool += vec3(.13, .57, .81) * (glint * .29 + pow(wave, 7.) * .16);
          pool += vec3(.16, 1.2, 1.7) * rim * rim * (.68 + glint);
          gl_FragColor = vec4(pool, 1.);
        }
      `,
    }),
  );
  water.position.y = 0.021;
  root.add(water, rim());
  return root;
}

function createBubbles() {
  const count = 420;
  const rand = randomSequence(192);
  const geometry = new T.BufferGeometry();
  const positions = new T.Float32BufferAttribute(
    new Float32Array(count * 3),
    3,
  );
  geometry.setAttribute("position", positions);
  const map = paint(64, (ctx) => {
    const bubble = ctx.createRadialGradient(31, 31, 2, 32, 32, 30);
    bubble.addColorStop(0, "#88dbff00");
    bubble.addColorStop(0.64, "#5dcaff0d");
    bubble.addColorStop(0.9, "#a8f3ff88");
    bubble.addColorStop(0.99, "#ddffff00");
    ctx.fillStyle = bubble;
    ctx.fillRect(0, 0, 64, 64);
    ctx.beginPath();
    ctx.strokeStyle = "#eafffff0";
    ctx.lineWidth = 6;
    ctx.arc(32, 32, 21, -2.54, -1.55);
    ctx.stroke();
  });
  const points = new T.Points(
    geometry,
    new T.PointsMaterial({
      size: 0.157,
      transparent: true,
      map,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  points.frustumCulled = false;
  const seeds = Array.from({ length: count }, () =>
    vec(rand() * 86 - 43, rand(), rand() * 86 - 43),
  );
  function update(t: number, swimmer: T.Vector3) {
    for (const [i, source] of seeds.entries()) {
      // Small puffs start at the swimmer's face and keep their original
      // horizontal position as the swimmer moves away.
      const close = i < 12;
      const cycle = (source.y + t * (close ? 0.47 : 0.17)) % 1;
      const y = close
        ? swimmer.y + 1.16 + cycle * 7.9
        : T.MathUtils.lerp(seabed, waterline, cycle);
      if (close && (positions.getY(i) > y || !positions.getY(i))) {
        source.x = swimmer.x + 0.25 * Math.cos(i * 5.38);
        source.z = swimmer.z + 0.25 * Math.sin(i * 5.38);
      }
      positions.setXYZ(
        i,
        source.x + 0.093 * Math.sin(t * 2.2 + i),
        y,
        source.z + 0.081 * Math.cos(t * 2.8 + i),
      );
    }
    positions.needsUpdate = true;
  }
  return { points, update };
}

// An enclosed volume sits physically below the surface. The ripple field
// stays in world space so turning around does not turn the light shafts.
function createDepths(seconds: T.IUniform<number>, passage: Passage) {
  const root = new T.Group();
  root.name = "Под водой";
  const volume = new T.Mesh(
    new T.CylinderGeometry(94, 94, waterline - seabed, 48),
    new T.ShaderMaterial({
      side: T.BackSide,
      uniforms: { seconds },
      vertexShader: surfaceVertex,
      fragmentShader: `
        ${ripples}
        void main() {
          vec3 ray = normalize(world - cameraPosition);
          float roof = smoothstep(.04, .52, ray.y);
          float floorGlow = 1. - smoothstep(-10.49, -10.25, world.y);
          float range = length(world - cameraPosition);
          float clarity = exp(-range * .044);
          vec3 haze = mix(vec3(.002,.016,.079), vec3(.006,.21,.38),
            smoothstep(-.35, .9, ray.y));
          vec2 uv = world.xz + .34 * sin(world.zx * .82 + seconds * .38);
          float caustic = caustics(uv * 1.51);
          float ridge = sin(world.z * 9. + sin(world.x * 2. + sin(world.z)) + .7 * sin(world.x * 4. + world.z));
          vec2 grain = floor(world.xz * 94.);
          float fleck = fract(52.982 * fract(dot(grain, vec2(.06711, .00583))));
          vec3 sand = vec3(.098,.29,.35) * (.8 + caustic * .76 +
            (.08 * ridge + .16 * fleck) * (1. - smoothstep(5., 19., range)));
          vec3 surface = vec3(.055,.71,1.05) * (.68 + caustic * .9);
          vec3 water = mix(haze, sand, floorGlow * clarity);
          water = mix(water, surface, roof * clarity);
          vec2 light = normalize(vec2(.49,.85));
          float beam = 0.;
          for (int i = 0; i < 6; i++) {
            float reach = (float(i) + .5) * 1.16;
            vec3 p = cameraPosition + ray * min(range, reach);
            vec2 q = p.xz + p.y * light * .46;
            float rayBand = sin(q.y * 2.8 + seconds * .43 + sin(q.x + seconds * .22));
            beam += pow(.5 + .5 * rayBand, 9.) * (.58 + .42 * cos(q.x * 1.3));
          }
          water += beam * vec3(.025,.121,.137) * smoothstep(-.77,.5,ray.y);
          gl_FragColor = vec4(water, 1.);
        }
      `,
    }),
  );
  volume.position.y = (waterline + seabed) / 2;
  const bubbles = createBubbles();
  // Soften the instant at which the lens passes through the thin water
  // mesh. Once submerged, only a gentle blue edge tint remains.
  const crossing = { value: 0 };
  const depth = { value: 0 };
  const veil = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: { crossing, depth },
      depthWrite: false,
      depthTest: false,
      transparent: true,
      vertexShader: `
        varying vec2 offset;
        void main() {
          offset = position.xy;
          gl_Position = vec4(offset, 0., 1.);
        }
      `,
      fragmentShader: `
        uniform float crossing;
        uniform float depth;
        varying vec2 offset;
        void main() {
          vec3 tint = mix(vec3(.004,.078,.18), vec3(.073,.52,.73), crossing);
          float shade = depth * (.067 + dot(offset, offset) * .145);
          gl_FragColor = vec4(tint, mix(shade, 1., crossing));
        }
      `,
    }),
  );
  veil.frustumCulled = false;
  veil.renderOrder = 99;
  root.add(volume, bubbles.points);
  const realm = kingdom(root, passage);
  root.traverse((part) => part.layers.set(underIce));
  veil.layers.enable(underIce);
  return { root, realm, veil, bubbles, crossing, depth };
}

// The camera below the ice must not see the underside of terrain,
// foundations and scenery. Layers 0–2 are the world, surface and shadows.
export function lakeView(scene: T.Scene, camera: T.PerspectiveCamera) {
  const seconds = { value: 0 };
  let pool: T.Group | undefined;
  let depths: ReturnType<typeof createDepths> | undefined;
  const mist = new T.Fog(0x086185, 7, 52);
  const surfaceFog = scene.fog;
  const watch = new PalaceWatch();
  const passage = palacePassage(watch);
  const follow = swimCamera(camera, passage);
  const swimmer = vec(entrance.x, sandLevel, entrance.z);
  const rescue = new RescueMission();
  const last = vec();
  const heading = vec();
  let bearing: number | undefined;
  let surfaceMask: number | undefined;
  let talking: Member | undefined;
  const previous = new T.PerspectiveCamera();
  let speaking = 0;
  let afloat = 1;
  let combat = 0;
  let hero: T.Group | undefined;

  function enter() {
    afloat = 1;
    combat = 0;
    depths?.realm.arena.reset();
    depths?.realm.mosaics.reset();
    swimmer.set(entrance.x, sandLevel + 1.85, entrance.z);
    watch.arrive(!!rescue.stage);
    passage.update(swimmer, 2);
    rescue.reset(rescue.stage);
    bearing = undefined;
  }

  function route(yaw: number) {
    const guide = depths && rescue.guide(swimmer, depths.realm.obstacles);
    if (!guide) {
      bearing = undefined;
      return;
    }
    heading.set(guide.x - swimmer.x, 0, guide.z - swimmer.z);
    const angle = Math.atan2(heading.x, -heading.z) + yaw;
    bearing = Math.atan2(Math.sin(angle), Math.cos(angle));
    return heading;
  }

  function swim(velocity: T.Vector3, dt: number, sprint: boolean) {
    if (!depths) {
      return 0;
    }
    last.copy(swimmer);
    passage.update(swimmer, dt);
    rescue.tick(dt, swimmer);
    if (rescue.battle) {
      const station = rescue.battle.station;
      swimmer.x = T.MathUtils.damp(swimmer.x, station.x, 11, dt);
      swimmer.z = T.MathUtils.damp(swimmer.z, station.z, 11, dt);
      velocity.setScalar(0);
    } else {
      swimmer.addScaledVector(velocity, dt);
      swimLimit(
        swimmer,
        last,
        depths.realm.obstacles,
        rescue.open,
        passage.doors,
      );
    }
    const caught = watch.tick(swimmer, dt);
    if (caught) {
      velocity.setScalar(0);
    }
    const travel = caught
      ? 0
      : Math.hypot(swimmer.x - last.x, swimmer.z - last.z);
    afloat = strokeBlend(
      afloat,
      !!rescue.battle || (sprint && travel > 0.001),
      dt,
    );
    // The battle cuts to a fixed camera. After combat glide back down
    // to the walking surface without counting the descent as a stride.
    combat = rescue.battle ? 1 : strokeBlend(combat, false, dt);
    swimmer.y = T.MathUtils.lerp(
      lakeFloor(swimmer) + 1.85 * afloat,
      swimLevel - 1.06,
      combat,
    );
    return travel;
  }

  function shoot(x: number, y: number, tip: T.Object3D) {
    if (rescue.battle && surfaceMask !== undefined) {
      return depths?.realm.arena.click(camera, x, y, tip);
    }
  }

  function talk(member: Member) {
    previous.copy(camera, false);
    talking = member;
    speaking = 0;
    if (hero) {
      hero.visible = false;
    }
  }

  function endTalk() {
    if (!talking) {
      return;
    }
    talking = undefined;
    camera.position.copy(previous.position);
    camera.quaternion.copy(previous.quaternion);
    camera.updateMatrixWorld();
    if (hero) {
      hero.visible = true;
    }
  }

  function animate(t: number) {
    if (!depths) {
      return;
    }
    seconds.value = t;
    depths.realm.animate(t, swimmer, talking);
    // The north tunnel is fully behind the lake fog from the entrance.
    depths.realm.cave.root.visible = swimmer.z < 18;
    if (depths.realm.cave.root.visible) {
      depths.realm.cave.update(t, rescue.opening);
    }
    depths.bubbles.update(t, hero?.position ?? swimmer);
  }

  function converse(t: number, dt: number) {
    if (!depths || !talking) {
      return;
    }
    speaking += dt;
    passage.update(swimmer, dt);
    animate(t);
    const mix = T.MathUtils.smootherstep(speaking, 0, 0.42);
    depths.realm.portrait(camera, talking, speaking);
    camera.position.lerp(previous.position, 1 - mix);
    camera.quaternion.slerp(previous.quaternion, 1 - mix);
    camera.updateMatrixWorld();
  }

  function opening(center?: Point) {
    if (center && !pool) {
      pool = createOpening(seconds);
      pool.traverse((part) => part.layers.set(1));
      scene.add(pool);
    }
    if (pool) {
      pool.visible = !!center;
      if (center) {
        pool.position.set(center.x, 0, center.z);
      }
    }
  }

  function surface() {
    if (surfaceMask !== undefined) {
      scene.fog = surfaceFog;
      camera.layers.mask = surfaceMask;
      surfaceMask = undefined;
    }
  }

  function reset() {
    if (surfaceMask !== undefined) {
      rescue.leave();
      bearing = undefined;
    }
    endTalk();
    surface();
    if (depths) {
      depths.root.visible = false;
      depths.veil.visible = false;
    }
  }

  function surfaceFrame(t: number, dive: Dive) {
    seconds.value = t;
    opening(dive.opening);
    reset();
  }

  function update(
    t: number,
    dt: number,
    dive: Dive,
    avatar: T.Group,
    yaw: number,
    tilt: number,
    range: number,
  ) {
    const depth = dive.amount;
    if (depth === 0) {
      surfaceFrame(t, dive);
      return;
    }
    if (!depths) {
      depths = createDepths(seconds, passage);
      hero = avatar;
      avatar.traverse((part) => part.layers.enable(underIce));
      scene.add(depths.root, depths.veil);
    }
    seconds.value = t;
    depths.veil.visible = true;
    depths.depth.value = depth;
    depths.crossing.value = Math.max(
      watch.veil,
      1 - T.MathUtils.smoothstep(Math.abs(depth - 0.5), 0.105, 0.44),
    );
    depths.root.visible = depth >= 0.5;
    if (depths.root.visible) {
      surfaceMask ??= camera.layers.mask;
      camera.layers.set(underIce);
      scene.fog = mist;
      avatar.position.copy(swimmer);
      avatar.position.y += afloat * 0.038 * Math.sin(t * 3);
      if (!rescue.battle) {
        follow(dt, swimmer, yaw, tilt, range);
      }
      depths.realm.arena.update(rescue, camera, t, dt);
      animate(t);
    } else {
      surface();
      camera.position.y -= depth * 2.7;
    }
    camera.updateMatrixWorld();
  }

  return {
    enter,
    cameraBlocked(eye: T.Vector3) {
      return reefCameraBlocked(eye, passage.doors);
    },
    swim,
    watch,
    get watchHint() {
      return watch.hint(swimmer);
    },
    get instrument() {
      if (surfaceMask === undefined) {
        return;
      }
      if (mosaicAt(swimmer) === "harp") {
        return "harp" as const;
      }
      if (Math.hypot(swimmer.x - organ.x, swimmer.z - organ.z) < 2.78) {
        return "organ" as const;
      }
    },
    rescue,
    route,
    shoot,
    retreat() {
      rescue.retreat(swimmer);
    },
    get bearing() {
      return rescue.battle || !rescue.tracking ? undefined : bearing;
    },
    get remaining() {
      return rescue.remaining(swimmer);
    },
    update,
    surfaceFrame,
    reset,
    opening,
    talk,
    endTalk,
    converse,
    get submerged() {
      return surfaceMask !== undefined;
    },
    get walking() {
      return surfaceMask !== undefined ? 1 - afloat : 0;
    },
    get mosaic() {
      if (surfaceMask !== undefined) {
        return mosaicAt(swimmer);
      }
    },
    get wingHint() {
      if (!wingInside(swimmer)) {
        return;
      }
      return wingMosaicAt(swimmer)?.title ?? "Встань на звезду на полу";
    },
    get performance() {
      return depths?.realm.mosaics.active;
    },
    enchant() {
      const spell = mosaicAt(swimmer);
      if (depths && spell && depths.realm.mosaics.active !== spell) {
        depths.realm.mosaics.play(spell);
        return spell;
      }
    },
    get nearby() {
      return surfaceMask !== undefined
        ? nearbyMember(swimmer, 3.35, depths?.realm.members, passage.doors)
        : undefined;
    },
    get speaker() {
      return surfaceMask !== undefined
        ? nearbyMember(swimmer, 8, depths?.realm.members, passage.doors)
        : undefined;
    },
    get talking() {
      return talking;
    },
    get location() {
      if (swimmer.z < gate) {
        return "Логово акулы";
      }
      return swimmer.z < -38
        ? "Крабий грот"
        : underwaterLocation(swimmer, depths?.realm.members);
    },
  };
}
