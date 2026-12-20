import { MathUtils, Vector3 } from "three";
import { createWizard } from "../src/characters";

function swim() {
  const wizard = createWizard();
  wizard.setSeason("autumn");
  // The wand is attached directly to the right wrist. Measure the hand
  // without the wand's leverage or the turn of the whole player.
  const wrist = wizard.tip.parent!;
  const previous = new Vector3();
  const current = new Vector3();
  const start = new Vector3();
  const dt = 1 / 60;
  const directions = [1, -1, 1, 0];
  const framesPerLeg = 90;
  let velocity = 0;
  let pace = 0;
  let maxStep = 0;
  let reach = 0;
  for (let frame = 0; frame < directions.length * framesPerLeg; frame++) {
    // At full depth, reverse twice and tread water. The signed velocity
    // passes through zero before the swimmer picks up speed again.
    const direction = directions[Math.floor(frame / framesPerLeg)];
    velocity = MathUtils.damp(velocity, direction * 0.44, 14, dt);
    pace = MathUtils.damp(pace, Math.abs(velocity), 13, dt);
    wizard.update(600 + frame * dt, pace, 0, false, 0, 0, 0, 0, 0, 1);
    wrist.getWorldPosition(current);
    if (frame === 0) {
      start.copy(current);
    } else {
      maxStep = Math.max(maxStep, current.distanceTo(previous));
      reach = Math.max(reach, current.distanceTo(start));
    }
    previous.copy(current);
  }
  return { maxStep, reach };
}

declare global {
  interface Window {
    swimming: ReturnType<typeof swim>;
  }
}
window.swimming = swim();
