import { strict as assert } from "node:assert";

// One override for native and browser runs. The touch fixtures keep their
// explicit portrait, landscape or tablet viewport for hit-box assertions.
export function resolution(flags: string[]) {
  const size =
    process.env.WINTER_RESOLUTION ??
    (flags.includes("--portraits") ? "1440x900" : "1366x768");
  const parsed = /^(\d+)x(\d+)$/.exec(size);
  assert(parsed, "Expected WINTER_RESOLUTION=1920x1080");
  const width = Number(parsed[1]);
  const height = Number(parsed[2]);
  assert(width > 0 && height > 0, "Empty test viewport");
  return { width, height };
}
