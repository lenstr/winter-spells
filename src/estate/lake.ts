import * as T from "three";
import { Scenery, paint, pebble, randomSequence, snow, tau } from "../art";
import type { Season } from "../calendar";
import { shoreline } from "../land";
import { openWater } from "./water";

function frozenSurface() {
  const random = randomSequence(4518132);
  return paint(1024, (ctx) => {
    const field = ctx.createRadialGradient(512, 512, 23, 512, 512, 512);
    field.addColorStop(0, "#6188c6");
    field.addColorStop(0.56, "#649ac3");
    field.addColorStop(0.9, "#a7e7fa");
    field.addColorStop(1, "#e4faff");
    ctx.fillStyle = field;
    ctx.fillRect(0, 0, 1024, 1024);
    ctx.translate(512, 512);
    for (let i = 0; i < 170; i++) {
      const x = random() * 1024 - 512;
      const z = random() * 1024 - 512;
      const radius = 30 + random() * 118;
      const glow = ctx.createRadialGradient(x, z, 0, x, z, radius);
      glow.addColorStop(0, i % 2 ? "#afffff64" : "#25449c46");
      glow.addColorStop(1, "#8bd5ff00");
      ctx.fillStyle = glow;
      ctx.fillRect(x - radius, z - radius, radius * 2, radius * 2);
    }
    for (let i = 0; i < 800; i++) {
      ctx.beginPath();
      ctx.strokeStyle = i % 2 ? "#c0fffd44" : "#fffcfd4b";
      const angle = random() * tau;
      const x = random() * 860 - 430;
      const z = random() * 860 - 430;
      ctx.arc(x, z, 30 + random() * 180, angle, angle + random() * 1.56);
      ctx.lineWidth = random() * 1.5 + 0.4;
      ctx.stroke();
    }
    // Six fine compass points over the deep blue centre.
    ctx.save();
    ctx.scale(0.76, 1);
    ctx.shadowColor = "#8ffbff";
    ctx.shadowBlur = 12;
    ctx.strokeStyle = "#ddffffdb";
    ctx.lineWidth = 3;
    for (const radius of [108, 189, 195]) {
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, tau);
      ctx.stroke();
    }
    for (let j = 0; j < 6; j++) {
      ctx.rotate(tau / 6);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, 190);
      for (const side of [-1, 1]) {
        ctx.moveTo(0, 76);
        ctx.lineTo(side * 50, 124);
        ctx.moveTo(0, 121);
        ctx.lineTo(side * 29, 153);
        ctx.moveTo(0, 20);
        ctx.lineTo(side * 30, 52);
        ctx.lineTo(0, 99);
      }
      ctx.stroke();
    }
    ctx.restore();
    for (let i = 0; i < 162; i++) {
      ctx.rotate(tau / 162);
      ctx.lineWidth = 0.61 + random() * 1.5;
      ctx.strokeStyle = "#eaffff98";
      ctx.beginPath();
      let x = 0;
      let y = 520;
      ctx.moveTo(x, y);
      const n = Math.floor(random() * 11) + 2;
      for (let j = 0; j < n; j++) {
        x += random() * 56 - 28;
        y -= random() * 24;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  });
}

export function lake(root: T.Group, set: Scenery) {
  const ice = frozenSurface();
  const geometry = new T.CircleGeometry(1, 112);
  const position = geometry.getAttribute("position");
  const random = randomSequence(23);
  for (let i = 0; i <= 112; i++) {
    const a = (i * tau) / 112;
    const [x, z] = shoreline(a);
    position.setXY(i + 1, x, z);
    // Keep the compass circular even where the coastline bends.
    geometry.attributes.uv.setXY(i + 1, 0.5 + x / 33.6, 0.5 + z / 25.55);
    if (i % 2 === 0 && Math.abs(z) > 2.5) {
      set.put(
        pebble,
        snow,
        30 + x,
        -0.02,
        42 - z,
        0.42 + random(),
        0.07 + random() * 0.18,
        0.64 + random(),
      );
    }
  }
  geometry.rotateX(-Math.PI / 2);
  const surface = new T.MeshStandardMaterial({
    map: ice,
    bumpMap: ice,
    bumpScale: 0.033,
    roughness: 0.21,
    metalness: 0.23,
    emissiveMap: ice,
    emissive: 0x80beff,
    emissiveIntensity: 0.44,
  });
  surface.userData.mirror = "ice";
  const frozen = new T.Mesh(geometry, surface);
  frozen.position.set(30, 0, 42);
  frozen.receiveShadow = true;
  root.add(frozen);

  const water = openWater(root, geometry);
  function setSeason(season: Season) {
    frozen.visible = season === "winter";
    water.setSeason(season);
  }
  return Object.assign(setSeason, { update: water.update });
}
