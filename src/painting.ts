import type { FloorPlan } from "./estate/forestPaint";
import type { Street } from "./rail/streetPaint";

const queue = Symbol.for("winter-spells.painting");
type Host = Window & { [queue]?: Promise<void> };

// Concurrent 2D canvas workers can flush one another's antialiased strokes
// at different places. Serialize painting across the views of one page.
// Each view still owns its brush, image and cancellation, including when
// two players travel to different destinations.
function schedule(paint: (done: () => void) => void) {
  let host: Host = window;
  // frameElement is null at the top or a cross-origin boundary.
  while (host.frameElement) {
    host = host.parent;
  }
  const previous = host[queue] ?? Promise.resolve();
  const next = previous.then(() => new Promise<void>(paint));
  host[queue] = next;
  void next.finally(() => {
    if (host[queue] === next) {
      delete host[queue];
    }
  });
}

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
  let release: (() => void) | undefined;
  function stopWorker() {
    job.pending = false;
    worker?.terminate();
    worker = undefined;
    if (url) {
      URL.revokeObjectURL(url);
      url = undefined;
    }
    release?.();
    release = undefined;
  }
  const job = {
    pending: true,
    image: undefined as ImageBitmap | undefined,
    dispose() {
      job.image?.close();
      job.image = undefined;
      stopWorker();
    },
  };
  schedule((done) => {
    // An immediate arrival may have painted synchronously in this tick.
    if (!job.pending) {
      done();
      return;
    }
    release = done;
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
        job.image = data;
        stopWorker();
      };
      worker.onerror = (error) => {
        error.preventDefault();
        stopWorker();
      };
      worker.postMessage(plan);
    } catch {
      stopWorker();
    }
  });
  return job;
}
