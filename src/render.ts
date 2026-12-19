import * as T from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { mist, randomSequence } from "./art";

export function createView(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({
    canvas,
    powerPreference: "high-performance",
    alpha: false,
  });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.78;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene();
  scene.background = new T.Color(0x413866);
  const camera = new T.PerspectiveCamera(53, 1, 0.065, 250);
  const env = new RoomEnvironment();
  const pmrem = new T.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(env, 0.04).texture;
  scene.environmentIntensity = 0.58;
  pmrem.dispose();
  env.dispose();

  const skyTexture = new T.TextureLoader().load(SKY_TEXTURE);
  skyTexture.colorSpace = T.SRGBColorSpace;
  skyTexture.wrapS = T.MirroredRepeatWrapping;
  skyTexture.repeat.set(2, 1.9);
  skyTexture.offset.set(0.12, -0.805);
  const sky = new T.Mesh(
    new T.SphereGeometry(160, 84, 48),
    new T.MeshBasicMaterial({
      map: skyTexture,
      side: T.BackSide,
      fog: false,
      depthWrite: false,
    }),
  );
  sky.renderOrder = -2;
  scene.add(sky);
  const fill = new T.HemisphereLight(0xffedff, 0xd7b5dc, 1.26);
  const key = new T.DirectionalLight(0xffd0b1, 2.1);
  key.position.set(-19, 24, 7);
  key.target.position.set(0, 0, 1.5);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, {
    left: -23,
    right: 23,
    bottom: -23,
    top: 23,
    near: 0.5,
    far: 65,
  });
  key.shadow.normalBias = 0.021;
  key.shadow.bias = -0.00019;
  key.shadow.radius = 2.2;
  const rim = new T.DirectionalLight(0xb7d4ff, 1.59);
  rim.position.set(6, 5, -12);
  const sconces = Array.from(
    { length: 4 },
    () => new T.PointLight(0xff963a, 28, 12, 2),
  );
  scene.add(fill, key, key.target, rim, ...sconces);

  function setLighting(kind: string) {
    const outdoors = kind === "yard";
    const night = kind === "bells";
    const hall = kind === "hall";
    sky.material.color.setHex(night ? 0x7584cf : 0xffffff);
    sky.visible = !hall;
    scene.fog = new T.FogExp2(
      outdoors ? 0x6860b6 : night ? 0x555183 : 0x9a80ac,
      outdoors ? 0.014 : 0.019,
    );
    key.position.set(outdoors ? -19 : 9, 24, outdoors ? 7 : -18);
    key.intensity = outdoors ? 1.67 : hall ? 0.62 : 1.55;
    key.color.setHex(outdoors ? 0xffc7a2 : hall ? 0xffd8be : 0xbcbcff);
    fill.color.setHex(outdoors ? 0x99b4ff : 0xd9d3ff);
    fill.groundColor.setHex(outdoors ? 0xae93d4 : 0xd8989b);
    fill.intensity = outdoors ? 0.97 : 1.13;
    rim.intensity = outdoors ? 1.22 : 0.75;
    scene.environmentIntensity = outdoors ? 0.32 : 0.48;
    const lamps = outdoors
      ? [
          [-11, 3.8, 4, 43],
          [6.4, 4.6, 6.45, 8],
          [-5.7, 1.95, 9, 13],
          [5.7, 1.95, 9, 13],
        ]
      : [
          [-4, 4, 0, 32],
          [4, 4, 0, 32],
          [0, 3, -2.1, hall ? 34 : 15],
          [0, 3, 6, 12],
        ];
    sconces.forEach((lamp, i) => {
      const [x, y, z, power] = lamps[i];
      lamp.position.set(x, y, z);
      lamp.intensity = power;
    });
  }

  const buffer = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    samples: 4,
  });
  const composer = new EffectComposer(renderer, buffer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new T.Vector2(1, 1), 0.17, 0.17, 1.58);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  let scale = 1;
  function fit() {
    const w = innerWidth,
      h = innerHeight;
    const pixelRatio =
      Math.min(devicePixelRatio, 1.65, Math.sqrt(2850000 / (w * h))) * scale;
    const width = Math.round(w * pixelRatio),
      height = Math.round(h * pixelRatio);
    renderer.setSize(width, height, false);
    composer.setSize(width, height);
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
    buffer.samples = composer.renderTarget2.samples = on ? 0 : 4;
    bloom.enabled = !on;
    key.castShadow = !on;
    fit();
  }
  function draw() {
    sky.position.copy(camera.position);
    composer.render();
  }
  return { scene, camera, renderer, draw, setLighting, economy };
}

export function snowfall() {
  const random = randomSequence(891);
  const count = 3900;
  const vertices = new Float32Array(count * 3);
  const geom = new T.BufferGeometry();
  const positions = new T.BufferAttribute(vertices, 3);
  geom.setAttribute("position", positions);
  for (let i = 0; i < count; i++) {
    positions.setXYZ(
      i,
      random() * 52 - 26,
      random() * 24 - 1,
      random() * 50 - 25,
    );
  }
  const flakes = new T.Points(
    geom,
    new T.PointsMaterial({
      size: 0.119,
      color: 0xfffaff,
      map: mist,
      transparent: true,
      opacity: 0.94,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  flakes.frustumCulled = false;
  function update(dt: number, t: number) {
    for (let i = 0; i < count; i++) {
      const y = positions.getY(i) - dt * (0.46 + (i % 9) * 0.082);
      const x = positions.getX(i) + dt * (0.22 + 0.29 * Math.sin(t * 0.86 + i));
      positions.setX(i, x > 26 ? x - 52 : x);
      positions.setY(i, y < -0.1 ? y + 24 : y);
    }
    positions.needsUpdate = true;
    flakes.position.z = Math.sin(t * 0.2) * 1.47;
  }
  return { flakes, update };
}
