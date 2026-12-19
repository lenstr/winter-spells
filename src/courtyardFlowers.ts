import * as T from "three";
import { paint, randomSequence, tau } from "./art";
import { distanceToPath } from "./courtyardPath";
import { mapleLeaf, type GrowingSeason } from "./courtyardTrees";

const palettes = {
  autumn: {
    petals: ["#ffd15e", "#c23c21", "#ff8024"],
    blades: ["#b48327", "#e7b448", "#bb5720", "#ac9a31"],
  },
  spring: {
    petals: ["#fffaf8", "#ff91c4", "#9d86ff"],
    blades: ["#729b36", "#4d822a", "#b2cb4d", "#9cb340"],
  },
  summer: {
    petals: ["#fff9ce", "#ffb825", "#e8312c"],
    blades: ["#3c7b39", "#78a92f", "#57a339", "#acca45"],
  },
};

function flowerBed(season: GrowingSeason) {
  const rand = randomSequence(14593);
  const { blades, petals } = palettes[season];
  return paint(256, (ctx) => {
    for (let i = 0; i < 69; i++) {
      const x = rand() * 188 + 34;
      const y = 116 + 124 * rand();
      const direction = rand() * 84 - 42;
      const stem = ctx.createLinearGradient(x, y, x, 256);
      stem.addColorStop(0, blades[i % blades.length]);
      stem.addColorStop(1, season === "autumn" ? "#78562d" : "#45632a");
      ctx.fillStyle = stem;
      ctx.beginPath();
      ctx.moveTo(x - 3, 256);
      ctx.quadraticCurveTo(x + direction * 0.2, y + 29, x + direction, y);
      ctx.quadraticCurveTo(x + direction * 0.43, y + 24, x + 4, 256);
      ctx.fill();
    }
    const count = season === "autumn" ? 4 : 7;
    for (let i = 0; i < count; i++) {
      const x = 25 + rand() * 206;
      const y = 31 + rand() * 119;
      ctx.strokeStyle = season === "autumn" ? "#7a611e" : "#5f8132";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + rand() * 33 - 17, y + 64, x, 241);
      ctx.stroke();
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, 0.49 + rand() * 0.51);
      ctx.rotate(rand() * tau);
      ctx.fillStyle = petals[i % 3];
      for (let j = 0; j < 8; j++) {
        ctx.beginPath();
        ctx.ellipse(0, 10, 5, 11, 0, 0, tau);
        ctx.fill();
        ctx.rotate(tau / 8);
      }
      ctx.fillStyle = i % 3 ? "#852e17" : "#ffad19";
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, tau);
      ctx.fill();
      ctx.restore();
    }
  });
}

export const flowerBeds = {
  autumn: flowerBed("autumn"),
  spring: flowerBed("spring"),
  summer: flowerBed("summer"),
};

function flowerDrifts(root: T.Group, trees: number[][]) {
  const rand = randomSequence(3504);
  const material = new T.MeshStandardMaterial({
    map: flowerBeds.autumn,
    alphaTest: 0.49,
    side: T.DoubleSide,
    roughness: 0.95,
  });
  const matrix = new T.Object3D();
  const stems: T.Matrix4[] = [];
  function tuft(x: number, z: number, height: number) {
    if (distanceToPath(x, z) < 0.024) {
      return;
    }
    const width = height * (1.01 + rand() * 0.56);
    const turn = rand() * tau;
    matrix.position.set(x, height * 0.48 - 0.006, z);
    matrix.scale.set(width, height, 1);
    for (const angle of [turn, turn + Math.PI / 2]) {
      matrix.rotation.set(rand() * 0.38 - 0.19, angle, 0, "YXZ");
      matrix.updateMatrix();
      stems.push(matrix.matrix.clone());
    }
  }

  // Grow in drifts instead of distributing plants uniformly over the lawn.
  function wreath(x: number, z: number, radius: number, amount: number) {
    for (let j = 0; j < amount; j++) {
      const a = rand() * tau;
      const r = (0.54 + rand() * 0.57) * radius;
      tuft(x + r * Math.cos(a), z + r * Math.sin(a), 0.25 + 0.38 * rand());
    }
  }
  for (const [x, z, h] of trees) {
    wreath(x, z, h * 0.234, 93);
  }
  wreath(4.47, 5.23, 0.81, 26);
  for (const side of [-1, 1]) {
    wreath(5.9 * side, 8.5, 0.87, 25);
    wreath(6 * side, 14, 0.87, 25);
    for (let j = 0; j < 48; j++) {
      const z = rand() * 27 - 10;
      const x = side * (4.11 + rand() * 8.8);
      for (let i = 0; i < 8; i++) {
        tuft(
          x + rand() * 1.36 - 0.68,
          z + rand() * 1.15 - 0.57,
          0.12 + rand() * 0.23,
        );
      }
    }
  }
  const plants = new T.InstancedMesh(
    new T.PlaneGeometry(),
    material,
    stems.length,
  );
  stems.forEach((value, i) => plants.setMatrixAt(i, value));
  plants.receiveShadow = true;
  root.add(plants);
  return (season: GrowingSeason) => {
    material.map = flowerBeds[season];
  };
}

function fallenLeaves(root: T.Group) {
  const rand = randomSequence(932182);
  const leaf = paint(128, (ctx) => {
    ctx.translate(64, 59);
    ctx.scale(59, 57);
    const blade = mapleLeaf();
    const shade = ctx.createLinearGradient(-1, 0, 1, 0);
    shade.addColorStop(0, "#ffebdc");
    shade.addColorStop(0.5, "#fff3bb");
    shade.addColorStop(0.51, "#e29c6d");
    shade.addColorStop(1, "#ffdc8c");
    ctx.fillStyle = shade;
    ctx.fill(blade);
    ctx.strokeStyle = "#995126";
    ctx.lineWidth = 0.061;
    ctx.beginPath();
    ctx.moveTo(0, 1.11);
    ctx.lineTo(0, -0.81);
    for (const side of [-1, 1]) {
      ctx.moveTo(0, 0.47);
      ctx.lineTo(0.76 * side, -0.19);
    }
    ctx.stroke();
  });
  const petal = paint(128, (ctx) => {
    ctx.translate(22, 22);
    ctx.scale(0.65, 0.65);
    const shade = ctx.createRadialGradient(64, 89, 8, 64, 84, 76);
    shade.addColorStop(0, "#ff78b6");
    shade.addColorStop(1, "#fff6ff");
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.moveTo(61, 110);
    ctx.bezierCurveTo(-18, 88, 16, -24, 64, 25);
    ctx.bezierCurveTo(117, -11, 114, 84, 61, 110);
    ctx.fill();
  });
  const material = new T.MeshStandardMaterial({
    map: leaf,
    alphaTest: 0.43,
    side: T.DoubleSide,
    roughness: 0.84,
  });
  const piece = new T.PlaneGeometry(1, 1, 2, 1);
  piece.attributes.position.setZ(1, 0.091);
  piece.attributes.position.setZ(4, 0.091);
  piece.computeVertexNormals();
  const scatter = new T.InstancedMesh(piece, material, 2160);
  const matrix = new T.Object3D();
  const hues = [0xffae28, 0xffe36c, 0xf5450c, 0xe22512, 0xcb5117];
  const leafTint = new T.Color();
  // Only tips overlap the paving. Leave most of the centre clear so
  // footsteps, moving shadows and the compass rose remain legible.
  for (let i = 0; i < scatter.count; i++) {
    const side = i % 2 ? 1 : -1;
    const z = rand() * 18;
    const x =
      side *
      (3.61 + Math.sin(z * 0.81) * 0.23 + (rand() + rand() - 0.95) * 1.47);
    if (i % 3 === 1) {
      matrix.position.set(rand() * 26 - 13, 0, rand() * 28 - 10);
    } else if (i % 3 === 2) {
      matrix.position.set(rand() * 7 - 3.5, 0, z);
      if (i % 9 !== 2) {
        matrix.position.x = side * (4 + rand() * 8);
      }
    } else {
      matrix.position.set(x, 0, z);
    }
    matrix.position.y = 0.002 + rand() * 0.012;
    matrix.rotation.set(-Math.PI / 2, rand() * tau, 0, "YXZ");
    matrix.scale.setScalar(0.105 + rand() * 0.16);
    matrix.updateMatrix();
    scatter.setMatrixAt(i, matrix.matrix);
  }
  scatter.receiveShadow = true;
  root.add(scatter);
  return (season: GrowingSeason) => {
    scatter.visible = season !== "summer";
    if (!scatter.visible) {
      return;
    }
    const autumn = season === "autumn";
    material.map = autumn ? leaf : petal;
    for (let i = 0; i < scatter.count; i++) {
      leafTint.setHex(autumn ? hues[i % hues.length] : 0xffffff);
      scatter.setColorAt(i, leafTint);
    }
    scatter.instanceColor!.needsUpdate = true;
  };
}

export function plantFlowers(root: T.Group, trees: number[][], floor: T.Group) {
  const scatter = fallenLeaves(floor);
  const meadow = flowerDrifts(root, trees);
  return (season: GrowingSeason) => {
    scatter(season);
    meadow(season);
  };
}
