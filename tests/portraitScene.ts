import * as T from "three";
import { createPeople } from "../src/people";
import { createWizard } from "../src/characters";
import type { Season } from "../src/calendar";

const renderer = new T.WebGLRenderer({
  antialias: true,
  preserveDrawingBuffer: true,
});
renderer.setSize(1440, 900);
renderer.setScissorTest(true);
renderer.info.autoReset = false;
document.body.appendChild(renderer.domElement);
const stage = new T.Scene();
stage.background = new T.Color(0x293853);
const camera = new T.PerspectiveCamera(26, 320 / 300, 0.05, 30);
const key = new T.DirectionalLight(0xffe6cc, 2.4);
key.position.set(3, 5, -4);
const back = new T.DirectionalLight(0xffc680, 3.8);
back.position.set(-2, 3, 2);
stage.add(key, back, new T.HemisphereLight(0xffeeff, 0xdedaff, 1.3));
const heroes = [0, 1, 2].map((n) => createWizard(n));
const { actors, pupils } = createPeople();
const cast = [...actors, pupils[4], pupils[7], pupils[1]];
const target = new T.Vector3(0, 0, -2);

function drawPortraits(season: Season) {
  renderer.info.reset();
  const wide = season === "summer";
  const side = season === "spring";
  for (const [i, actor] of [...heroes, ...cast].entries()) {
    const root = actor.root;
    root.position.setScalar(0);
    root.scale.setScalar(1);
    root.rotation.y = 0;
    actor.setSeason(season);
    if ("gather" in actor) {
      actor.update(2.84, target, season === "winter" ? 1.94 : -1, {
        speed: 0,
        yaw: 0,
        resting: 0,
        skating: false,
        attentive: false,
        sittingSadly: i === 9,
      });
    } else {
      actor.update(0, 0, 0);
    }
    const y = wide ? 0.98 : i < 3 ? 1.419 : 1.524;
    const distance = wide ? 4.7 : 2.08;
    const angle = side
      ? i % 2 === 0
        ? -1.35
        : 0.91
      : season === "autumn"
        ? 0.43
        : 0;
    camera.position.set(
      Math.sin(angle) * distance,
      y + 0.09,
      -Math.cos(angle) * distance,
    );
    camera.lookAt(0, y, 0);
    camera.aspect = 1.2;
    camera.updateProjectionMatrix();
    const x = (i % 4) * 360;
    const bottom = 600 - Math.floor(i / 4) * 300;
    renderer.setViewport(x, bottom, 360, 300);
    renderer.setScissor(x, bottom, 360, 300);
    stage.add(root);
    renderer.render(stage, camera);
    stage.remove(root);
  }
  const { triangles, calls } = renderer.info.render;
  return { triangles, calls, error: renderer.getContext().getError() };
}

declare global {
  interface Window {
    drawPortraits: typeof drawPortraits;
  }
}
window.drawPortraits = drawPortraits;
