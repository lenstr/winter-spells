import { canopyShade } from "./estate/forestPlan";
import { sharePaintings } from "./canvas";
import { Lanterns } from "./lanterns";
import { lanternSight } from "./lanternSight";
import { sunLayer } from "./visibility";
import { enchantSky } from "./sky";
import { reflections } from "./mirrors";
import { warmup } from "./warmup";
import { contactPass, constellations } from "./atmosphere";
import * as T from "three";
import type { RenderItem } from "three/src/renderers/webgl/WebGLRenderLists.js";
import {
  inSchool,
  schoolRoom,
  schoolFloor,
  byFireflies,
} from "./academic/plan";
import { galleryAt, wingAt, wingRoom, northBridge } from "./castle/wingPlan";
import type { Door } from "./quarters";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { embeddedTexture, vec } from "./art";
import type { Season } from "./calendar";
import type { SchoolClock } from "./daylight";
import type { Place } from "./rules";
import { chambers, inCottage } from "./land";

const outdoorLight = {
  autumn: {
    haze: 0xae7798,
    density: 0.0132,
    flightDensity: 0.0076,
    key: 0xffd6a5,
    strength: 1.66,
    sky: 0xb6b8ff,
    bounce: 0xe99366,
    rim: 0xffa141,
    backlight: 1.78,
  },
  winter: {
    haze: 0x8075ca,
    density: 0.013,
    flightDensity: 0.0083,
    key: 0xabc4ff,
    strength: 1.54,
    sky: 0x849fff,
    bounce: 0x8266b5,
    rim: 0xffc28b,
    backlight: 0.98,
  },
  spring: {
    haze: 0xad96cf,
    density: 0.0126,
    flightDensity: 0.0073,
    key: 0xffe6da,
    strength: 1.88,
    sky: 0xa2c8ff,
    bounce: 0xffc2ae,
    rim: 0xffc89b,
    backlight: 1.26,
  },
  summer: {
    haze: 0x78a9e3,
    density: 0.011,
    flightDensity: 0.0065,
    key: 0xfff0cc,
    strength: 2.28,
    sky: 0xa9d9ff,
    bounce: 0xb6c786,
    rim: 0xffdd97,
    backlight: 1.16,
  },
};

// Preserve Three's opaque ordering at coplanar seams, even when cloth and
// rigid parts now keep their shader parameters in separate materials.
function opaqueOrder(a: RenderItem, b: RenderItem) {
  const first = a.material.userData.drawOrder ?? a.material.id;
  const second = b.material.userData.drawOrder ?? b.material.id;
  return (
    a.groupOrder - b.groupOrder ||
    a.renderOrder - b.renderOrder ||
    first - second ||
    a.materialVariant - b.materialVariant ||
    a.z - b.z ||
    a.id - b.id
  );
}

// Both the reflection and the main pass see the same pose. Update it once,
// including off-camera shadow casters, but skip whole hidden subtrees.
function updateVisible(node: T.Object3D, lanterns: Lanterns) {
  if (!node.visible) {
    return;
  }
  // Three selects LOD children later, independently for each camera.
  // SkinnedMesh.updateMatrixWorld also refreshes the inverse bind matrix.
  if (
    !node.children.length ||
    node instanceof T.SkinnedMesh ||
    node instanceof T.LOD
  ) {
    node.updateMatrixWorld(true);
    if (node instanceof T.LOD) {
      node.traverseVisible((child) => lanterns.visit(child));
    } else {
      lanterns.visit(node);
    }
    return;
  }
  node.updateWorldMatrix(false, false, true);
  lanterns.visit(node);
  for (const child of node.children) {
    updateVisible(child, lanterns);
  }
}

// PCF reads and filters the depth texture. WebGLRenderer also requires
// a colour attachment, but no pass samples it or needs the other channels.
function sunTarget(size: T.Vector2) {
  const { x, y } = size;
  const depth = new T.DepthTexture(x, y, T.UnsignedIntType);
  depth.compareFunction = T.LessEqualCompare;
  depth.minFilter = T.LinearFilter;
  depth.magFilter = T.LinearFilter;
  return new T.WebGLRenderTarget(x, y, {
    format: T.RedFormat,
    depthTexture: depth,
  });
}

export function createView(
  canvas: HTMLCanvasElement,
  schoolClock: SchoolClock,
) {
  const renderer = new T.WebGLRenderer({
    canvas,
    powerPreference: "high-performance",
    alpha: false,
  });
  sharePaintings(renderer.capabilities.maxTextureSize);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.setOpaqueSort(opaqueOrder);
  renderer.toneMappingExposure = 0.82;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene();
  scene.matrixWorldAutoUpdate = false;
  scene.background = new T.Color(0x413866);
  const camera = new T.PerspectiveCamera(53, 1, 0.065, 380);
  const hdr =
    renderer.extensions.has("EXT_color_buffer_float") ||
    renderer.extensions.has("EXT_color_buffer_half_float");
  const samples = Math.min(4, renderer.capabilities.maxSamples);
  const mirrors = reflections(renderer, scene, camera, hdr);
  function environmentMap() {
    if (!hdr) {
      return;
    }
    const room = new RoomEnvironment();
    const pmrem = new T.PMREMGenerator(renderer);
    const target = pmrem.fromScene(room, 0.04);
    pmrem.dispose();
    room.dispose();
    return target;
  }
  let environment = environmentMap();
  scene.environment = environment?.texture ?? null;
  scene.environmentIntensity = 0.58;
  // This texture lives only on the GPU. Three can recreate its storage
  // after a reset, but needs a new convolution to recover the lighting.
  canvas.addEventListener("webglcontextlost", () => {
    scene.environment = null;
    environment?.dispose();
  });
  canvas.addEventListener("webglcontextrestored", () => {
    environment = environmentMap();
    scene.environment = environment?.texture ?? null;
    renderer.shadowMap.needsUpdate = true;
  });

  const { texture: skyTexture, ready: skyReady } = embeddedTexture(
    SKY_TEXTURE,
    "#5b5399",
  );
  skyTexture.colorSpace = T.SRGBColorSpace;
  skyTexture.wrapS = T.MirroredRepeatWrapping;
  skyTexture.repeat.set(2, 1.9);
  skyTexture.offset.set(0.12, -0.805);
  const sky = new T.Mesh(
    new T.SphereGeometry(320, 84, 48),
    new T.MeshBasicMaterial({
      map: skyTexture,
      side: T.BackSide,
      fog: false,
      depthWrite: false,
    }),
  );
  const heavens = enchantSky(sky.material);
  const stars = constellations();
  scene.add(stars.points);
  sky.renderOrder = -2;
  scene.add(sky);
  const fill = new T.HemisphereLight(0xffedff, 0xd7b5dc, 1.26);
  const key = new T.DirectionalLight(0xffd0b1, 2.1);
  key.position.set(-19, 24, 7);
  key.target.position.set(0, 0, 1.5);
  key.castShadow = true;
  key.shadow.camera.layers.mask = camera.layers.mask;
  key.shadow.camera.layers.enable(sunLayer);
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, {
    left: -23,
    right: 23,
    bottom: -23,
    top: 23,
    near: 0.5,
    far: 65,
  });
  // Supplying our own target bypasses Three's first-frame camera setup.
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.map = sunTarget(key.shadow.mapSize);
  // Reflections reuse the last shadow pass. A first view over the lake
  // must populate the depth texture even with automatic updates paused.
  renderer.shadowMap.needsUpdate = true;
  key.shadow.normalBias = 0.021;
  key.shadow.bias = -0.00019;
  key.shadow.radius = 2.2;
  const rim = new T.DirectionalLight(0xffc28b, 1.59);
  rim.position.set(7, 3.2, -12);
  const sconces = Array.from(
    { length: 4 },
    () => new T.PointLight(0xff963a, 28, 12, 2),
  );
  scene.add(fill, key, key.target, rim, ...sconces);

  const fog = new T.FogExp2(0x756abe, 0.013);
  scene.fog = fog;
  const tone = new T.Color();
  const origin = vec();
  const destination = vec();
  const outsideLamps = [
    [-11, 3.8, 4, 43],
    [6.4, 4.6, 6.45, 8],
    [-5.7, 1.95, 9, 13],
    [5.7, 1.95, 9, 13],
  ];
  const assemblyLamps = [
    [-3.6, 4.2, 5.1, 13],
    [3.6, 4.2, 5.1, 13],
    [-4, 3.8, 11, 7],
    [4, 3.8, 11, 7],
  ];
  const wingLamps = [
    [-3.54, 1.18, -5.25, 10],
    [2.07, 5.94, -7.18, 26],
    [0, 2.93, -14.53, 23],
    [0, 7.13, -14.53, 23],
  ];
  const insideLamps = [
    [-4, 4, 0, 36],
    [4, 4, 0, 36],
    [0, 3, -2.1, 17],
    [0, 3, 6, 12],
  ];
  const firelight = [
    [-25.16, 1.56, 42, 4.2],
    [-24.75, 2.44, 44, 7.4],
    [-23.13, 3.98, 39.67, 11],
    [-21.39, 3.11, 42.71, 17],
  ];
  const millLamps = [
    [52.6, 3, -24.4, 12],
    [54.95, 2.1, -25.6, 5],
    [50.94, 2.45, -25.4, 5],
    [53, 2.52, -19.45, 7],
  ];
  const cottageLamps = [
    [-18.93, 2.77, 42.66, 13],
    [22, 3, 38, 27],
    [0, 4, 19, 25],
    [53, 3, -20, 32],
  ];
  let northernLights = 0;
  let season: Season = "winter";
  let daytime = 1;
  let shade = 0;
  const woodlandTint = new T.Color();
  const nightTint = new T.Color();
  function setSeason(next: Season) {
    season = next;
    heavens.setSeason(next);
  }
  function setLighting(
    kind: Place,
    pos: T.Vector3,
    dt: number,
    aurora = false,
    assembly = false,
    wing?: Door,
  ) {
    clock += dt;
    const outside = kind === "yard";
    const tower = kind === "bells";
    const dusk = schoolClock.darkness;
    const moonlight = outside ? dusk : dusk * 0.42;
    const hall = kind === "hall";
    const academic = hall && inSchool(pos);
    const classroom = academic ? schoolRoom(pos) : undefined;
    const workshop = academic ? wingRoom(pos) : undefined;
    const bridge = academic && galleryAt(pos);
    const hut = outside && pos.y < 3.19 && inCottage(pos);
    const away = pos.z > 19 || Math.abs(pos.x) > 36;
    const mix = dt >= 1 ? 1 : 1 - Math.exp(-dt * 2.83);
    const altitude = T.MathUtils.smoothstep(pos.y, 5, 39);
    const palette = aurora ? outdoorLight.winter : outdoorLight[season];
    daytime = T.MathUtils.lerp(daytime, tower ? 0 : 1, mix);
    northernLights = T.MathUtils.lerp(
      northernLights,
      aurora ? 1 : 0,
      dt >= 1 ? 1 : 1 - Math.exp(-dt * 1.55),
    );
    const cover = outside ? canopyShade(pos) : 0;
    shade = T.MathUtils.lerp(shade, cover, mix);
    function fade(
      color: T.Color,
      target: number,
      forest?: number,
      afterDark?: number,
    ) {
      tone.setHex(target);
      if (moonlight && afterDark !== undefined) {
        tone.lerp(nightTint.setHex(afterDark), moonlight);
      }
      if (cover && forest !== undefined) {
        tone.lerp(woodlandTint.setHex(forest), cover);
      }
      color.lerp(tone, mix);
    }
    fade(sky.material.color, tower ? 0x4a60b4 : 0xddd8ff);
    fade(
      fog.color,
      aurora ? 0x444e99 : outside ? palette.haze : tower ? 0x6358a6 : 0x8e72aa,
      0x405669,
      aurora ? 0x35467c : 0x273766,
    );
    const haze =
      outside || bridge
        ? T.MathUtils.lerp(
            palette.density - (away ? 0.0004 : 0),
            palette.flightDensity *
              (1 - 0.21 * T.MathUtils.smoothstep(pos.x, 80, 209)),
            altitude,
          )
        : 0.016;
    fog.density = T.MathUtils.lerp(
      fog.density,
      T.MathUtils.lerp(haze, 0.048, cover),
      mix,
    );
    if (outside) {
      if (pos.x > 400 || pos.z > 85) {
        origin.copy(pos);
      } else {
        origin.set(pos.x * 0.83, Math.min(pos.y, 8), pos.z * 0.83);
      }
    } else {
      const room = chambers[kind];
      origin.set(room.x, room.y, room.z);
    }
    if (wing) {
      const focus = wing.world(0, 8);
      origin.set(focus.x, focus.y, focus.z);
    }
    if (academic) {
      if (classroom) {
        origin.set(classroom.side * 17.6, classroom.y, classroom.z);
      } else {
        origin.copy(pos);
      }
    }
    if (key.target.position.distanceToSquared(origin) > 150 * 150) {
      key.target.position.copy(origin);
    }
    key.target.position.lerp(origin, mix);
    key.position.copy(key.target.position).add(destination.set(-19, 24, 7));
    const sunlight = T.MathUtils.lerp(
      palette.strength - 0.64 * northernLights,
      0.92,
      moonlight,
    );
    key.intensity = T.MathUtils.lerp(
      key.intensity,
      outside || bridge
        ? T.MathUtils.lerp(sunlight, 0.72, cover)
        : hall
          ? 0.43
          : 1.33,
      mix,
    );
    fade(
      key.color,
      outside ? palette.key : hall ? 0xffd8be : 0x9bacff,
      0xaacbfc,
      0x91b6ff,
    );
    fade(
      fill.color,
      outside && aurora ? 0x6399f9 : outside ? palette.sky : 0xbeb9f7,
      0x87a9d0,
      0x657ee3,
    );
    fade(
      fill.groundColor,
      outside ? palette.bounce : 0xd58370,
      0x514b63,
      0x705482,
    );
    fill.intensity = T.MathUtils.lerp(
      fill.intensity,
      (outside ? 0.72 : 0.95) + (hdr ? 0 : 0.94),
      mix,
    );
    fade(rim.color, outside ? palette.rim : 0xffc28b, 0x86cbd7, 0x8dafff);
    const backlight =
      (outside ? T.MathUtils.lerp(palette.backlight, 1.18, moonlight) : 0.63) +
      (hdr ? 0 : 0.42);
    rim.intensity = T.MathUtils.lerp(rim.intensity, backlight, mix);
    scene.environmentIntensity = T.MathUtils.lerp(
      scene.environmentIntensity,
      outside
        ? T.MathUtils.lerp(0.221 - 0.108 * moonlight, 0.086, cover)
        : 0.38 - 0.13 * dusk,
      mix,
    );
    const atMill = outside && Math.hypot(pos.x - 53, pos.z + 25) < 12;
    if (wing) {
      wingLamps[0][0] = -wing.layout.stairs * 3.54;
      wingLamps[0][2] = -wing.layout.hearth;
      wingLamps[1] = wing.layout.lantern;
    }
    const sources = wing
      ? wingLamps
      : assembly
        ? assemblyLamps
        : atMill
          ? millLamps
          : hut
            ? firelight
            : outside
              ? away
                ? cottageLamps
                : outsideLamps
              : insideLamps;
    sconces.forEach((lamp, i) => {
      if (Math.abs(pos.x - 600) < 12 && Math.abs(pos.z) < 4 && pos.y < 1) {
        lamp.position.set(
          i === 3 ? 600 : 594 + 6 * i,
          3.42,
          i === 3 ? -2 : 1.5,
        );
        lamp.intensity = i === 3 ? 8 : 16;
        lamp.color.set(0xffbf79);
        return;
      }
      const [x, y, z, strength] = sources[i];
      const extinguished =
        sources === outsideLamps && i >= 2 && lanterns.darkNear(x, z, 0.7);
      const power = extinguished ? 0 : strength;
      if (i === 1) {
        fade(lamp.color, classroom?.tint ?? wing?.layout.colour ?? 0xff963a);
      }
      destination.set(x, y, z);
      if (academic) {
        if (classroom) {
          destination.applyAxisAngle(T.Object3D.DEFAULT_UP, classroom.angle);
        }
        destination.add(origin);
      } else if (wing) {
        const lamp = wing.world(x, -z, y);
        destination.set(lamp.x, lamp.y, lamp.z);
      } else if (!outside) {
        destination
          .applyAxisAngle(T.Object3D.DEFAULT_UP, chambers[kind].angle)
          .add(origin);
      }
      // Keep the corridor lights near the sconces rather than letting
      // the centre light catch up with the player's head on a staircase.
      if (workshop) {
        const cornerX = workshop.width * (i % 2 === 0 ? -0.29 : 0.29);
        const cornerZ = workshop.depth * (i < 2 ? -0.28 : 0.28);
        destination.set(
          workshop.x + cornerX,
          workshop.y + 3.28,
          workshop.z + cornerZ,
        );
      } else if (academic && !classroom) {
        const across = wingAt(pos)
          ? !!bridge || Math.abs(pos.z - northBridge) < 2
          : Math.abs(pos.x) > 2.35;
        const lateral = (i % 2 === 0 ? -1 : 1) * 1.98;
        const advance = i < 2 ? -3.9 : 3.9;
        destination.set(
          pos.x + (across ? advance : lateral),
          0,
          pos.z + (across ? lateral : advance),
        );
        destination.y =
          (bridge ? schoolFloor(pos) : schoolFloor(destination)) + 3.7;
      }
      lamp.position.lerp(destination, academic ? Math.max(mix, 0.54) : mix);
      lamp.intensity = T.MathUtils.lerp(
        lamp.intensity,
        byFireflies(pos)
          ? 5
          : academic
            ? classroom
              ? i === 2
                ? 14
                : power * 0.76
              : 18
            : (hut || wing) && i === 0
              ? power *
                (1 +
                  0.14 * Math.sin(clock * 9.71) +
                  0.085 * Math.sin(clock * 13.4))
              : hall && !wing && i === 2
                ? 34
                : power,
        mix,
      );
    });
  }

  const buffer = new T.WebGLRenderTarget(1, 1, {
    depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType),
    type: hdr ? T.HalfFloatType : T.UnsignedByteType,
    samples,
  });
  // Only 3D geometry needs a multisampled colour and depth buffer. The
  // fullscreen passes read resolved textures and cover each pixel once.
  const post = new T.WebGLRenderTarget(1, 1, {
    type: buffer.texture.type,
    depthBuffer: false,
  });
  const contacts = contactPass(camera);
  const lanterns = new Lanterns(
    lanternSight(renderer, camera, buffer.depthTexture!),
  );
  contacts.uniforms.depthMap.value = buffer.depthTexture;
  const bloom = new UnrealBloomPass(new T.Vector2(1, 1), 0.245, 0.35, 1.19);
  // The first horizontal blur is the last reader of the bright image.
  // Its vertical pass can overwrite that same half-size HDR texture.
  bloom.renderTargetBright = bloom.renderTargetsVertical[0];
  const output = new OutputPass();
  output.renderToScreen = true;

  let scale = 1;
  function fit() {
    const w = innerWidth,
      h = innerHeight;
    const pixelRatio =
      Math.min(devicePixelRatio, 1.65, Math.sqrt(2850000 / (w * h))) * scale;
    const width = Math.round(w * pixelRatio),
      height = Math.round(h * pixelRatio);
    renderer.setSize(width, height, false);
    buffer.setSize(width, height);
    post.setSize(width, height);
    bloom.setSize(width, height);
    camera.aspect = w / h;
    const fitBells = T.MathUtils.radToDeg(2 * Math.atan(0.399 / camera.aspect));
    camera.fov =
      camera.aspect < 1.17 ? T.MathUtils.clamp(fitBells, 64, 96) : 56;
    camera.updateProjectionMatrix();
  }
  window.addEventListener("resize", fit);
  fit();
  function economy(on: boolean) {
    scale = on ? 0.72 : 1;
    buffer.samples = on ? 0 : samples;
    contacts.enabled = !on;
    key.castShadow = !on;
    fit();
  }
  let clock = 0;
  const frustum = new T.Frustum();
  const projection = new T.Matrix4();
  let cull: (frustum: T.Frustum, shadowCentre: T.Vector3) => void = () => {};
  function beforeDraw(prepare: typeof cull) {
    cull = prepare;
  }
  function draw() {
    camera.updateMatrixWorld();
    projection.multiplyMatrices(
      camera.projectionMatrix,
      camera.matrixWorldInverse,
    );
    frustum.setFromProjectionMatrix(projection);
    cull(frustum, key.target.position);
    const dusk = schoolClock.darkness;
    const daylight =
      season === "winter"
        ? 0
        : daytime * (1 - T.MathUtils.smoothstep(dusk, 0, 0.8));
    heavens.update(
      clock,
      northernLights,
      daylight,
      fog.color,
      camera.position.y,
      shade,
      dusk,
    );
    const starlight =
      Math.max(northernLights, 1 - daylight) *
      (1 - T.MathUtils.smoothstep(shade, 0.1, 0.4));
    stars.update(clock, camera, starlight);
    sky.position.copy(camera.position);
    lanterns.beginFrame();
    updateVisible(scene, lanterns);
    mirrors.draw(scale === 1, frustum);
    renderer.setRenderTarget(buffer);
    renderer.render(scene, camera);
    if (contacts.enabled) {
      contacts.render(renderer, post, buffer, 0, false);
      if (hdr) {
        bloom.render(renderer, buffer, post, 0, false);
      }
    }
    output.render(renderer, buffer, contacts.enabled ? post : buffer, 0, false);
  }
  function focus(metres: number, aperture = 1, portraitLight = true) {
    contacts.uniforms.focus.value = metres;
    contacts.uniforms.aperture.value = aperture;
    if (metres > 0 && portraitLight) {
      const fill = sconces[3];
      fill.position.copy(camera.position).add(destination.set(0, 0.43, 0));
      fill.intensity = 6.7;
    }
  }
  return {
    scene,
    lanterns,
    camera,
    renderer,
    mirrors,
    skyReady,
    draw,
    beforeDraw,
    shadowFrustum: key.shadow.getFrustum(),
    warm: warmup(renderer, scene, camera, buffer),
    setLighting,
    setSeason,
    economy,
    focus,
    supportsFocus: () => contacts.enabled,
  };
}
