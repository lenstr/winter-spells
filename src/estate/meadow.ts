import * as T from "three";
import { Scenery, paint, randomSequence, tau } from "../art";
import type { Season } from "../calendar";
import { mapleLeaf, type GrowingSeason } from "../courtyardTrees";
import { flowerBeds } from "../courtyardFlowers";
import {
  floorHeight,
  flightLimit,
  meadowStart,
  onLake,
  shoreline,
  sites,
  valleyHalfWidth,
} from "../land";
import {
  crystals,
  meadowRoads,
  onMeadowRoad,
  roads,
  stones,
  trees,
} from "./layout";
import { forestEdge } from "./forestPlan";

const colors = {
  autumn: {
    stems: ["#6e5633", "#9d7737", "#d18b3b", "#f7bd4c", "#e7bb67"],
    litter: ["#df4921", "#ff9a17", "#e96928", "#ffce27"],
  },
  spring: {
    stems: ["#365e36", "#4d8837", "#82bf42", "#bbd765", "#95d078"],
    litter: ["#ff96c2", "#ffe4da", "#ffd0f0", "#fff4e5"],
  },
  summer: {
    stems: ["#285531", "#427c33", "#659832", "#97bd44", "#9ec355"],
    litter: ["#c2cd48", "#719835", "#9cac4a", "#dedb56"],
  },
};

function grassTexture(season: GrowingSeason) {
  const rand = randomSequence(735);
  const { stems } = colors[season];
  return paint(256, (ctx) => {
    for (let i = 0; i < 53; i++) {
      const x = 25 + rand() * 206;
      const tip = x + (x - 128) * 0.13 + (rand() - 0.5) * 35;
      const y = 41 + rand() * 108 + Math.abs(x - 128) * 0.76;
      const width = 2 + rand() * 7;
      const shade = ctx.createLinearGradient(0, y, 0, 256);
      shade.addColorStop(0, stems[i % stems.length]);
      shade.addColorStop(1, stems[0]);
      ctx.fillStyle = shade;
      ctx.beginPath();
      ctx.moveTo(x, 256);
      ctx.quadraticCurveTo(x + width, y + 30, tip, y);
      ctx.quadraticCurveTo(x, y + 30, x - width, 256);
      ctx.fill();
    }
  });
}

function litterTexture(season: GrowingSeason) {
  const palette = colors[season].litter;
  const rand = randomSequence(1249);
  const maple = mapleLeaf();
  return paint(256, (ctx) => {
    for (let i = 0; i < 17; i++) {
      const angle = rand() * tau;
      const r = Math.sqrt(rand()) * 104;
      ctx.save();
      ctx.translate(128 + r * Math.cos(angle), 128 + r * Math.sin(angle));
      ctx.rotate(rand() * tau);
      const size = season === "spring" ? 7 : 12 + rand() * 8;
      ctx.scale(size, size);
      ctx.fillStyle = palette[i % palette.length];
      if (season === "autumn") {
        ctx.fill(maple);
      } else {
        ctx.beginPath();
        ctx.moveTo(0, 1);
        ctx.quadraticCurveTo(-1.1, 0.24, 0, -1);
        ctx.quadraticCurveTo(1.1, 0.24, 0, 1);
        ctx.fill();
      }
      ctx.fillStyle = "#5b1d253d";
      ctx.beginPath();
      ctx.moveTo(0, 1);
      ctx.quadraticCurveTo(-1.1, 0.24, 0, -1);
      ctx.fill();
      ctx.restore();
    }
  });
}

// Reuse the same planes for crossed tufts and patches of fallen leaves.
export function meadow(root: T.Group) {
  const rand = randomSequence(19538);
  const patch = new T.Group();
  const set = new Scenery();
  const shape = new T.PlaneGeometry(1, 1);
  const grass = new T.MeshLambertMaterial({
    side: T.DoubleSide,
    alphaTest: 0.43,
    emissive: 0x7d7d7d,
  });
  const flowers = grass.clone();
  const litter = grass.clone();
  litter.emissive.setHex(0);
  root.add(patch);

  function tuft(
    x: number,
    z: number,
    height: number,
    bloom: boolean,
    y = -0.04,
  ) {
    const angle = rand() * tau;
    const width = height * (1.44 + rand() * 1.24);
    if (z > 61 && onMeadowRoad(x, z)) {
      // Keep the other tufts in their seeded positions.
      rand();
      rand();
      return;
    }
    for (let i = 0; i < 2; i++) {
      set.put(
        shape,
        bloom && i === 0 ? flowers : grass,
        x,
        y + height * 0.48,
        z,
        width,
        height,
        1,
        (rand() - 0.5) * 0.26,
        angle + (i * Math.PI) / 2,
      );
    }
  }

  function scatter(x: number, z: number) {
    const size = 0.84 + rand() * 0.74;
    set.put(
      shape,
      litter,
      x,
      -0.035 + rand() * 0.01,
      z,
      size,
      size,
      1,
      -Math.PI / 2,
      rand() * tau,
    );
  }

  for (const route of roads) {
    for (let i = 1; i < route.length; i++) {
      const { x, z } = route[i];
      const tangent = route[i]
        .clone()
        .sub(route[i - 1])
        .normalize();
      for (const sign of [-1, 1]) {
        const shift = sign * (1.65 + rand() * 0.82);
        const px = x + tangent.z * shift;
        const pz = z - tangent.x * shift;
        if (onLake({ x: px, z: pz })) {
          continue;
        }
        if (rand() < 0.52) {
          const height = 0.18 + rand() * 0.41;
          for (let j = 0; j < 5; j++) {
            tuft(
              px + rand() - 0.5,
              pz + rand() - 0.5,
              height * (0.53 + rand() * 0.47),
              rand() < 0.13,
            );
          }
        }
        if (rand() < 0.46) {
          scatter(px - tangent.z * sign * 0.87, pz + tangent.x * sign * 0.87);
        }
      }
    }
  }

  for (const [x, z, height] of [...trees, ...stones, ...crystals]) {
    const radius = Math.max(0.96, height * 0.28);
    for (let i = 0; i < 14; i++) {
      const a = i * 2.4;
      const reach = radius * (0.34 + rand());
      const px = x + reach * Math.cos(a);
      const pz = z + reach * Math.sin(a);
      tuft(px, pz, 0.23 + rand() * 0.56, i % 6 === 0);
      if (i % 3 === 0) {
        scatter(px, pz);
      }
    }
  }

  for (let i = 0; i < 220; i++) {
    const a = (i * tau) / 220;
    const [x, z] = shoreline(a);
    if (Math.abs(z) > 2.4 && Math.sin(a * 13) > -0.55) {
      const reach = 1.014 + rand() * 0.058;
      tuft(30 + x * reach, 42 - z * reach, 0.36 + rand() * 0.73, i % 7 === 0);
    }
  }

  // The window box faces east. Grow the same flowers below the eaves.
  for (let i = 0; i < 6; i++) {
    tuft(-20.25, 38.83 + i * 0.29, 0.52 + rand() * 0.17, true, 0.57);
  }
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 37; i++) {
      tuft(
        -27.68 + rand() * 7.23,
        42 + sign * (3.9 + rand() * 0.75),
        0.25 + rand() * 0.47,
        i % 3 === 0,
      );
    }
  }

  set.bake(patch);
  // Keep the valley and hillside batches separate for frustum culling.
  const drifts = randomSequence(8844);
  const reach = flightLimit.south - meadowStart;
  for (let strip = 0; strip < 4; strip++) {
    for (let i = 0; i < 190; i++) {
      const z = meadowStart + (reach * (strip + drifts())) / 4;
      const x = (drifts() * 2 - 1) * (valleyHalfWidth(z) - 2);
      const bloom = drifts() < 0.28;
      for (let j = 0; j < 8; j++) {
        const px = x + (drifts() - 0.5) * 6.7;
        const pz = z + (drifts() - 0.5) * 3.2;
        if (forestEdge(px, pz) < 1.02) {
          continue;
        }
        const y = floorHeight(px, pz) - 0.073;
        tuft(px, pz, 0.27 + drifts() * 0.48, bloom && j % 2 === 0, y);
      }
    }
    set.bake(patch);
  }
  for (let j = 0; j < 295; j++) {
    const a = drifts() * tau;
    const r = 2.4 + drifts() * 14;
    const x = sites.meadow.x + r * Math.sin(a);
    const z = sites.meadow.z + r * Math.cos(a);
    if (forestEdge(x, z) < 1.02) {
      continue;
    }
    tuft(x, z, 0.33 + drifts() * 0.48, j % 4 === 0, floorHeight(x, z) - 0.062);
  }
  // Loose ribbons of wildflowers follow the slopes east of the clearing.
  for (let row = 0; row < 3; row++) {
    for (let j = 0; j < 146; j++) {
      const x = 14 + drifts() * 61;
      const crest = Math.sin(x * 0.12 + row * 0.7);
      const z =
        sites.meadow.z - 13 + row * 12 + crest * 6 + (drifts() - 0.5) * 7;
      tuft(x, z, 0.32 + drifts() * 0.36, j % 3 !== 0, floorHeight(x, z) - 0.07);
    }
  }
  for (const side of [-1, 1]) {
    for (let z = 41; z < 169; z += 0.2 + drifts() * 0.5) {
      const x = side * (valleyHalfWidth(z) - drifts() ** 3 * 3);
      tuft(x, z, 0.24 + drifts() * 0.42, drifts() < 0.15, -0.07);
    }
  }
  for (const route of meadowRoads) {
    for (let i = 17; i < route.length; i++) {
      const { x, z } = route[i];
      const side = i % 2 ? 1 : -1;
      const across = (2.34 + drifts() * 0.73) * side;
      const dx = x - route[i - 1].x;
      const dz = z - route[i - 1].z;
      const scale = across / Math.hypot(dx, dz);
      const px = x + dz * scale;
      const pz = z - dx * scale;
      if (forestEdge(px, pz) > 1.06) {
        tuft(
          px,
          pz,
          0.19 + drifts() * 0.28,
          i % 5 === 0,
          floorHeight(px, pz) - 0.061,
        );
      }
    }
  }
  set.bake(patch);
  for (const mesh of patch.children) {
    mesh.layers.set(1);
  }

  let current: GrowingSeason | undefined;
  return (season: Season) => {
    patch.visible = season !== "winter";
    if (season === "winter" || season === current) {
      return;
    }
    grass.map?.dispose();
    litter.map?.dispose();
    grass.map = grassTexture(season);
    grass.emissiveMap = grass.map;
    flowers.map = flowerBeds[season];
    flowers.emissiveMap = flowers.map;
    litter.map = litterTexture(season);
    current = season;
  };
}
