import * as T from "three";
import { randomSequence, tau } from "./art";
import { drawCanvas } from "./canvas";
import { goals, pitch } from "./pitchPlan";

const ivory = "#fff1bd";
const amber = "#ffca62";

// Paint in field coordinates. The centre line and the three hoops on
// either side must remain aligned even at a very oblique viewing angle.
function mow(ctx: CanvasRenderingContext2D) {
  const rand = randomSequence(9131);
  ctx.fillStyle = "#448461";
  ctx.fillRect(-36, -20, 72, 40);
  for (let strip = -8; strip <= 8; strip += 2) {
    ctx.fillStyle = "#579965";
    ctx.fillRect(4.5 * strip - 2.25, -20, 4.5, 40);
  }
  ctx.save();
  ctx.scale(36, 20);
  const shade = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  shade.addColorStop(0, "#caff8533");
  shade.addColorStop(0.82, "#408e5322");
  shade.addColorStop(0.94, "#10374755");
  shade.addColorStop(1, "#122a4855");
  ctx.fillStyle = shade;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
  for (let i = 0; i < 1800; i++) {
    ctx.fillStyle = i % 2 ? "#cbff8e0a" : "#101c370a";
    ctx.fillRect(
      rand() * 72 - 36,
      rand() * 40 - 20,
      rand() * 0.82,
      rand() * 1.34,
    );
  }
}

function rose(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = "#17453881";
  ctx.beginPath();
  ctx.arc(0, 0, 5.3, 0, tau);
  ctx.fill();
  for (let i = 0; i < 8; i++) {
    const length = i % 2 ? 3.1 : 4.66;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-0.52 * side, -1.2);
      ctx.lineTo(0, -length);
      ctx.fillStyle = side < 0 ? ivory : amber;
      ctx.fill();
    }
    ctx.rotate(tau / 8);
  }
  ctx.strokeStyle = amber;
  ctx.lineWidth = 0.085;
  ctx.beginPath();
  ctx.arc(0, 0, 4.88, 0, tau);
  ctx.stroke();
  for (let i = 0; i < 48; i++) {
    ctx.fillStyle = ivory;
    ctx.fillRect(-0.04, -5.7, 0.08, i % 6 === 0 ? 0.34 : 0.15);
    ctx.rotate(tau / 48);
  }
}

function lines(ctx: CanvasRenderingContext2D) {
  function oval(
    width: number,
    depth: number,
    thickness = 0.15,
    colour = ivory,
  ) {
    ctx.beginPath();
    ctx.strokeStyle = colour;
    ctx.lineWidth = thickness;
    ctx.ellipse(0, 0, width, depth, 0, 0, tau);
    ctx.stroke();
  }
  oval(35.62, 19.65, 0.22, amber);
  oval(34.84, 18.86, 0.075, amber);
  oval(33.25, 17.42);
  ctx.fillStyle = ivory;
  ctx.fillRect(-0.086, -17.4, 0.172, 34.8);
  rose(ctx);
  oval(5.3, 5.3);
  for (const sign of [-1, 1]) {
    ctx.save();
    ctx.scale(sign, 1);
    const side = goals.filter((goal) => Math.sign(goal.x - pitch.x) === sign);
    ctx.translate(Math.abs(side[0].x - pitch.x), 0);
    oval(7.5, 10.64);
    ctx.setLineDash([0.44, 0.27]);
    oval(6.97, 10.11, 0.075, amber);
    ctx.setLineDash([]);
    for (const goal of side) {
      ctx.save();
      ctx.translate(0, goal.z - pitch.z);
      oval(1.48, 1.48, 0.105, amber);
      oval(1.15, 1.15, 0.048);
      const contact = ctx.createRadialGradient(0, 0, 0.13, 0, 0, 1.15);
      contact.addColorStop(0, "#03151dee");
      contact.addColorStop(1, "#101a2400");
      ctx.fillStyle = contact;
      ctx.fillRect(-1.15, -1.15, 2.3, 2.3);
      ctx.restore();
    }
    ctx.fillStyle = amber;
    for (let i = 0; i < 3; i++) {
      ctx.translate(i === 0 ? -14 : 2, 0);
      ctx.fill(
        new Path2D(
          "M-.45 0L-.1 -.12L0 -.57L.1 -.12L.45 0L.1 .12L0 .57L-.1 .12Z",
        ),
      );
    }
    ctx.restore();
  }
}

function grass(ctx: CanvasRenderingContext2D) {
  const rand = randomSequence(349);
  const image = ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height);
  const pixels = image.data;
  for (let i = 0; i < pixels.length; i += 4) {
    const value = (rand() - 0.5) * 23;
    pixels[i] += value;
    pixels[i + 1] += value;
    pixels[i + 2] += value * 0.7;
  }
  ctx.putImageData(image, 0, 0);
}

export function pitchTurf() {
  const density = 20;
  const lawn = drawCanvas(
    pitch.length * density,
    pitch.width * density,
    (ctx) => {
      ctx.setTransform(
        density,
        0,
        0,
        density,
        ctx.canvas.width / 2,
        ctx.canvas.height / 2,
      );
      mow(ctx);
      lines(ctx);
      grass(ctx);
    },
    "pitch-grass",
  );
  const map = new T.CanvasTexture(lawn);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  const grassSurface = new T.MeshStandardMaterial({ map, roughness: 0.98 });
  const ground = new T.Mesh(new T.CircleGeometry(1, 144), grassSurface);
  ground.rotation.x = -Math.PI / 2;
  ground.scale.set(pitch.length / 2, pitch.width / 2, 1);
  ground.receiveShadow = true;
  return ground;
}
