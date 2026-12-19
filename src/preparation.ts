// Build off-screen in bounded steps. If a teleport, a saved position or
// a slow frame skips the approach, finish the model before showing it.
// The optional warm-up can be dropped because Three also initialises
// textures and programs on first use.
export function prepare<T>(
  building: Generator<void, T>,
  warm?: (model: T) => Generator<void>,
) {
  let state: IteratorResult<void, T> = { done: false, value: undefined };
  let uploads: Generator<void> | undefined;

  function advance() {
    if (!state.done) {
      state = building.next();
      if (state.done) {
        uploads = warm?.(state.value);
      }
      return true;
    }
    if (!uploads) {
      return false;
    }
    if (uploads.next().done) {
      uploads = undefined;
    }
    return true;
  }

  function finish() {
    while (!state.done) {
      state = building.next();
    }
    uploads = undefined;
    return state.value;
  }

  return { advance, finish };
}
