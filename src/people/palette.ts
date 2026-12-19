import { BufferAttribute, BufferGeometry, Color, type TypedArray } from "three";
import { hairColours } from "../character/hairstyle";
import type { Look } from "./rig";

export const gilt = 0xffc662;

// These fields affect the mesh or its finish. The remaining differences
// between residents are colours and can use the same vertex buffers.
export function pattern(look: Look) {
  return {
    job: look.job,
    coat: look.coat === gilt ? gilt : "coat",
    trim: look.trim === gilt ? gilt : "trim",
    scarf: "scarf",
    hair: "hair",
    skin: "skin",
    eyes: "eyes",
  } as const;
}

export type Pattern = ReturnType<typeof pattern>;

export function palette(look: Look) {
  const { coat, trim, scarf, hair, skin, eyes } = look;
  const { glint, sheen, shade } = hairColours(hair);
  const highlight = new Color(hair).lerp(new Color(0xfaa267), 0.11).getHex();
  return {
    coat,
    trim,
    scarf,
    hair,
    skin,
    eyes,
    highlight,
    glint,
    sheen,
    shade,
  };
}

export type Palette = ReturnType<typeof palette>;
export type Swatch = keyof Palette | "face";
export type Tint = number | Swatch;

// Compute the cheeks in head-local space before the bind transform.
// Keep the blend factors, not another copy of the head geometry.
function cheeks(shape: BufferGeometry) {
  const position = shape.attributes.position;
  const weights = new Float64Array(position.count);
  for (let i = 0; i < position.count; i++) {
    if (position.getZ(i) < 0) {
      const dx = (Math.abs(position.getX(i)) - 0.151) / 0.07;
      const dy = (position.getY(i) + 0.09) / 0.048;
      weights[i] = Math.exp(-dx * dx - dy * dy);
    }
  }
  return weights;
}

type Fragment = { geometry: BufferGeometry; dye: Tint };

export function costumeColours(parts: Fragment[], base: TypedArray) {
  const spans: {
    first: number;
    count: number;
    colour: keyof Palette;
    blush?: Float64Array;
  }[] = [];
  let first = 0;
  for (const { geometry, dye } of parts) {
    const count = geometry.attributes.position.count;
    if (dye === "face") {
      spans.push({ first, count, colour: "skin", blush: cheeks(geometry) });
    } else if (typeof dye !== "number") {
      spans.push({ first, count, colour: dye });
    }
    first += count;
  }
  return (colours: Palette) => {
    const result = new BufferAttribute(base.slice(), 3);
    const dye = new Color();
    const shade = new Color();
    const blush = new Color(colours.skin).lerp(new Color(0xe4443a), 0.47);
    for (const span of spans) {
      dye.setHex(colours[span.colour]);
      for (let i = 0; i < span.count; i++) {
        const c = span.blush ? shade.copy(dye).lerp(blush, span.blush[i]) : dye;
        result.setXYZ(span.first + i, c.r, c.g, c.b);
      }
    }
    return result;
  };
}
