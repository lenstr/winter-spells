import { twoScreens } from "./duo";

// The split-screen host routes input and owns the saves. Only its two
// viewports need Three, the models and the painted textures. Bun inlines
// this import in the standalone file, including for offline play.
if (!twoScreens()) {
  void import("./main");
}
