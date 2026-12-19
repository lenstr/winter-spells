import type { FloorPlan } from "./estate/forestPaint";
import type { Street } from "./rail/streetPaint";

// Keep the game self-contained on file:// as well as offline. A missing
// worker or a late result must never postpone arrival or leave a hole.
export function startPainting(plan: FloorPlan | Street) {
  if (
    typeof PAINT_WORKER === "undefined" ||
    typeof Worker === "undefined" ||
    typeof OffscreenCanvas === "undefined"
  ) {
    return;
  }
  let url: string | undefined;
  let worker: Worker | undefined;
  function stopWorker() {
    worker?.terminate();
    worker = undefined;
    if (url) {
      URL.revokeObjectURL(url);
      url = undefined;
    }
  }
  const job = {
    pending: true,
    image: undefined as ImageBitmap | undefined,
    dispose() {
      job.pending = false;
      job.image?.close();
      job.image = undefined;
      stopWorker();
    },
  };
  try {
    url = URL.createObjectURL(
      new Blob([PAINT_WORKER], { type: "text/javascript" }),
    );
    worker = new Worker(url);
    worker.onmessage = ({ data }: MessageEvent<ImageBitmap>) => {
      if (!job.pending) {
        data.close();
        return;
      }
      job.pending = false;
      job.image = data;
      stopWorker();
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
