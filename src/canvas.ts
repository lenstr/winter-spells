import { split } from "./duo";

type ScreenPair = Window & {
  winterPaintings?: Map<string, WeakRef<HTMLCanvasElement>>;
};

let paintings: ScreenPair["winterPaintings"];
let textureLimit = 0;

export function sharePaintings(maxTextureSize: number) {
  if (split && typeof WeakRef !== "undefined") {
    const pair = window.parent as ScreenPair;
    paintings = pair.winterPaintings ??= new Map();
    textureLimit = maxTextureSize;
  }
}

export function sheet(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

// Only opt in for immutable, deterministic pictures. Each view retains
// its own Three texture, sampler and WebGL storage. Changing the season
// in one view cannot change the image in the other, and old paintings
// are collectible as soon as both views have moved on.
export function drawCanvas(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
  sharedKey?: string,
) {
  if (sharedKey && paintings) {
    const picture = paintings.get(sharedKey)?.deref();
    // Three can only resize an oversized canvas from its own window.
    if (picture && Math.max(picture.width, picture.height) <= textureLimit) {
      return picture;
    }
  }
  const canvas = sheet(width, height);
  draw(canvas.getContext("2d")!);
  if (sharedKey && paintings) {
    paintings.set(sharedKey, new WeakRef(canvas));
  }
  return canvas;
}
