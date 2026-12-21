import { lanternGlow } from "./lanterns";
import * as T from "three";
import {
  ball,
  block,
  cube,
  lantern,
  lightSprite,
  lit,
  masonry,
  paint,
  plane,
  randomSequence,
  rod,
  Scenery,
  shadow,
  star,
  starMap,
  tau,
  tintWindow,
} from "./art";
import type { House } from "./houses";
import { carpetBorder, dormitoryDecor } from "./dormitoryDecor";
import { createBroom } from "./broomArt";
import { broomCabinet } from "./quarters";
import { heroes } from "./rules";

const places = [-3, 0, 3];
const timber = new T.MeshStandardMaterial({
  color: 0x783822,
  roughness: 0.65,
  emissive: 0x170808,
});
const gold = new T.MeshStandardMaterial({
  color: 0xffbb4e,
  metalness: 0.51,
  roughness: 0.37,
  emissive: 0x451c04,
});
const linen = new T.MeshStandardMaterial({
  color: 0xffebcc,
  emissive: 0x201012,
});
const starlight = lit(0xffcb70, 1.93);
const walls = masonry(3.2, 1.44, 0xdebdab);
const endWall = masonry(4.05, 1.44, 0xdebdab);

function parquet() {
  const map = paint(768, (ctx) => {
    const random = randomSequence(427);
    ctx.fillStyle = "#32162a";
    ctx.fillRect(0, 0, 768, 768);
    for (let i = 0; i < 24; i++) {
      const offset = i % 2 ? -96 : 0;
      const y = i * 32;
      for (let x = offset; x < 768; x += 192) {
        ctx.fillStyle = ["#a46039", "#985439", "#7f432d", "#b36b42"][
          Math.floor(random() * 4)
        ];
        ctx.fillRect(x + 1, y + 1, 190, 30);
        for (let j = 0; j < 20; j++) {
          ctx.fillStyle = random() > 0.5 ? "#ffe09a1c" : "#3f10281f";
          ctx.fillRect(
            x + 1 + random() * 84,
            y + 1 + random() * 28,
            random() * 105,
            1,
          );
        }
      }
    }
  });
  return new T.MeshStandardMaterial({ map, roughness: 0.69 });
}
const floor = parquet();

function fabric(house: House, carpet = false) {
  const map = paint(512, (ctx) => {
    ctx.fillStyle = house.velvet;
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = "#ffe19c";
    ctx.lineWidth = 7;
    ctx.strokeRect(11, 11, 490, 490);
    ctx.lineWidth = 2;
    ctx.strokeRect(21, 21, 470, 470);
    ctx.setLineDash([6, 3]);
    ctx.strokeRect(29, 29, 454, 454);
    ctx.setLineDash([]);
    for (let i = 0; i < 10; i++) {
      for (let j = carpet ? 2 : 0; j < (carpet ? 8 : 10); j++) {
        ctx.save();
        ctx.translate(58 + i * 44, 58 + j * 44);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = (i + j) % 2 ? "#ffdb913a" : "#ffdb91a1";
        ctx.fillRect(-3, -3, 6, 6);
        ctx.restore();
      }
    }
    const crest = new Path2D(house.sign);
    function stamp(x: number, size: number, width: number) {
      ctx.save();
      ctx.translate(x, 256);
      ctx.scale(width, size);
      ctx.beginPath();
      ctx.arc(0, 0, 25, 0, tau);
      ctx.fillStyle = house.velvet;
      ctx.fill();
      ctx.lineWidth = 0.54;
      ctx.stroke();
      ctx.translate(-24, -24);
      ctx.fillStyle = "#ffdb8d";
      ctx.fill(crest);
      ctx.restore();
    }
    if (carpet) {
      carpetBorder(ctx, house);
      for (const x of [83, 256, 429]) {
        stamp(x, x === 256 ? 4.93 : 2.9, x === 256 ? 1.99 : 1.16);
      }
    } else {
      stamp(256, 5.9, 5.9);
    }
  });
  const mat = new T.MeshStandardMaterial({
    map,
    emissiveMap: map,
    emissive: 0x564144,
    roughness: 0.96,
  });
  mat.userData.fabric = true;
  return mat;
}

// Each faculty looks out on its own enchanted landscape, behind leaded glass.
function windowGlass(house: House) {
  const sky = paint(512, (ctx) => {
    const random = randomSequence(1724);
    const frame = new Path2D("M21 504V231Q21 70 256 6Q491 70 491 231V504Z");
    ctx.save();
    ctx.clip(frame);
    const glow = ctx.createLinearGradient(0, 14, 0, 464);
    glow.addColorStop(0, "#171744");
    glow.addColorStop(0.7, house.velvet);
    glow.addColorStop(1, "#" + house.tint.toString(16).padStart(6, "0"));
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = "#fff6c8";
    for (let i = 0; i < 78; i++) {
      ctx.beginPath();
      ctx.arc(512 * random(), 405 * random(), random() * 2.2, 0, tau);
      ctx.fill();
    }
    ctx.shadowColor = "#ffe06b";
    ctx.shadowBlur = 26;
    ctx.fillStyle = "#fff3bc";
    ctx.beginPath();
    ctx.arc(256, 212, 59, 0, tau);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = house.velvet;
    ctx.translate(208, 162);
    ctx.scale(2, 2);
    ctx.fill(new Path2D(house.sign));
    ctx.restore();
    ctx.save();
    ctx.clip(frame);
    ctx.strokeStyle = "#272033";
    ctx.fillStyle = "#272033";
    ctx.lineWidth = 5;
    if (house.id === "grove") {
      for (let i = 0; i < 14; i++) {
        const x = i * 41;
        const y = random() * 100 + 286;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - 42, 510);
        ctx.lineTo(x + 42, 510);
        ctx.fill();
      }
    } else if (house.id === "wing") {
      for (let i = 0; i < 5; i++) {
        const x = 64 + i * 90;
        const y = 320 + Math.sin(i * 3.8) * 29;
        ctx.beginPath();
        ctx.moveTo(x - 32, y);
        ctx.quadraticCurveTo(x, y + 3, x, y + 22);
        ctx.quadraticCurveTo(x, y + 5, x + 31, y - 4);
        ctx.stroke();
      }
    } else if (house.id === "tide") {
      for (let row = 0; row < 5; row++) {
        const y = 334 + row * 34;
        ctx.beginPath();
        for (let x = 0; x <= 512; x += 4) {
          ctx.lineTo(x, y + Math.sin(x * 0.047 + row) * 14);
        }
        ctx.stroke();
      }
    } else {
      ctx.beginPath();
      for (const [x, y] of [
        [48, 314],
        [171, 378],
        [244, 318],
        [318, 413],
        [440, 328],
      ]) {
        ctx.lineTo(x, y);
        ctx.fillRect(x - 9, y - 9, 18, 18);
      }
      ctx.strokeStyle = "#ffe9ad";
      ctx.stroke();
    }
    ctx.lineWidth = 8;
    ctx.strokeStyle = "#312034";
    for (const x of [126, 386]) {
      ctx.fillRect(x - 5, 0, 10, 512);
    }
    ctx.fillRect(0, 286, 512, 10);
    ctx.restore();
    ctx.strokeStyle = "#422536";
    ctx.lineWidth = 24;
    ctx.stroke(frame);
    ctx.strokeStyle = "#f1b85d";
    ctx.lineWidth = 6;
    ctx.stroke(frame);
  });
  return new T.MeshBasicMaterial({
    map: sky,
    color: new T.Color().setScalar(1.37),
    alphaTest: 0.48,
  });
}

function drape() {
  const curtain = new T.PlaneGeometry(1, 1, 24, 16);
  const position = curtain.getAttribute("position");
  for (let i = 0; i < position.count; i++) {
    const u = position.getX(i);
    const fall = 0.5 - position.getY(i);
    const pinch = Math.exp(-((fall - 0.61) ** 2) * 21);
    const width = 0.47 - 0.34 * pinch;
    position.setXYZ(
      i,
      u * width - (width - 0.13) * 0.46,
      2.67 - fall * 2.13 + Math.cos(7 * u) * 0.025,
      Math.cos(u * 29) * width * 0.175,
    );
  }
  curtain.computeVertexNormals();
  return curtain;
}
const curtain = drape();

function cupboardSign(house: House, arrow = false) {
  const map = paint(arrow ? 256 : 512, (ctx) => {
    if (arrow) {
      ctx.scale(0.5, 0.5);
    }
    ctx.fillStyle = house.velvet;
    ctx.fillRect(0, 0, 512, 512);
    ctx.scale(1, 4);
    ctx.strokeStyle = "#ffcf74";
    ctx.lineWidth = 5;
    ctx.strokeRect(6, 6, 500, 116);
    ctx.fillStyle = "#fff2ce";
    ctx.font = "700 88px Alegreya, Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("Мётлы", arrow ? 318 : 256, 90, arrow ? 337 : 305);
    if (arrow) {
      ctx.fill(new Path2D("M24 64 L80 23 V50 H130 V78 H80 V105Z"));
      return;
    }
    const crest = new Path2D(house.sign);
    ctx.fillStyle = "#ffdb87";
    for (const x of [51, 461]) {
      ctx.save();
      ctx.translate(x - 36, 28);
      ctx.scale(1.5, 1.5);
      ctx.fill(crest);
      ctx.restore();
    }
  });
  return new T.MeshBasicMaterial({ map });
}

function broomCupboard(
  root: T.Group,
  set: Scenery,
  house: House,
  cloth: T.Material,
) {
  const cabinet = new T.Group();
  cabinet.position.set(broomCabinet.x, 0, broomCabinet.localZ);
  cabinet.rotation.y = Math.PI / 2;
  cabinet.updateMatrix();
  root.add(cabinet);
  set.frame.copy(cabinet.matrix);
  const width = broomCabinet.halfWidth * 2;
  const depth = broomCabinet.halfDepth * 2;
  set.put(cube, timber, 0, 1.56, -0.31, width, 2.95, 0.12);
  set.put(cube, cloth, 0, 1.56, -0.24, width - 0.18, 2.8, 0.029);
  for (const y of [0.16, 3.04]) {
    set.put(block, timber, 0, y, 0, width, 0.21, depth);
    set.put(cube, gold, 0, y, 0.392, width - 0.06, 0.028, 0.019);
  }
  for (const side of [-1, 1]) {
    const x = side * 0.99;
    set.put(cube, timber, x, 1.58, 0, 0.15, 3.14, depth - 0.04);
    set.put(rod, gold, x, 1.586, 0.376, 0.025, 2.67, 0.025);
    for (const y of [0.34, 2.835]) {
      set.put(block, gold, x, y, 0.349, 0.176, 0.076, 0.122);
    }
    set.put(ball, timber, x, 0.073, 0.277, 0.091, 0.077, 0.091);
    set.put(star, starlight, x, 3.308, 0.291, 0.091);
  }
  set.put(block, timber, 0, 3.29, 0, width - 0.07, 0.52, 0.535);
  set.put(plane, cupboardSign(house), 0, 3.292, 0.275, 1.756, 0.439);
  set.put(block, gold, 0, 3.55, 0, width, 0.066, 0.57);
  for (const x of [-0.6, 0, 0.6]) {
    for (const y of [0.85, 2.366]) {
      set.put(rod, gold, x, y, -0.076, 0.028, 0.338, 0.028, Math.PI / 2);
      set.put(block, timber, x, y, 0.046, 0.346, 0.053, 0.134);
    }
    const broom = createBroom(house);
    broom.position.set(x, 1.813, 0.065);
    broom.rotation.x = Math.PI / 2;
    broom.scale.setScalar(0.835);
    cabinet.add(broom);
    const light = lightSprite(house.tint, 0.7, 0.45);
    light.position.set(x, 2.79, 0.297);
    cabinet.add(light);
  }
  set.frame.identity();
  const contact = shadow(3.42, 1.84, 0.77);
  contact.position.set(0, 0.018, 0.192);
  cabinet.add(contact);

  // From the doorway the wall on the left can be outside the camera.
  // Hang a small direction board in the gap between the canopies.
  set.put(rod, gold, -1.5, 2.85, -4.57, 0.023, 1.08, 0.023, 0, 0, Math.PI / 2);
  for (const x of [-1.8, -1.2]) {
    set.put(rod, gold, x, 2.24, -4.57, 0.011, 1.21, 0.011);
  }
  set.put(block, timber, -1.5, 1.65, -4.57, 0.974, 0.35, 0.085);
  set.put(plane, cupboardSign(house, true), -1.5, 1.65, -4.52, 0.924, 0.295);
}

function room(house: House) {
  const root = new T.Group();
  const set = new Scenery();
  const textile = fabric(house);
  const carpet = fabric(house, true);
  const windows = windowGlass(house);
  const cloth = new T.MeshStandardMaterial({
    color: house.velvet,
    emissive: house.velvet,
    emissiveIntensity: 0.21,
    roughness: 0.95,
    side: T.DoubleSide,
  });
  function placeBed(x: number) {
    const base = -5.95;
    set.put(plane, windows, x, 2.45, -7.588, 1.94, 2.58, 1);
    set.put(block, timber, x, 0.411, base, 1.95, 0.3, 2.81);
    set.put(block, timber, x, 0.873, -7.292, 1.913, 1.31, 0.1);
    set.put(block, cloth, x, 1.096, -7.216, 1.68, 0.732, 0.091);
    set.put(block, linen, x, 0.57, base, 1.864, 0.216, 2.551);
    set.put(block, cloth, x, 0.68, -5.631, 1.942, 0.178, 1.922);
    set.put(plane, textile, x, 0.771, -5.631, 1.792, 1.75, 1, -Math.PI / 2);
    set.put(block, linen, x, 0.772, -6.521, 1.847, 0.1, 0.265);
    set.put(block, timber, x, 0.472, -4.599, 1.94, 0.52, 0.099);
    set.put(cube, gold, x, 0.686, -4.535, 1.854, 0.034, 0.023);
    set.put(block, cloth, x, 0.46, -4.54, 1.702, 0.29, 0.038);
    set.put(cube, timber, x, 2.877, base, 1.992, 0.124, 2.79);
    set.put(cube, gold, x, 2.849, -4.55, 1.998, 0.029, 0.044);
    set.put(canopy, cloth, x, 2.622, -4.58);
    for (const side of [-1, 1]) {
      set.put(
        block,
        linen,
        x + side * 0.405,
        0.854,
        -6.893,
        0.742,
        0.242,
        0.534,
        0.26,
        side * 0.084,
        -side * 0.075,
      );
      set.put(
        ball,
        cloth,
        x + side * 0.304,
        0.928,
        -6.682,
        0.252,
        0.203,
        0.121,
        0.22,
        0,
        -side * 0.28,
      );
      set.put(star, gold, x + side * 0.304, 0.928, -6.559, 0.077);
      const post = x + 0.922 * side;
      for (const z of [-4.602, -7.285]) {
        set.put(rod, timber, post, 1.445, z, 0.058, 2.89, 0.058);
        for (const y of [0.107, 0.715, 2.802]) {
          set.put(rod, gold, post, y, z, 0.081, 0.057, 0.081);
        }
        set.put(ball, gold, post, 2.989, z, 0.083, 0.127, 0.083);
      }
      set.put(
        curtain,
        cloth,
        x + 0.877 * side,
        0,
        -4.603,
        1,
        1,
        1,
        0,
        side > 0 ? 0 : Math.PI,
      );
      set.put(rod, gold, x + 0.877 * side, 1.368, -4.604, 0.108, 0.094, 0.102);
    }
    for (let i = -1; i <= 1; i++) {
      set.put(star, gold, x + i * 0.483, 0.46, -4.511, i === 0 ? 0.121 : 0.067);
      set.put(
        star,
        starlight,
        x + i * 0.492,
        2.65,
        -4.522,
        i === 0 ? 0.128 : 0.061,
      );
    }
    const contact = shadow(3.43, 4.11, 0.87);
    contact.position.set(x, 0.013, base);
    root.add(contact);
  }

  const canopy = new T.PlaneGeometry(1.97, 0.42, 32, 8);
  const trim = canopy.getAttribute("position");
  for (let i = 0; i < trim.count; i++) {
    const u = trim.getX(i);
    const v = trim.getY(i);
    trim.setY(i, v - 0.134 * Math.cos(4.79 * u) * (0.5 - v));
    trim.setZ(i, Math.sin(20 * u) * 0.043);
  }
  canopy.computeVertexNormals();

  // Inner faces are the walking limits. Leave the threshold flush.
  set.put(plane, floor, 0, 0, -3.8, 9.6, 7.6, 1, -Math.PI / 2);
  set.put(plane, carpet, 0, 0.008, -2.61, 8.48, 3.37, 1, -Math.PI / 2);
  set.put(plane, cloth, 0, 4, -3.8, 9.6, 7.6, 1, Math.PI / 2);
  set.put(cube, endWall, 0, 2, -7.65, 9.8, 4, 0.1);
  set.put(cube, timber, 0, 3.6, 0.05, 2.4, 0.8, 0.1);
  set.put(cube, timber, 0, 0.41, -7.538, 9.6, 0.82, 0.124);
  set.put(cube, gold, 0, 0.838, -7.536, 9.6, 0.036, 0.15);
  for (const side of [-1, 1]) {
    set.put(cube, walls, 4.85 * side, 2, -3.8, 0.1, 4, 7.6);
    set.put(cube, walls, side * 3, 2, 0.05, 3.6, 4, 0.1);
    set.put(cube, timber, side * 1.286, 1.609, -0.057, 0.172, 3.218, 0.114);
    set.put(cube, gold, side * 1.26, 1.597, -0.12, 0.024, 3.194, 0.022);
    set.put(cube, timber, side * 4.746, 0.417, -3.8, 0.108, 0.834, 7.6);
    set.put(cube, gold, side * 4.741, 0.847, -3.8, 0.144, 0.036, 7.6);
    // The first bay on the left holds the open cabinet instead of glass.
    for (const z of side < 0 ? [-4.06] : [-1.76, -4.06]) {
      set.put(
        plane,
        windows,
        4.785 * side,
        2.24,
        z,
        1.772,
        2.54,
        1,
        0,
        (-side * Math.PI) / 2,
      );
      set.put(cube, timber, side * 4.658, 0.946, z, 0.284, 0.143, 1.916);
    }
    for (const z of [-0.48, -2.91, -5.284, -7.4]) {
      set.put(cube, timber, 4.713 * side, 2, z, 0.174, 4, 0.211);
      set.put(cube, gold, 4.713 * side, 3.668, z, 0.23, 0.07, 0.27);
    }
  }
  for (const z of [-0.48, -2.91, -5.284, -7.4]) {
    set.put(cube, timber, 0, 3.905, z, 9.6, 0.19, 0.211);
    set.put(cube, gold, 0, 3.804, z, 9.6, 0.021, 0.046);
  }
  set.put(cube, timber, 0, 3.315, -0.08, 2.74, 0.23, 0.16);
  set.put(star, gold, 0, 3.427, -0.177, 0.208);
  for (const x of [-4.37, -1.5, 1.5, 4.37]) {
    const z = -5.32;
    set.put(rod, gold, x, 3.396, z, 0.015, 0.891, 0.015);
    lantern(set, x, 2.71, z, 0.69);
    const glow = lightSprite(0xff933e, 1.56, 0.59);
    glow.position.set(x, 2.71, z + 0.07);
    lanternGlow(glow, new T.Vector3(0, 0, -0.07 / glow.scale.z));
    root.add(glow);
  }

  const crystal = lit(house.tint, 1.77);
  for (const x of [-1.5, 1.5]) {
    const z = -5.74;
    set.put(block, timber, x, 0.349, z, 0.683, 0.664, 0.64);
    set.put(block, timber, x, 0.69, z, 0.758, 0.091, 0.703);
    for (const y of [0.194, 0.472]) {
      set.put(block, cloth, x, y, z + 0.316, 0.546, 0.196, 0.047);
      set.put(ball, gold, x, y, z + 0.36, 0.039);
    }
    set.put(rod, gold, x, 0.765, z, 0.133, 0.069, 0.133);
    set.put(ball, crystal, x, 0.893, z, 0.142);
    const aura = lightSprite(house.tint, 0.861, 0.455);
    aura.position.set(x, 0.893, z + 0.131);
    root.add(aura);
  }
  dormitoryDecor(
    set,
    house,
    { gold, cloth, linen, glow: starlight, crystal },
    places,
  );
  places.forEach(placeBed);
  broomCupboard(root, set, house, cloth);
  set.bake(root);
  return { root, windows };
}

function nameplate(house: House) {
  const panel = new T.Group();
  const map = paint(384, () => {});
  const material = new T.MeshBasicMaterial({ map, alphaTest: 0.4 });
  const board = new T.Mesh(plane, material);
  board.scale.set(1.405, 0.453, 1);
  panel.add(board);
  const gleam = lightSprite(house.tint, 2.1, 0.59);
  gleam.position.z = -0.047;
  panel.add(gleam);

  const sparks = new T.BufferGeometry();
  const count = 21;
  const points = new T.BufferAttribute(new Float32Array(count * 3), 3);
  sparks.setAttribute("position", points);
  sparks.boundingSphere = new T.Sphere(new T.Vector3(0, -0.75, -0.85), 2.3);
  const light = new T.PointsMaterial({
    map: starMap,
    blending: T.AdditiveBlending,
    transparent: true,
    depthWrite: false,
    color: new T.Color(house.tint).multiplyScalar(3.21),
    size: 0.124,
  });
  panel.add(new T.Points(sparks, light));

  let shown: string | undefined;
  function label(name: string) {
    const pen = map.image.getContext("2d")!;
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.clearRect(0, 0, 384, 384);
    pen.scale(1, 3);
    const frame = new Path2D("M9 64L43 9H341L375 64L341 119H43Z");
    pen.fillStyle = house.velvet;
    pen.fill(frame);
    pen.strokeStyle = "#ffcc72";
    pen.lineWidth = 7;
    pen.stroke(frame);
    pen.fillStyle = "#fff2cb";
    pen.font = "700 74px Alegreya, Georgia, serif";
    pen.textAlign = "center";
    const letters = Array.from(name);
    const shortName =
      letters.length > 12 ? letters.slice(0, 11).join("") + "…" : name;
    pen.fillText(shortName, 192, 86, 217);
    for (const x of [51, 333]) {
      pen.beginPath();
      pen.moveTo(x, 43);
      pen.lineTo(x + 10, 64);
      pen.lineTo(x, 85);
      pen.lineTo(x - 10, 64);
      pen.fill();
    }
    map.needsUpdate = true;
    shown = name;
  }
  function update(time: number, hero: number, bed?: number) {
    if (bed === undefined || places[bed] === undefined) {
      panel.visible = false;
      return;
    }
    panel.visible = true;
    const name = heroes[hero];
    if (name !== shown) {
      label(name);
    }
    const level = hero === 1 ? 4.2 : 0;
    panel.position.set(
      places[bed],
      level + 2.01 + Math.sin(time * 1.78) * 0.043,
      -4.464,
    );
    gleam.material.opacity = 0.46 + Math.sin(3.62 * time) * 0.123;
    for (let i = 0; i < count; i++) {
      const a = i * 2.67 + time * 0.82;
      const progress = (time * 0.289 + i * 0.381) % 1;
      points.setXYZ(
        i,
        0.735 * Math.sin(a),
        -1.23 + 1.54 * progress,
        -0.738 + 0.791 * Math.cos(a),
      );
    }
    points.needsUpdate = true;
  }
  panel.visible = false;
  return { panel, update };
}

export function bedchambers(house: House) {
  const root = new T.Group();
  root.name = "Спальни · " + house.name;
  const { root: lower, windows } = room(house);
  const upper = lower.clone();
  upper.position.y = 4.2;
  const plate = nameplate(house);
  root.add(lower, upper, plate.panel);
  return {
    root,
    update(time: number, darkness: number, hero: number, bed?: number) {
      tintWindow(windows, darkness, 1.37);
      plate.update(time, hero, bed);
    },
  };
}
