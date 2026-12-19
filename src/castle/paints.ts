import * as THREE from "three";
import { circle, paint } from "./stonework";

type Brush = CanvasRenderingContext2D;

function surface(size: number, draw: (brush: Brush) => void, repeat = false) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const brush = canvas.getContext("2d")!;
  draw(brush);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  if (repeat) {
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  }
  return texture;
}

function grain(brush: Brush, random: () => number, strength: number) {
  const { width, height } = brush.canvas;
  const image = brush.getImageData(0, 0, width, height);
  const data = image.data;
  for (let i = 0; i < data.length; i += 4) {
    const noise = strength * (random() - 0.5);
    data[i] += noise;
    data[i + 1] += noise;
    data[i + 2] += noise;
  }
  brush.putImageData(image, 0, 0);
}

function stone(random: () => number) {
  return surface(
    512,
    (brush) => {
      brush.fillStyle = "#79717d";
      brush.fillRect(0, 0, 512, 512);
      for (let row = 0; row < 12; row++) {
        const height = 512 / 12;
        const y = row * height;
        const offset = row % 2 ? 49 : 0;
        let x = -offset;
        for (let column = 0; column < 6; column++) {
          const last = column === 5;
          const w = last ? 512 - offset - x : 85 + (random() - 0.5) * 29;
          const tint = Math.floor(random() * 22 + 201);
          for (const shift of [0, 512]) {
            const left = x + shift + 1;
            const color = brush.createLinearGradient(0, y, 0, y + height);
            color.addColorStop(0, "#fffffd");
            color.addColorStop(0.064, "#eeebf1");
            color.addColorStop(0.16, `rgb(${tint},${tint - 1},${tint + 3})`);
            color.addColorStop(
              0.91,
              `rgb(${tint - 8},${tint - 10},${tint - 1})`,
            );
            color.addColorStop(1, "#938c9e");
            brush.fillStyle = color;
            brush.beginPath();
            brush.roundRect(
              left,
              y + 0.7,
              w - 1.6,
              height - 1.3,
              1 + random() * 5,
            );
            brush.fill();
            for (let stain = 0; stain < 17; stain++) {
              brush.beginPath();
              brush.fillStyle = random() > 0.5 ? "#544e6510" : "#ffffff20";
              brush.ellipse(
                left + random() * w,
                y + random() * height,
                random() * 14,
                random() * 5,
                random() * 3,
                0,
                circle,
              );
              brush.fill();
            }
          }
          x += w;
        }
      }
      grain(brush, random, 30);
    },
    true,
  );
}

function tiles(random: () => number) {
  return surface(
    256,
    (brush) => {
      for (let row = -1; row < 8; row++) {
        for (let column = -1; column < 8; column++) {
          const x = column * 32 + (row % 2) * 16;
          const y = row * 32;
          const c = 177 + Math.floor(random() * 63);
          const gradient = brush.createLinearGradient(0, y, 0, y + 38);
          gradient.addColorStop(0, "#675d7c");
          gradient.addColorStop(0.78, `rgb(${c},${c},${c})`);
          gradient.addColorStop(1, "#fffffe");
          brush.fillStyle = gradient;
          brush.strokeStyle = "#54536a";
          brush.beginPath();
          brush.roundRect(x, y, 32, 39, 4);
          brush.fill();
          brush.stroke();
        }
      }
      grain(brush, random, 28);
    },
    true,
  );
}

function star(brush: Brush, x: number, y: number, r: number) {
  brush.beginPath();
  for (let i = 0; i < 16; i++) {
    const angle = (circle * i) / 16;
    const radius = i % 2 ? r * 0.23 : i % 4 ? r * 0.7 : r;
    brush.lineTo(x + radius * Math.cos(angle), y + radius * Math.sin(angle));
  }
  brush.closePath();
  brush.fill();
}

function halo() {
  return surface(128, (brush) => {
    const radial = brush.createRadialGradient(64, 64, 0, 64, 64, 64);
    radial.addColorStop(0, "#ffffffe6");
    radial.addColorStop(0.16, "#ffffff95");
    radial.addColorStop(0.39, "#ffffff36");
    radial.addColorStop(0.67, "#ffffff0d");
    radial.addColorStop(1, "#ffffff00");
    brush.fillStyle = radial;
    brush.fillRect(0, 0, 128, 128);
  });
}

function pane() {
  return surface(256, (brush) => {
    brush.fillStyle = "#271e3500";
    brush.fillRect(0, 0, 256, 256);
    brush.beginPath();
    brush.moveTo(20, 251);
    brush.lineTo(20, 68);
    brush.quadraticCurveTo(20, 31, 128, 4);
    brush.quadraticCurveTo(236, 31, 236, 68);
    brush.lineTo(236, 251);
    brush.closePath();
    const glow = brush.createLinearGradient(0, 0, 0, 256);
    glow.addColorStop(0, "#ffa35e");
    glow.addColorStop(0.4, "#fff6b8");
    glow.addColorStop(0.64, "#ffd871");
    glow.addColorStop(1, "#ff9342");
    brush.fillStyle = glow;
    brush.fill();
    brush.clip();
    brush.strokeStyle = "#6b3027";
    brush.lineWidth = 7;
    brush.beginPath();
    for (let y = -30; y < 300; y += 64) {
      brush.moveTo(20, y);
      brush.lineTo(237, y + 64);
      brush.moveTo(237, y);
      brush.lineTo(20, y + 64);
    }
    brush.stroke();
    brush.fillStyle = "#55272a";
    brush.fillRect(119, 66, 18, 200);
    brush.fillRect(0, 66, 256, 5);
    brush.beginPath();
    brush.ellipse(128, 44, 55, 22, 0, 0, circle);
    brush.fill();
    brush.fillStyle = "#fff4a8";
    brush.save();
    brush.translate(128, 44);
    brush.scale(2.2, 1);
    star(brush, 0, 0, 21);
    brush.restore();
  });
}

function moon(random: () => number) {
  return surface(1024, (brush) => {
    brush.translate(512, 512);
    const disk = (x: number, y: number, r: number) => {
      brush.beginPath();
      brush.arc(x, y, r, 0, circle);
      brush.fill();
    };
    const ring = (r: number, w: number, color: string) => {
      brush.lineWidth = w;
      brush.strokeStyle = color;
      brush.beginPath();
      brush.arc(0, 0, r, 0, circle);
      brush.stroke();
    };
    const night = brush.createLinearGradient(0, -512, 0, 512);
    night.addColorStop(0, "#1c2041");
    night.addColorStop(0.55, "#252646");
    night.addColorStop(1, "#473145");
    brush.fillStyle = night;
    disk(0, 0, 512);
    brush.clip();
    for (let i = 0; i < 340; i++) {
      brush.fillStyle = i % 3 ? "#ffae55" : "#fff3a1";
      star(
        brush,
        random() * 1024 - 512,
        random() * 1024 - 512,
        1 + 4 * random(),
      );
    }
    for (const radius of [492, 485, 373, 361]) {
      ring(radius, 3, "#ea933b");
    }
    for (let i = 0; i < 60; i++) {
      brush.rotate(circle / 60);
      brush.fillStyle = "#ffbc55";
      brush.fillRect(-2, 456, 4, 22);
      if (i % 5 === 0) {
        brush.save();
        brush.translate(0, 423);
        brush.fillStyle = "#ffb643";
        disk(0, 0, 32);
        brush.fillStyle = "#292640";
        disk(-10, 6, 27);
        brush.fillStyle = "#ffeb99";
        star(brush, -11, 11, 14);
        brush.restore();
      } else if (i % 5 === 2) {
        brush.save();
        brush.rotate(circle / 120);
        star(brush, 0, 421, 14);
        brush.restore();
      }
    }
    const moonlight = brush.createRadialGradient(-46, -94, 32, 0, 0, 359);
    moonlight.addColorStop(0, "#fff1c8");
    moonlight.addColorStop(0.72, "#ffcd81");
    moonlight.addColorStop(0.91, "#ffc471");
    moonlight.addColorStop(1, "#fffabe");
    brush.fillStyle = moonlight;
    disk(0, 0, 359);
    brush.save();
    brush.clip();
    for (let i = 0; i < 2200; i++) {
      const t = circle * random();
      const r = 361 * Math.sqrt(random());
      const radius = 2 + random() ** 6 * (i < 80 ? 86 : 26);
      const x = r * Math.cos(t),
        y = r * Math.sin(t);
      brush.fillStyle = i % 3 === 0 ? "#de5a131d" : "#fff3ca29";
      disk(x, y, radius);
      if (radius > 27) {
        brush.fillStyle = "#bd412825";
        disk(x - 5, y + 5, radius * 0.92);
      }
    }
    brush.restore();
    ring(351, 6, "#ffe7a4");
    ring(312, 2, "#aa4b35");
    for (let i = 0; i < 60; i++) {
      brush.rotate(circle / 60);
      const major = i % 5 === 0;
      brush.fillStyle = major ? "#763035" : "#ab4a2d";
      brush.fillRect(
        major ? -5 : -2,
        major ? 285 : 309,
        major ? 10 : 4,
        major ? 53 : 23,
      );
      if (major) {
        star(brush, 0, 277, 19);
      }
    }
    grain(brush, random, 14);
  });
}

function banner() {
  return surface(512, (brush) => {
    const fabric = brush.createLinearGradient(0, 0, 512, 0);
    fabric.addColorStop(0, "#16244a");
    fabric.addColorStop(0.19, "#233d66");
    fabric.addColorStop(0.64, "#101d44");
    fabric.addColorStop(1, "#344e78");
    brush.fillStyle = fabric;
    brush.fillRect(0, 0, 512, 512);
    brush.strokeStyle = "#ffb94e";
    brush.lineWidth = 9;
    brush.strokeRect(20, -20, 472, 512);
    brush.strokeRect(36, -20, 440, 503);
    brush.fillStyle = "#ffd176";
    brush.translate(256, 238);
    brush.scale(1, 0.74);
    star(brush, 0, 0, 195);
    brush.fillStyle = "#ff9c30";
    star(brush, 0, 0, 117);
    brush.fillStyle = "#fff4b6";
    star(brush, 0, 0, 81);
    star(brush, 0, 227, 22);
    star(brush, 0, -227, 22);
  });
}

export function makePaints(random: () => number) {
  const wall = stone(random);
  const std = (map: THREE.Texture | null, roughness = 0.91) =>
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      map,
      roughness,
      side: THREE.DoubleSide,
    });
  const stoneMaterial = std(wall);
  stoneMaterial.bumpMap = wall;
  stoneMaterial.bumpScale = 0.045;
  const roofMaterial = std(tiles(random));
  const flat = std(null);
  // Snowdrifts and cornices can disappear. The staircase surface must
  // stay at the same height under the player when the snow melts.
  const drift = std(null);
  drift.userData.snowCover = true;
  const paving = std(null);
  paving.userData.paving = true;
  const radiant = new THREE.MeshBasicMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
  });
  const glass = new THREE.MeshBasicMaterial({
    vertexColors: true,
    map: pane(),
    alphaTest: 0.5,
    side: THREE.DoubleSide,
  });
  const glow = new THREE.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    map: halo(),
    side: THREE.DoubleSide,
    fog: false,
  });
  glow.forceSinglePass = true;
  const shadow = new THREE.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    map: glow.map,
    side: THREE.DoubleSide,
    opacity: 0.72,
  });
  shadow.forceSinglePass = true;
  const metal = std(null, 0.34);
  metal.metalness = 0.32;
  metal.emissive.set(0x743610);
  const silk = std(null);
  const wind = { value: 0 };
  silk.onBeforeCompile = (shader) => {
    shader.uniforms.seconds = wind;
    shader.vertexShader =
      "uniform float seconds;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        float ripple = seconds * 2.8 - uv.x * 6.4 + position.y;
        transformed.z += uv.x * 0.19 * cos(ripple);
        transformed.y += uv.x * 0.098 * sin(ripple);`,
      );
  };
  return {
    wall: paint(stoneMaterial, 0xb5a6ac, 5),
    pale: paint(stoneMaterial, 0xd4c0af, 5),
    shadow: paint(stoneMaterial, 0x776b7e, 5),
    moulding: paint(flat, 0xb6a3a2),
    dark: paint(flat, 0x443750),
    navy: paint(flat, 0x142849),
    roof: paint(roofMaterial, 0x41476e, 2.4),
    snow: paint(drift, 0xf5f2ff),
    paving: paint(paving, 0xf5f2ff),
    gold: paint(metal, 0xffbc53),
    iron: paint(flat, 0x412936),
    flame: paint(radiant, 0xffcf78, 1, 3.8),
    glint: paint(radiant, 0xffd457, 1, 2.1),
    pane: paint(glass, 0xffedd8, 1, 2.1),
    glow: paint(glow, 0xff6a20, 1, 1.9),
    shade: paint(shadow, 0x23152f),
    wind,
    flag: paint(silk, 0xb8233b),
    piping: paint(silk, 0xffcb49),
    carpet: paint(flat, 0x86232b),
    banner: paint(std(banner()), 0xffffff, 1, 1.4),
    clock: paint(
      new THREE.MeshBasicMaterial({
        map: moon(random),
        alphaTest: 0.5,
        vertexColors: true,
      }),
      0xffffff,
      1,
      1.59,
    ),
  };
}

export type Paints = ReturnType<typeof makePaints>;
