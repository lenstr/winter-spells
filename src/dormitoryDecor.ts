import * as T from "three";
import { ball, cube, pebble, ring, rod, star, vec, type Scenery } from "./art";
import type { House } from "./houses";

type Palette = {
  gold: T.Material;
  cloth: T.Material;
  linen: T.Material;
  glow: T.Material;
  crystal: T.Material;
};

const sides = [-1, 1];

// Each ornament fits between the canopy tops and the crossbeams. Local +Z
// points into the room, including on the two reliefs beside the entrance.
function wings(set: Scenery, { gold, linen, glow }: Palette) {
  for (const side of sides) {
    for (let i = 0; i < 5; i++) {
      const x = side * (0.582 - i * 0.051);
      const y = 0.184 - i * 0.084;
      const tilt = side * (0.437 - i * 0.179);
      set.put(
        pebble,
        gold,
        x,
        y,
        -0.035,
        0.513 - i * 0.061,
        0.076,
        0.051,
        0,
        0,
        tilt,
      );
      set.put(
        pebble,
        linen,
        x,
        y + 0.012,
        0.004,
        0.437 - i * 0.059,
        0.049,
        0.033,
        0,
        0,
        tilt,
      );
    }
  }
  set.put(ring, gold, 0, 0, 0.071, 0.229);
  set.put(ball, gold, 0, 0, 0.048, 0.191, 0.191, 0.09);
  set.put(star, glow, 0, 0, 0.143, 0.154);
}

function moonGarden(set: Scenery, { gold, cloth, linen, crystal }: Palette) {
  let prev = vec(-1.07, 0.31, 0);
  for (let i = -8; i <= 8; i++) {
    const x = 0.123 * i;
    const y = 0.37 * x * x - 0.112;
    const next = vec(x, y, 0);
    set.beam(prev, next, 0.026, gold);
    prev = next;
    const side = i < 0 ? -1 : 1;
    const sprig = i % 2 ? -1 : 1;
    set.put(
      pebble,
      cloth,
      x,
      y + sprig * 0.083,
      0,
      0.095,
      0.186,
      0.06,
      0,
      0,
      -side * 0.864,
    );
    set.put(
      pebble,
      crystal,
      x + 0.032 * side,
      y + sprig * 0.064,
      0.059,
      0.018,
      0.097,
      0.017,
      0,
      0,
      -side * 0.864,
    );
    if (i % 4 === 0) {
      for (let petal = 0; petal < 5; petal++) {
        const angle = petal * Math.PI * 0.4;
        set.put(
          pebble,
          linen,
          x + 0.076 * Math.sin(angle),
          y + 0.076 * Math.cos(angle),
          0.084,
          0.056,
          0.081,
          0.038,
          0,
          0,
          -angle,
        );
      }
      set.put(ball, gold, x, y, 0.106, 0.061);
    }
  }
}

function planets(set: Scenery, { gold, glow, crystal, cloth }: Palette) {
  set.put(ball, cloth, 0, 0, 0, 0.262);
  set.put(ball, crystal, -0.109, 0.084, 0.185, 0.08);
  set.put(ring, gold, 0, 0, 0, 0.515, 0.516, 0.488, 1.311, 0.275);
  set.put(ring, gold, 0, 0, 0, 0.406, 0.403, 0.358, 1.311, 0.275);
  for (const side of sides) {
    const stars = [
      vec(side * 0.39, 0.312, -0.043),
      vec(side * 0.648, -0.05, 0),
      vec(side * 0.834, 0.082, 0.025),
      vec(side * 1.061, -0.151, 0),
    ];
    for (const [i, point] of stars.entries()) {
      if (i !== 0) {
        set.beam(stars[i - 1], point, 0.013, gold);
      }
      set.put(
        star,
        i % 2 ? crystal : glow,
        point.x,
        point.y,
        point.z,
        i === 1 ? 0.129 : 0.058,
      );
    }
  }
}

function pearlShell(set: Scenery, { gold, linen, crystal, cloth }: Palette) {
  for (let i = -3; i <= 3; i++) {
    const angle = i * 0.414;
    const x = 0.32 * Math.sin(angle);
    const y = 0.32 * Math.cos(angle) - 0.24;
    set.put(
      pebble,
      i % 2 === 0 ? linen : gold,
      x,
      y,
      -0.061,
      0.117,
      0.32,
      0.095,
      0,
      0,
      -angle,
    );
  }
  set.put(ball, crystal, 0, -0.081, 0.137, 0.177);
  for (const sign of sides) {
    set.put(
      pebble,
      cloth,
      sign * 0.192,
      -0.175,
      0.146,
      0.276,
      0.097,
      0.111,
      0,
      0,
      0.356 * sign,
    );
    for (let i = 0; i < 4; i++) {
      set.put(
        pebble,
        linen,
        sign * (0.628 + i * 0.108),
        0.175 - 0.066 * i,
        0,
        0.081 - i * 0.013,
      );
    }
  }
}

// A school of flying fish over the aisle. Strings start at the solid beam.
function flyingFish(set: Scenery, { gold, cloth, crystal, linen }: Palette) {
  for (let i = -3; i <= 3; i++) {
    const x = i * 1.106;
    const y = 3.438 + 0.145 * Math.sin(i * 1.713);
    const side = i > 0 ? -1 : 1;
    set.put(rod, gold, x, (y + 3.806) / 2, -2.91, 0.009, 3.806 - y, 0.009);
    set.put(pebble, i % 2 ? linen : cloth, x, y, -2.91, 0.317, 0.14, 0.087);
    for (const fin of sides) {
      set.put(
        pebble,
        gold,
        x - side * 0.342,
        y + fin * 0.076,
        -2.91,
        0.073,
        0.135,
        0.033,
        0,
        0,
        side * fin * 0.82,
      );
    }
    for (const z of [-2.848, -2.972]) {
      set.put(pebble, crystal, x + side * 0.195, y + 0.031, z, 0.032);
    }
  }
}

const motifs = {
  wing: wings,
  grove: moonGarden,
  star: planets,
  tide: pearlShell,
};

export function dormitoryDecor(
  set: Scenery,
  house: House,
  materials: Palette,
  centres: number[],
) {
  const motif = motifs[house.id];
  const { gold, cloth, crystal, glow } = materials;
  for (const x of centres) {
    for (const side of sides) {
      set.put(rod, gold, x + side * 0.918, 3.593, -4.54, 0.012, 0.814, 0.012);
    }
    set.put(rod, gold, x, 3.68, -4.54, 0.01, 0.64, 0.01);
    set.frame.makeTranslation(x, 3.367, -4.54);
    motif(set, materials);
    set.frame.identity();
  }
  // With the beds behind the viewer, the paired crests frame the exit.
  // Their shallow relief stays within the depth of the existing jambs.
  for (const side of sides) {
    const x = 2.92 * side;
    set.put(cube, cloth, x, 2.021, -0.033, 2.338, 2.871, 0.04);
    for (const offset of sides) {
      set.put(rod, gold, x + offset * 1.107, 2.021, -0.059, 0.022, 2.72, 0.022);
      set.put(
        rod,
        gold,
        x,
        2.021 + offset * 1.36,
        -0.059,
        0.029,
        2.42,
        0.029,
        0,
        0,
        Math.PI / 2,
      );
    }
    set.put(ring, gold, x, 2.021, -0.066, 0.908, 0.908, 0.445);
    set.frame.makeRotationY(Math.PI);
    set.frame.scale(vec(0.905, 1.195, 0.196));
    set.frame.setPosition(x, 2.021, -0.138);
    motif(set, materials);
    set.frame.identity();
  }
  if (house.id === "tide") {
    flyingFish(set, materials);
  } else if (house.id === "star") {
    let prev = vec(-4.105, 3.734, -2.91);
    for (let i = -6; i <= 6; i++) {
      const next = vec(i * 0.625, 3.446 + 0.17 * Math.cos(i * 2.31), -2.91);
      set.beam(prev, next, 0.013, gold);
      set.put(
        star,
        i % 2 ? crystal : glow,
        next.x,
        next.y,
        next.z,
        i % 2 ? 0.074 : 0.179,
      );
      prev = next;
    }
    set.beam(prev, vec(4.105, 3.734, -2.91), 0.013, gold);
  } else if (house.id === "grove") {
    for (let i = -1; i <= 1; i++) {
      set.frame.makeScale(1.412, 1, 1);
      set.frame.setPosition(i * 2.954, 3.515, -2.91);
      moonGarden(set, materials);
    }
    set.frame.identity();
  } else {
    for (let i = -2; i <= 2; i++) {
      const x = i * 1.595;
      const y = 3.479 + 0.112 * Math.cos(i * 3);
      set.put(rod, gold, x, (y + 3.8) / 2, -2.91, 0.011, 3.8 - y, 0.011);
      for (const side of sides) {
        set.put(
          pebble,
          i % 2 ? gold : materials.linen,
          x + 0.286 * side,
          y + 0.105,
          -2.91,
          0.343,
          0.056,
          0.116,
          0,
          side * 0.25,
          side * 0.39,
        );
      }
      set.put(pebble, gold, x, y, -2.91, 0.068, 0.07, 0.25);
    }
  }
}

// Draw the two woven borders directly into the existing rug texture.
export function carpetBorder(ctx: CanvasRenderingContext2D, house: House) {
  ctx.save();
  ctx.fillStyle = "#ffda8b";
  ctx.strokeStyle = "#ffda8b";
  ctx.lineWidth = 2.7;
  for (const sign of sides) {
    ctx.save();
    ctx.translate(256, sign > 0 ? 77 : 435);
    ctx.scale(0.4, sign);
    if (house.id === "wing") {
      const pinion = new Path2D(
        "M0 25Q36 -26 94 -29Q59 3 35 4L58 2Q43 19 0 25",
      );
      for (let i = -5; i < 5; i++) {
        ctx.save();
        ctx.translate(i * 105 + (i >= 0 ? 0 : 105), 0);
        ctx.scale(i < 0 ? -1 : 1, 1);
        ctx.fill(pinion);
        ctx.restore();
      }
    } else if (house.id === "grove") {
      ctx.beginPath();
      for (let i = -13; i <= 13; i++) {
        ctx.lineTo(i * 41, 12 * Math.sin(i * 0.62));
      }
      ctx.stroke();
      for (let i = -12; i <= 12; i++) {
        ctx.beginPath();
        ctx.ellipse(
          i * 41,
          12 * Math.sin(i * 0.62) + (i % 2 ? 11 : -11),
          9,
          22,
          i % 2 ? 0.83 : -0.83,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
    } else if (house.id === "star") {
      ctx.beginPath();
      for (let i = -7; i <= 7; i++) {
        ctx.lineTo(i * 73, 21 * Math.cos(i * 2.26));
      }
      ctx.stroke();
      for (let i = -7; i <= 7; i++) {
        ctx.beginPath();
        ctx.arc(
          i * 73,
          21 * Math.cos(i * 2.26),
          i % 2 ? 6 : 12,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
    } else {
      for (let row = -1; row <= 1; row++) {
        ctx.beginPath();
        for (let x = -525; x <= 525; x += 5) {
          ctx.lineTo(x, row * 18 + Math.sin(x * 0.042 + row * 0.48) * 17);
        }
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  ctx.restore();
}
