import * as T from "three";
import { createPeople } from "../src/people";
import { meetingFor } from "../src/friendship/scene";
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
const camera = new T.PerspectiveCamera(26, 360 / 300, 0.05, 30);
const key = new T.DirectionalLight(0xffe6cc, 2.4);
key.position.set(3, 5, -4);
const back = new T.DirectionalLight(0xffc680, 3.8);
back.position.set(-2, 3, 2);
stage.add(key, back, new T.HemisphereLight(0xffeeff, 0xdedaff, 1.3));
const heroes = [0, 1, 2].map((n) => createWizard(n));
const { actors, pupils } = createPeople();
const sonya = pupils.find((pupil) => pupil.name === "Соня")!;
const sonyaScale = sonya.root.scale.y;
const cast = [...actors, pupils[4], sonya, pupils[1]];
const target = new T.Vector3(0, 0, -2);

function portrait(
  root: T.Group,
  i: number,
  y: number,
  distance: number,
  angle: number,
) {
  camera.position.set(
    Math.sin(angle) * distance,
    y + 0.09,
    -Math.cos(angle) * distance,
  );
  camera.lookAt(0, y, 0);
  const x = (i % 4) * 360;
  const bottom = 600 - Math.floor(i / 4) * 300;
  renderer.setViewport(x, bottom, 360, 300);
  renderer.setScissor(x, bottom, 360, 300);
  stage.add(root);
  renderer.render(stage, camera);
  stage.remove(root);
}

// Inspect the ink on the lips in the rendered image, independently of
// the number of mouth joints. WebGL rows increase towards the forehead.
function lips(column: number) {
  const gl = renderer.getContext();
  const width = 120;
  const height = 56;
  const pixels = new Uint8Array(width * height * 4);
  const left = column * 360 + 120;
  const bottom = gl.drawingBufferHeight - 228;
  gl.readPixels(left, bottom, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
  const top: number[] = [];
  const gaps = new Set<number>();
  let area = 0;
  for (let i = 0; i < width * height; i++) {
    // The lip colour has more blue relative to green than the cheeks.
    if (pixels[i * 4 + 2] > 0.9 * pixels[i * 4 + 1]) {
      const x = i % width;
      const y = Math.floor(i / width);
      // Ignore a single pixel of antialiasing. A second mouth would
      // leave a band of cheek between the two outlines.
      if (top[x] !== undefined && y - top[x] > 2) {
        gaps.add(x);
      }
      top[x] = y;
      area++;
    }
  }
  const rows = top.filter(Number.isFinite);
  const corner = Math.floor(rows.length / 8);
  const corners = (rows[corner] + rows.at(-corner - 1)!) / 2;
  const centre = rows[Math.floor(rows.length / 2)];
  return { area, bend: centre - corners, splitColumns: gaps.size };
}

// Freeze the idle animation while sampling Sonya before the line, on
// two open syllables (front and three-quarter views) and after the line.
function drawSonya() {
  const { motion } = meetingFor(sonya.name)!;
  motion.attentive = true;
  const { root } = sonya;
  root.position.setScalar(0);
  root.rotation.y = 0;
  root.scale.setScalar(sonyaScale);
  sonya.setSeason("winter");
  for (const [i, seconds] of [-1, 0.32, 1.94, 6.1].entries()) {
    sonya.update(2.84, target, seconds, motion);
    const angle = i === 2 ? 1.06 : 0;
    portrait(root, i, 1.45 * sonyaScale, 1.55 * sonyaScale, angle);
  }
  return {
    before: lips(0),
    speaking: lips(1),
    pause: lips(3),
    error: renderer.getContext().getError(),
  };
}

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
        sad: i === 9,
        seated: i === 9,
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
    portrait(root, i, y, distance, angle);
  }
  const { triangles, calls } = renderer.info.render;
  return { triangles, calls, error: renderer.getContext().getError() };
}

declare global {
  interface Window {
    drawPortraits: typeof drawPortraits;
    drawSonya: typeof drawSonya;
  }
}
window.drawPortraits = drawPortraits;
window.drawSonya = drawSonya;
