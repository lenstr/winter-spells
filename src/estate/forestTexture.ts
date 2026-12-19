import type { FloorPlan } from "./forestPaint";

// Keep the game self-contained on file:// as well as offline. A missing
// worker or a late result must never postpone arrival or leave a hole.
export function startPainting(plan: FloorPlan) {
  if (
    typeof FOREST_WORKER === "undefined" ||
    typeof Worker === "undefined" ||
    typeof OffscreenCanvas === "undefined"
  ) {
    return;
  }
  const url = URL.createObjectURL(
    new Blob([FOREST_WORKER], { type: "text/javascript" }),
  );
  let worker: Worker | undefined;
  const job = {
    pending: true,
    image: undefined as ImageBitmap | undefined,
    dispose() {
      job.pending = false;
      job.image?.close();
      worker?.terminate();
      URL.revokeObjectURL(url);
    },
  };
  try {
    worker = new Worker(url);
    worker.onmessage = ({ data }: MessageEvent<ImageBitmap>) => {
      job.pending = false;
      job.image = data;
      worker?.terminate();
    };
    worker.onerror = (error) => {
      error.preventDefault();
      job.dispose();
    };
    worker.postMessage(plan);
    return job;
  } catch {
    job.dispose();
    return;
  }
}
