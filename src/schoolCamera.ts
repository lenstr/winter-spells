import * as T from "three";
import { vec } from "./art";
import { centre } from "./seating";
import { walk, type Procession } from "./procession";
import type { createView } from "./render";

const smooth = T.MathUtils.smootherstep;

// The wide view shows the queue. The two close shots leave space for the
// choice panel or a name, and the final one follows the student to their seat.
export function schoolCamera(view: ReturnType<typeof createView>) {
  const { camera } = view;
  const wideEye = vec();
  const wideTarget = vec();
  const eye = vec();
  const target = vec();
  const seatEye = vec();
  const seatTarget = vec();
  const lens = vec();
  const lastEye = vec();
  const lastTarget = vec();
  let restore = false;
  function update(order: Procession, t: number, actor: T.Vector3) {
    const { stage, elapsed, player } = order;
    const desktop = camera.aspect > 1.15;
    const tangent = Math.tan((camera.fov * Math.PI) / 360);
    const angle = 0.42 * Math.sin(t * 0.28);
    // Keep the near pair of house names inside the horizontal field of
    // view, including when a second player shares the same screen.
    const halfWidth = tangent * camera.aspect;
    const reach = T.MathUtils.clamp(7.72 / halfWidth, 9.12, 19.5);
    // Raise the angle on a phone instead of backing into the meadow.
    const lift = Math.max(0, reach - 13.5);
    const wideZ = 10.25 + reach - 0.72 * lift;
    wideEye.set(angle, desktop ? 4.77 : 6.82 + 1.3 * lift, wideZ);
    wideTarget.set(0, desktop ? 1.16 : 1.53 + 0.79 * lift, 7.13);
    const span = desktop ? 3.28 : Math.max(5.85, 2.7 / camera.aspect);
    const focal = span / (2 * tangent);
    const offset = player && desktop ? span * camera.aspect * 0.202 : 0;
    const aim = desktop ? 1.18 : player ? 1.43 - span * 0.218 : 1.19;
    const slide = player ? 0.22 + angle * 0.36 : 1.12 + angle;
    eye.set(offset + slide, 1.49, centre.z + focal + 0.21);
    target.set(offset, aim, centre.z + 0.21);
    const zoom =
      stage === "arrival"
        ? smooth(elapsed, 0.26, 2.18)
        : ["decision", "choice"].includes(stage)
          ? 1
          : stage === "stand"
            ? 1 - smooth(elapsed, 0, 1.08)
            : 0;
    eye.lerp(wideEye, 1 - zoom);
    target.lerp(wideTarget, 1 - zoom);
    if (stage === "opening") {
      restore = false;
    }
    if (stage === "stand" || stage === "walk" || stage === "settle") {
      const walking = stage === "walk";
      const progress = stage === "stand" ? 0 : walking ? elapsed / walk : 1;
      const side = Math.sign(actor.x);
      const height = desktop ? 4.02 : 5.7;
      const distance = height / (2 * tangent);
      // Start on the aisle, then see the face across the table.
      lens.set(0.94, 2.7, centre.z + 4.55);
      seatEye.set(
        actor.x - side * distance,
        1.96,
        actor.z + (1 - 2 * smooth(actor.z, 6.45, 8.3)) * 1.12,
      );
      seatTarget.set(actor.x - side * 0.66, 1.29, actor.z);
      const follow = smooth(progress, 0.12, 0.94);
      const pull = stage === "stand" ? smooth(elapsed, 0, 0.68) : 1;
      const sweep = stage === "stand" ? 0 : smooth(progress, 0, 0.74);
      eye.lerp(lens, pull).lerp(seatEye, follow);
      target.lerp(lens.set(0, 1.22, centre.z), pull).lerp(seatTarget, sweep);
      lastEye.copy(eye);
      lastTarget.copy(target);
      restore = true;
    } else if (restore) {
      const blend = smooth(
        elapsed,
        0,
        stage === "waiting" || stage === "farewell" ? 1.35 : 0.98,
      );
      if (
        blend >= 1 ||
        stage === "opening" ||
        stage === "choice" ||
        stage === "decision"
      ) {
        restore = false;
      } else {
        eye.lerp(lastEye, 1 - blend);
        target.lerp(lastTarget, 1 - blend);
      }
    }
    camera.position.copy(eye);
    camera.lookAt(target);
    camera.updateMatrixWorld();
    view.focus(zoom > 0.001 ? focal : 0, zoom * 0.68);
  }
  return { update };
}
