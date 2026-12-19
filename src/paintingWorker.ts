import { type FloorPlan, paintFloor, resolution } from "./estate/forestPaint";
import { type Street, paintStreet, streetSize } from "./rail/streetPaint";

self.onmessage = ({ data }: MessageEvent<FloorPlan | Street>) => {
  const [width, height] =
    typeof data === "string" ? streetSize[data] : [resolution, resolution];
  const canvas = new OffscreenCanvas(width, height);
  const pen = canvas.getContext("2d")!;
  if (typeof data === "string") {
    // All stages can run without waiting for the next game frame here.
    for (const _stage of paintStreet(pen, data)) {
      // Continue through all grain layers.
    }
  } else {
    paintFloor(pen, data);
  }
  const image = canvas.transferToImageBitmap();
  postMessage(image, { transfer: [image] });
};
