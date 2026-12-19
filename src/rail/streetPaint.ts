import { randomSequence as rng } from "../random";

type Brush = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
const turn = Math.PI * 2;

export const streetSize = {
  market: [1536, 1536],
  port: [1536, 1536],
  avenue: [2240, 1920],
  quay: [2048, 736],
} as const;
export type Street = keyof typeof streetSize;

export function* paintStreet(pen: Brush, street: Street) {
  if (street === "avenue") {
    avenue(pen);
  } else if (street === "quay") {
    yield* promenade(pen);
  } else {
    yield* square(pen, street === "port");
  }
}

function gravel() {
  const random = rng(7310);
  const sheet =
    typeof document === "undefined"
      ? new OffscreenCanvas(400, 320)
      : document.createElement("canvas");
  sheet.width = 400;
  sheet.height = 320;
  const brush = sheet.getContext("2d")!;
  brush.fillStyle = "#8a6961";
  brush.fillRect(0, 0, 400, 320);
  const shades = [
    "#ce9e86",
    "#edc8a9",
    "#debd97",
    "#e6be9e",
    "#dbad8c",
    "#d0a589",
  ];
  for (let row = 0; row < 20; row++) {
    const y = row * 16;
    for (let col = -1; col < 16; col++) {
      const x = (col + (row % 2) * 0.5) * 25;
      brush.fillStyle = shades[Math.floor(random() * shades.length)];
      brush.beginPath();
      brush.roundRect(x + 0.55, y + 0.35, 23.95, 15.2, 2 + random() * 3);
      brush.fill();
      brush.fillStyle = "#fff7d362";
      brush.fillRect(x + 4, y + 0.7, 16, 1.3);
      brush.fillStyle = "#40223442";
      brush.fillRect(x + 4, y + 13, 17, 1.8);
    }
  }
  return sheet;
}

// Draw a single mask so the paths merge at crossings and meet the plaza
// without layers of overlapping geometry. Canvas coordinates are metres.
function avenue(pen: Brush) {
  pen.scale(20, 20);
  pen.translate(56, 76);
  const stone = pen.createPattern(gravel(), "repeat")!;
  stone.setTransform(new DOMMatrix().scale(1 / 33));
  const trail = new Path2D();
  trail.moveTo(0, -16);
  trail.bezierCurveTo(0.8, -22, 3.55, -23, 3.55, -29);
  trail.bezierCurveTo(3.55, -36, 2, -40, 2, -47);
  trail.bezierCurveTo(2, -52, 0, -53, 0, -60);
  trail.lineTo(0, -69);
  trail.moveTo(-37, -47);
  trail.lineTo(37, -47);
  for (const side of [-1, 1]) {
    trail.moveTo(side * 16, -0.48);
    trail.bezierCurveTo(side * 24, -0.48, side * 27, -3, side * 37, -3);
    trail.lineTo(side * 37, -47);
  }
  pen.lineCap = "round";
  pen.lineJoin = "round";
  function band(width: number, colour: string | CanvasPattern) {
    pen.lineWidth = width;
    pen.strokeStyle = colour;
    pen.stroke(trail);
  }
  band(5.3, "#866357");
  band(5.18, "#ffe7b0");
  band(4.95, "#a05945");
  pen.setLineDash([0.68, 0.06]);
  band(4.94, "#d59361");
  pen.setLineDash([]);
  band(4.37, "#87463b");
  band(4.19, "#ffe8b5");
  band(4.02, stone);
  // Inlaid flower motifs mark the termini and the turns.
  for (const [x, z] of [
    [-37, -3],
    [37, -3],
    [-37, -47],
    [37, -47],
    [2, -47],
    [0, -69],
  ]) {
    pen.save();
    pen.translate(x, z);
    for (const [i, colour] of [
      "#8b4e48",
      "#ffe3a3",
      "#a74d3e",
      "#823c36",
    ].entries()) {
      pen.fillStyle = colour;
      pen.beginPath();
      pen.arc(0, 0, [2.96, 2.88, 2.74, 2.16][i], 0, turn);
      pen.fill();
    }
    for (let petal = 0; petal < 12; petal++) {
      pen.fillStyle = "#fce8a8";
      pen.beginPath();
      pen.ellipse(0, 1.19, 0.175, 0.84, 0, 0, turn);
      pen.fill();
      pen.fillRect(-0.11, 2.34, 0.22, 0.22);
      pen.rotate(turn / 12);
    }
    pen.restore();
  }
  pen.globalCompositeOperation = "source-atop";
  const random = rng(64);
  for (let i = 0; i < 35000; i++) {
    pen.fillStyle = i % 2 ? "#ffffcc72" : "#44262a46";
    pen.fillRect(112 * random() - 56, 96 * random() - 76, 0.1, 0.07);
  }
}

// A single hand-laid atlas covers the new apron. The square retains its
// old compass and paving at the centre, just above the new surface.
function* promenade(pen: Brush) {
  const random = rng(7742);
  pen.scale(2048 / 106, 736 / 37);
  pen.translate(53, 25);
  pen.fillStyle = "#435271";
  pen.fillRect(-53, -25, 106, 37);
  const stones = ["#90afbc", "#a6bcd2", "#95a4bb", "#b1c6d1", "#9eafbf"];
  for (let row = 0; row < 75; row++) {
    for (let i = -54; i <= 53; i++) {
      const x = i + (row % 2) * 0.5;
      const z = -25 + row / 2;
      pen.fillStyle = stones[Math.floor(random() * stones.length)];
      pen.beginPath();
      pen.roundRect(x + 0.013, z + 0.016, 0.967, 0.469, 0.069);
      pen.fill();
      pen.fillStyle = "#ffeeccb5";
      pen.fillRect(x + 0.09, z + 0.01, 0.79, 0.042);
    }
  }
  pen.lineCap = "round";
  function avenue(path: Path2D) {
    for (const [i, tone] of [
      "#284063",
      "#eac78b",
      "#315d76",
      "#57a7b1a8",
      "#366484ac",
    ].entries()) {
      pen.strokeStyle = tone;
      pen.lineWidth = [4.42, 4.27, 4.1, 3.8, 3.49][i];
      pen.stroke(path);
    }
  }
  avenue(new Path2D("M-54 -21H50"));
  for (const x of [-38, 38]) {
    avenue(new Path2D(`M${x} -21V0`));
  }
  for (const x of [-10, 13]) {
    avenue(new Path2D(`M${x} -25V-21`));
  }
  for (const [x, z, r] of [
    [-38, -7, 4.89],
    [38, -7, 4.89],
    [-38, -21, 2.38],
    [38, -21, 2.38],
    [-10, -21, 2.23],
    [13, -21, 2.23],
    [0, -21, 2.48],
  ]) {
    pen.save();
    pen.translate(x, z);
    pen.scale(r, r);
    for (const [i, tone] of [
      "#21365d",
      "#f0b960",
      "#285579",
      "#68ccb8",
      "#264064",
    ].entries()) {
      pen.fillStyle = tone;
      pen.beginPath();
      pen.arc(0, 0, [1, 0.967, 0.92, 0.81, 0.765][i], 0, turn);
      pen.fill();
    }
    for (let n = 0; n < 16; n++) {
      pen.rotate(turn / 16);
      pen.fillStyle = "#fdd892";
      pen.fillRect(-0.027, 0.84, 0.054, 0.056);
      if (n % 2) {
        continue;
      }
      pen.beginPath();
      pen.moveTo(0, 0.051);
      pen.lineTo(-0.104, 0.24);
      pen.lineTo(0, n % 4 ? 0.57 : 0.754);
      pen.lineTo(0.104, 0.24);
      pen.fill();
      pen.fillStyle = "#6cd7c9";
      pen.beginPath();
      pen.moveTo(0, 0.12);
      pen.lineTo(-0.066, 0.24);
      pen.lineTo(0, n % 4 ? 0.47 : 0.65);
      pen.fill();
    }
    pen.restore();
  }
  for (let i = 0; i < 35000; i++) {
    if (i > 0 && i % 7000 === 0) {
      yield;
    }
    pen.fillStyle = i % 2 ? "#fcf2aa3a" : "#29104526";
    pen.fillRect(
      random() * 106 - 53,
      random() * 37 - 25,
      0.056 + 0.07 * random(),
      0.053,
    );
  }
}

function* square(pen: Brush, sea: boolean) {
  const rand = rng(7543);
  pen.fillStyle = sea ? "#3b4662" : "#705058";
  pen.fillRect(0, 0, 1536, 1536);
  const stones = sea
    ? ["#91abbc", "#9db9ca", "#7899b3", "#b2c2d7"]
    : ["#e2b69a", "#e9ccb0", "#cc9f86", "#e0b598"];
  for (let j = 0; j < 68; j++) {
    const y = (j * 1536) / 68;
    for (let i = -1; i < 40; i++) {
      const x = (i + (j % 2) / 2) * 38.4;
      pen.fillStyle = stones[Math.floor(rand() * stones.length)];
      pen.beginPath();
      pen.roundRect(x + 0.78, y + 0.65, 37, 21.13, 3 + rand() * 2);
      pen.fill();
      pen.fillStyle = "#ffffdf61";
      pen.fillRect(x + 4, y + 1, 30, 1.42);
      pen.fillStyle = "#44336152";
      pen.fillRect(x + 5, y + 20, 29, 1.68);
    }
  }
  pen.translate(768, 768);
  pen.scale(768 / 18, 768 / 18);
  pen.fillStyle = sea ? "#16435ab0" : "#82224485";
  for (let i = 0; i < 4; i++) {
    pen.fillRect(-1.72, 5.6, 3.44, 12.4);
    pen.fillStyle = sea ? "#17415cad" : "#82224487";
    for (const side of [-1, 1]) {
      pen.fillRect(side * 1.93 - 0.1, 5.6, 0.2, 12.4);
    }
    pen.rotate(turn / 4);
  }
  pen.fillStyle = sea ? "#173163dc" : "#923735dc";
  pen.strokeStyle = "#ffdc8c";
  for (const radius of [6.25, 6.06, 5.52, 3.87, 3.65]) {
    pen.beginPath();
    pen.arc(0, 0, radius, 0, turn);
    pen.lineWidth = radius === 6.06 ? 0.12 : 0.055;
    if (radius === 6.25 || radius === 3.65) {
      pen.fill();
    }
    pen.stroke();
  }
  for (let i = 0; i < 32; i++) {
    pen.fillStyle = i % 4 === 0 ? "#ffe396" : "#e7b875";
    pen.beginPath();
    pen.moveTo(0, i % 4 === 0 ? 5.91 : 5.38);
    pen.lineTo(0.29, 4.5);
    pen.lineTo(0, 3.91);
    pen.lineTo(-0.29, 4.5);
    pen.fill();
    pen.rotate(turn / 32);
  }
  pen.lineWidth = 0.19;
  pen.strokeRect(-16.73, -16.73, 33.46, 33.46);
  pen.resetTransform();
  // Keep the antialiased paving and its first layer of grain together.
  // A canvas flush between stone rows can change their edge coverage.
  for (let i = 0; i < 67000; i++) {
    if (i > 0 && i % 8000 === 0) {
      yield;
    }
    pen.fillStyle = rand() < 0.5 ? "#fff0c52d" : "#34273d24";
    pen.fillRect(
      rand() * 1536,
      rand() * 1536,
      rand() * 3 + 1,
      rand() * 2.2 + 1,
    );
  }
}
