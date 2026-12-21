import * as T from "three";
import { mist, plane, randomSequence, Scenery, tau } from "../art";
import { cottageSites } from "./cottagePlan";
import type { Obstacle } from "./kingdomPlan";
import { wingRear, shoreWall, wingFront } from "./wingPlan";
import { seabed } from "./lakeFloor";
import {
  kelp,
  limestone,
  organPipes,
  scallop,
  seaStar,
  staghorn,
  strataMap,
} from "./reefArt";

export function reefFinish(time: T.IUniform<number>, flexible = false) {
  const drift = flexible
    ? `
    transformed.x += 0.124 * sin(current + 3.2 * position.y) * position.y;
    transformed.z += 0.066 * cos(current * 1.2 + position.y) * position.y;
  `
    : "";
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.79,
    side: T.DoubleSide,
  });
  material.customProgramCacheKey = () => (flexible ? "kelp" : "reef");
  material.onBeforeCompile = (shader) => {
    shader.uniforms.seconds = time;
    // Sample the moving light once per vertex. Kelp shares the same current,
    // but displacement falls to zero where each frond attaches to the rock.
    shader.vertexShader =
      "uniform float seconds;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
        #include <begin_vertex>
        vec3 p = (instanceMatrix * vec4(position, 1.)).xyz;
        #ifdef USE_MAP
          vMapUv = vec2(p.x + p.z * 0.76, p.y + p.z * 0.21) * 0.21;
        #endif
        float current = seconds * 0.87 + dot(p.xz, vec2(0.52, 0.38));
        float band = sin(current + p.y) + cos(p.x * 2.71 - p.z * 1.89 - current);
        vColor.rgb *= 0.84 + 0.62 / (1. + 19. * band * band);
        ${drift}
      `,
      );
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `
        outgoingLight += diffuseColor.rgb * 0.42;
        #include <opaque_fragment>
      `,
    );
  };
  return material;
}

export function coralReef() {
  const root = new T.Group();
  root.name = "Сады жемчужных арок";
  const layout = new Scenery();
  const random = randomSequence(62904);
  const time = { value: 0 };
  const nacre = reefFinish(time);
  const streamers = reefFinish(time, true);
  const slate = reefFinish(time);
  slate.map = strataMap();
  slate.side = T.FrontSide;
  const contact = new T.MeshBasicMaterial({
    map: mist,
    color: 0x071832,
    transparent: true,
    opacity: 0.71,
    depthWrite: false,
  });
  const highlights = new T.MeshStandardMaterial({
    roughness: 0.17,
    metalness: 0.16,
    emissive: 0xb9a4ff,
    emissiveIntensity: 0.17,
  });
  const glints: number[] = [];
  const rocks: Obstacle[] = [];

  function species(
    geometry: T.BufferGeometry,
    material = nacre,
    brightness = 1,
  ) {
    return function place(
      colour: number,
      x: number,
      y: number,
      z: number,
      width: number,
      height = width,
      depth = width,
      yaw = 0,
      pitch = 0,
    ) {
      const tint = new T.Color(colour).multiplyScalar(brightness);
      layout.put(
        geometry,
        { material, tint },
        x,
        y,
        z,
        width,
        height,
        depth,
        pitch,
        yaw,
      );
    };
  }
  const rock = species(limestone(), slate);
  const star = species(seaStar());
  const fan = species(staghorn());
  const pipes = species(organPipes());
  const algae = species(kelp(), streamers);
  const lip = species(scallop());
  const pearl = species(new T.SphereGeometry(1, 9, 5), highlights, 4.12);
  const palettes = [
    { coral: 0xff493d, sponge: 0xffb52c, leaves: 0x26dfb2 },
    { coral: 0xff4599, sponge: 0xa868ff, leaves: 0x36cceb },
    { coral: 0xff922c, sponge: 0xe83487, leaves: 0x216c97 },
    { coral: 0xd573ff, sponge: 0xff7240, leaves: 0x4ab571 },
  ];

  function bed(x: number, z: number, size: number) {
    layout.put(
      plane,
      contact,
      x,
      seabed + 0.042,
      z,
      size,
      size,
      1,
      -Math.PI / 2,
    );
  }

  function starfish(x: number, z: number, size: number, hue: number) {
    bed(x, z, size * 2.36);
    star(hue, x, seabed + 0.031, z, size, size, size, x + z);
  }

  function garden(
    x: number,
    z: number,
    size: number,
    yaw: number,
    index: number,
  ) {
    // Only the stone core is solid. Leave the trailing kelp and the
    // little pebbles at its edge passable on foot.
    rocks.push({ x, z, radius: size * 0.62 });
    bed(x, z, size * 4.65);
    layout.frame.makeRotationY(yaw).setPosition(x, seabed, z);
    const palette = palettes[index % palettes.length];
    const high = size * (0.28 + random() * 0.17);
    rock(0x356089, 0, -0.07, 0, size, high, size * 0.82, random() * tau);
    fan(
      palette.coral,
      -0.28 * size,
      high * 0.51,
      0,
      size * 0.93,
      size,
      size,
      random() - 0.5,
    );
    pipes(palette.sponge, 0.34 * size, high * 0.64, 0.27 * size, size * 0.55);
    for (let i = 0; i < 4; i++) {
      const a = i * 1.21 + 0.42;
      const r = (0.81 + random() * 0.27) * size;
      const dx = Math.sin(a) * r;
      const dz = Math.cos(a) * r;
      const s = size * (0.22 + random() * 0.21);
      rock(i % 2 ? 0x428d97 : 0x545e9b, dx, -0.02, dz, s, s * 0.79, s, a);
      if (i !== 0) {
        const height = size * (i === 2 ? 1.47 : 0.38 + random() * 0.4);
        algae(palette.leaves, dx, s * 0.53, dz, s * 2.45, height, s * 2.45, a);
      }
    }
    layout.frame.identity();
  }

  function oyster(
    x: number,
    z: number,
    size: number,
    yaw: number,
    colour: number,
  ) {
    rocks.push({
      x: x + Math.sin(yaw) * size * 0.4,
      z: z + Math.cos(yaw) * size * 0.4,
      radius: size * 0.71,
    });
    const hinge = seabed + size * 0.39;
    layout.frame.makeRotationY(yaw).setPosition(x, 0, z);
    bed(0, size * 0.45, size * 3.24);
    rock(0x405688, 0, seabed, size * 0.4, size * 1.04, size * 0.44, size, 0.28);
    lip(colour, 0, hinge, 0, size);
    lip(colour, 0, hinge, 0, size, size, size, 0, -1.12);
    const y = hinge + size * 0.36;
    pearl(0xffdfae, 0, y, size * 0.61, size * 0.24);
    const center = new T.Vector3(0, y + size * 0.14, size * 0.76).applyMatrix4(
      layout.frame,
    );
    glints.push(center.x, center.y, center.z);
    layout.frame.identity();
  }

  // The two overhangs rise from beyond the swimming boundary. Only their
  // crowns reach into the basin, above the camera and the swimmer's head.
  function arch(x: number, z: number, colour: number) {
    const angle = Math.atan2(x, z);
    layout.frame.makeRotationY(angle).setPosition(x, 0, z);
    for (const sign of [-1, 1]) {
      rock(0x396b98, sign * 8.6, -6.3, 9.1, 3.7, 7.3, 3.2);
      rock(0x5092b1, sign * 7.7, -2.04, 8.9, 3.7, 3.59, 3.06);
      for (let i = 0; i < 4; i++) {
        const dx = (6.24 + i * 0.5) * sign;
        const y = -1.35 - i * 1.68;
        rock(0x588099, dx, y, 7.6, 2.2, 1.46, 1.69);
        pearl(colour, dx, y, 6.28, 0.31, 0.39);
        pearl(colour, dx + sign * 0.25, y - 0.76, 6.32, 0.12, 0.18);
      }
    }
    for (let i = -8; i <= 8; i++) {
      const a = (i * Math.PI) / 16;
      const dx = 8.6 * Math.sin(a);
      const dz = 9.8 * (1 - Math.cos(a));
      const height = 0.83 + random() * 0.31;
      rock(0x628daf, dx, -0.16, dz, 2.31, height, 2.26, -a);
      for (let j = 0; j < 3; j++) {
        const t = a + j * 0.061;
        const radius = j === 0 ? 0.25 : 0.105;
        pearl(
          colour,
          7.81 * Math.sin(t),
          -1.19,
          9.8 - 8.96 * Math.cos(t),
          radius,
        );
      }
    }
    layout.frame.identity();
    const scheme = x < 0 ? 2 : 1;
    for (const sign of [-1, 1]) {
      const dx = sign * 4.62 * Math.cos(angle);
      const dz = -sign * 4.62 * Math.sin(angle);
      garden(x + dx, z + dz, 2.44, angle + 2.61, scheme);
    }
    oyster(x, z, 2.43, angle + Math.PI, colour);
    starfish(
      x - 3.2 * Math.sin(angle),
      z - 3.2 * Math.cos(angle),
      0.64,
      colour,
    );
  }

  // Discontinuous limestone shelves, backed by a more distant row of spires.
  for (let i = 0; i < 58; i++) {
    const angle = (tau * i) / 58;
    const x = Math.sin(angle);
    const z = Math.cos(angle);
    if (z < 0 && Math.abs(x) < 0.3) {
      continue;
    }
    const h = 5.5 + random() * 4.8;
    const width = 2.2 + random() * 2.14;
    const radius = 48.5 + 2.35 * Math.sin(i * 5.4) ** 2;
    rock(
      0x335991,
      x * radius,
      -6.7,
      z * radius,
      width,
      h,
      3.15,
      angle + 0.31 * Math.cos(i),
    );
    rock(0x274275, x * 55, -4.7, z * 55, 6, 8.2, 5.1, angle + 1.41);
    const size = 1.44 + random() * 1.77;
    const shelf = 43.46 + Math.sin(i * 4.7) * 1.25;
    rock(0x387a93, x * shelf, seabed, z * shelf, 3.61, size, 3.72, angle + i);
    if (i % 5 === 0) {
      continue;
    }
    const archSide = Math.abs(x * 15 + z * 34) < 11;
    const colour = palettes[archSide ? (x < 0 ? 2 : 1) : i % palettes.length];
    const plant = i % 3 === 0 ? fan : algae;
    plant(
      i % 3 === 0 ? colour.coral : colour.leaves,
      x * shelf,
      seabed + size * 0.79,
      z * shelf,
      2.37 + 1.5 * random(),
      4.52 - size * 0.79,
      2.92,
      angle + random() - 0.5,
    );
  }
  arch(-34, 15, 0xffb23a);
  arch(34, -15, 0xff6fa4);

  // Frame the first glimpse of the gates, keeping the central lane clear.
  for (const [index, [x, z, size, yaw]] of [
    [-6.6, 18, 2.25, 0.51],
    [6.8, 17.6, 2.18, -0.41],
    [-7.58, 11.6, 1.37, 1.4],
    [7.6, 11.5, 1.34, -0.7],
    [-8, 31.7, 2.31, 0.78],
    [8.3, 31.4, 2.51, -0.47],
  ].entries()) {
    garden(x, z, size, yaw, index);
  }
  oyster(-4.83, 20.25, 1.32, 0.51, 0xff9f85);
  oyster(7.43, 13.8, 1.91, -0.52, 0xb69bff);
  starfish(5.74, 15.9, 0.68, 0xff7432);
  starfish(-5.91, 14.4, 0.61, 0xff7a88);
  starfish(-10.8, 23.94, 0.44, 0xff8561);
  starfish(3.21, 21.21, 0.36, 0xffa43e);
  starfish(-2.87, 16.8, 0.4, 0xff657e);
  starfish(12.94, 23.39, 0.52, 0xfe5897);
  function clearWater(x: number, z: number) {
    return (
      (z < -25 && Math.abs(x) < 7) ||
      (z >= wingRear - 3.4 &&
        z <= wingFront + 4 &&
        Math.abs(x) < shoreWall + 3.5) ||
      (z > 11 && z < 28 && Math.abs(x) < 19) ||
      cottageSites.some(
        (site) => Math.hypot(site.x - x, site.z - z) < site.radius + 3.25,
      )
    );
  }
  for (let i = 0; i < 47; i++) {
    const r = 17 + (i % 3) * 10.2 + random() * 3;
    const a = i * 2.4;
    const x = Math.sin(a) * r;
    const z = Math.cos(a) * r;
    if (
      (Math.abs(x) < 11 && z > 0) ||
      clearWater(x, z) ||
      Math.hypot(Math.abs(x) - 34, z + Math.sign(x) * 15) < 8
    ) {
      continue;
    }
    garden(x, z, 1.21 + random() * 1.34, a + Math.PI + random() - 0.5, i);
    if (i % 7 === 0 && r > 20 && !clearWater(x * 0.8, z * 0.8)) {
      oyster(x * 0.8, z * 0.8, 1.67, a + Math.PI, 0xff919c);
    } else if (!clearWater(x * 0.85, z * 0.85)) {
      starfish(
        x * 0.85,
        z * 0.85,
        0.52 + 0.14 * Math.sin(i),
        i % 2 ? 0xff8440 : 0xff6981,
      );
    }
  }
  layout.bake(root);
  for (const mesh of root.children) {
    mesh.castShadow = false;
    mesh.receiveShadow = false;
  }

  const halos = new T.BufferGeometry();
  halos.setAttribute("position", new T.Float32BufferAttribute(glints, 3));
  const gleam = new T.PointsMaterial({
    color: 0xffe7af,
    size: 3.5,
    map: mist,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  root.add(new T.Points(halos, gleam));
  function update(t: number) {
    time.value = t;
    gleam.opacity = 0.69 + 0.17 * Math.sin(t * 1.21);
  }
  return { root, rocks, update };
}
