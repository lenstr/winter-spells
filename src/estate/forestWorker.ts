import { type FloorPlan, paintFloor, resolution } from "./forestPaint";

self.onmessage = ({ data }: MessageEvent<FloorPlan>) => {
  const canvas = new OffscreenCanvas(resolution, resolution);
  paintFloor(canvas.getContext("2d")!, data);
  const image = canvas.transferToImageBitmap();
  postMessage(image, { transfer: [image] });
};
