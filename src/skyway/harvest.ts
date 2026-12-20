import * as T from "three";
import type { Season } from "../calendar";
import {
  bake,
  block,
  group,
  mesh,
  painting,
  rng,
  turn,
} from "../rooms/workshop";

// The stalks wrap around the sides of each bale. Its two cut ends share
// the spiral in the upper half of the same small texture.
function hayRoll() {
  const rand = rng(9182);
  const map = painting(
    512,
    512,
    (ctx) => {
      ctx.fillStyle = "#d99038";
      ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 2350; i++) {
        const x = rand() * 512;
        const y = 256 + rand() * 256;
        ctx.fillStyle = i % 2 ? "#7330165c" : "#ffefa585";
        ctx.fillRect(x, y, 5 + rand() * 43, 0.6 + rand() * 1.8);
      }
      for (const y of [302, 465]) {
        ctx.fillStyle = "#62331c";
        ctx.fillRect(0, y - 6, 512, 12);
        ctx.fillStyle = "#9c5224";
        ctx.fillRect(0, y - 4, 512, 7);
        ctx.fillStyle = "#e9944c";
        ctx.fillRect(0, y - 4, 512, 2);
      }
      ctx.translate(256, 128);
      for (let i = 0; i < 1750; i++) {
        const r = 1 + 124 * Math.sqrt(rand());
        const a = rand() * turn;
        ctx.lineWidth = 0.8 + 2.4 * rand();
        ctx.strokeStyle = i % 2 ? "#8742187d" : "#ffe799a3";
        ctx.beginPath();
        ctx.arc(0, 0, r, a, a + 0.06 + rand() * 0.43);
        ctx.stroke();
      }
      ctx.beginPath();
      for (let i = 0; i < 880; i++) {
        const r = i * 0.148;
        ctx.lineTo(Math.cos(i * 0.07) * r, Math.sin(i * 0.07) * r);
      }
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#7a301893";
      ctx.stroke();
    },
    "country-hay",
  );
  const material = new T.MeshLambertMaterial({ map });
  const shape = new T.CylinderGeometry(1.3, 1.3, 2.83, 22);
  const uv = shape.getAttribute("uv");
  const sideVertices = 2 * (shape.parameters.radialSegments + 1);
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i);
    const v = uv.getY(i);
    if (i < sideVertices) {
      uv.setXY(i, u, 0.01 + v * 0.48);
    } else {
      uv.setXY(i, 0.261 + 0.478 * u, 0.511 + v * 0.478);
    }
  }
  shape.rotateZ(Math.PI / 2);
  return { material, shape };
}

function wheat() {
  const rand = rng(713);
  const map = painting(
    256,
    192,
    (ctx) => {
      for (let i = 0; i < 50; i++) {
        const x = 20 + rand() * 216;
        const y = 24 + rand() * 84;
        const tip = x + rand() * 36 - 18;
        ctx.strokeStyle = i % 2 ? "#b9a489" : "#fff3c9";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(x, 192);
        ctx.quadraticCurveTo(x, y + 44, tip, y);
        ctx.stroke();
        ctx.fillStyle = ["#ffffff", "#e7d4be", "#fff4d8"][i % 3];
        for (let j = 0; j < 6; j++) {
          const side = j % 2 ? -1 : 1;
          ctx.beginPath();
          ctx.ellipse(tip + side * 2, y - j * 3, 2.8, 6, side * 0.42, 0, turn);
          ctx.fill();
        }
      }
    },
    "country-grain",
  );
  return new T.MeshLambertMaterial({
    map,
    side: T.DoubleSide,
    alphaTest: 0.44,
  });
}

const soil = new T.MeshLambertMaterial({ color: 0x75412c });
const furrow = new T.MeshLambertMaterial({ color: 0x9b5631 });
let rolls: ReturnType<typeof hayRoll> | undefined;
let stalks: ReturnType<typeof wheat> | undefined;

export function harvest(parent: T.Group, side: number, x: number, z: number) {
  rolls ??= hayRoll();
  stalks ??= wheat();
  const field = group(parent);
  for (let i = 0; i < 3; i++) {
    mesh(field, rolls.shape, rolls.material, -side * 7.7, 1.27, 6 + i * 3.58);
  }
  block(field, soil, x, 0.03, z, 17.85, 0.12, 14);
  const random = rng(84);
  const grain = new T.InstancedMesh(new T.PlaneGeometry(), stalks, 11 * 13 * 2);
  const pose = new T.Object3D();
  let instance = 0;
  for (let row = -5; row <= 5; row++) {
    const line = x + row * 1.55;
    block(field, furrow, line, 0.13, z, 1.25, 0.18, 13.41);
    for (let col = -6; col <= 6; col++) {
      const h = 0.62 + random() * 0.36;
      pose.position.set(line, 0.18 + h * 0.5, z + col + random() * 0.36);
      pose.scale.set(1.47, h, 1);
      const yaw = random() * turn;
      for (const angle of [yaw, yaw + Math.PI / 2]) {
        pose.rotation.y = angle;
        pose.updateMatrix();
        grain.setMatrixAt(instance++, pose.matrix);
      }
    }
  }
  bake(field);
  field.add(grain);
  let current: Season | undefined;
  const blades = stalks;
  return (season: Season) => {
    if (current === season) {
      return;
    }
    current = season;
    grain.visible = season !== "winter";
    blades.color.setHex(
      season === "autumn"
        ? 0xf1ad37
        : season === "spring"
          ? 0x8cbb44
          : 0xd7d64e,
    );
    soil.color.setHex(season === "winter" ? 0xb9c2de : 0x75412c);
    furrow.color.setHex(season === "winter" ? 0xf0f6ff : 0x9b5631);
  };
}
