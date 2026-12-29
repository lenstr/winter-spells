// Short sounds of the friendship story, synthesised from scratch.
//   bun tools/art/story_sounds.ts
const RATE = 24000;

// A repeatable noise source keeps the files identical between runs.
function noise(seed: number) {
  let state = seed;
  return () => {
    state = (Math.imul(state, 1103515245) + 12345) & 0x7fffffff;
    return state / 0x3fffffff - 1;
  };
}

function band(frequency: number, q: number) {
  let low = 0;
  let mid = 0;
  return (input: number, hz = frequency) => {
    const f = 2 * Math.sin((Math.PI * Math.min(hz, RATE / 6)) / RATE);
    low += f * mid;
    const high = input - low - mid / q;
    mid += f * high;
    return mid;
  };
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const partials = (t: number, list: [number, number, number][]) =>
  list.reduce(
    (sum, [hz, gain, fall]) =>
      sum + gain * Math.sin(Math.PI * 2 * hz * t) * Math.exp(-t * fall),
    0,
  );

async function save(
  name: string,
  seconds: number,
  peak: number,
  voice: (t: number, i: number) => number,
) {
  const count = Math.round(RATE * seconds);
  const data = Float64Array.from({ length: count }, (_, i) => {
    const t = i / RATE;
    const edge = Math.min(1, i / 60) * smooth(seconds, seconds - 0.04, t);
    return voice(t, i) * edge;
  });
  const top = data.reduce((most, v) => Math.max(most, Math.abs(v)), 0);
  const file = Buffer.alloc(44 + count * 2);
  file.write("RIFF", 0);
  file.writeUInt32LE(36 + count * 2, 4);
  file.write("WAVEfmt ", 8);
  file.writeUInt32LE(16, 16);
  file.writeUInt16LE(1, 20);
  file.writeUInt16LE(1, 22);
  file.writeUInt32LE(RATE, 24);
  file.writeUInt32LE(RATE * 2, 28);
  file.writeUInt16LE(2, 32);
  file.writeUInt16LE(16, 34);
  file.write("data", 36);
  file.writeUInt32LE(count * 2, 40);
  data.forEach((v, i) =>
    file.writeInt16LE(Math.round((v / top) * peak * 32767), 44 + i * 2),
  );
  await Bun.write(`assets/sound/${name}.wav`, file);
  console.log(name, `${seconds} s`, `${Math.round(file.length / 1000)} kB`);
}

// A small "mee-ow": a buzzing voice through two moving vowels.
{
  let phase = 0;
  const first = band(700, 5);
  const second = band(1900, 7);
  const breath = noise(7);
  await save("mew", 0.62, 0.62, (t) => {
    const pitch =
      560 +
      330 * smooth(0, 0.16, t) -
      390 * smooth(0.22, 0.58, t) +
      9 * Math.sin(t * 38);
    phase += pitch / RATE;
    const saw = 2 * (phase % 1) - 1;
    const open = smooth(0.1, 0.34, t);
    const body =
      first(
        saw + 0.05 * breath(),
        460 + 640 * open - 300 * smooth(0.4, 0.6, t),
      ) +
      0.75 * second(saw, 2500 - 1250 * open);
    return body * smooth(0, 0.07, t) * (1 - smooth(0.4, 0.61, t));
  });
}

// A brass elbow clicks into place.
{
  const grit = noise(19);
  const tone = band(3100, 3);
  await save("clank", 0.34, 0.55, (t) => {
    const strike = t - 0.055;
    const tick = tone(grit()) * Math.exp(-t * 90) * 0.5;
    if (strike < 0) return tick;
    return (
      tick +
      partials(strike, [
        [742, 1, 15],
        [1187, 0.7, 19],
        [1973, 0.42, 26],
        [3121, 0.22, 38],
      ]) +
      tone(grit()) * Math.exp(-strike * 120)
    );
  });
}

{
  const air = noise(31);
  const hiss = band(4200, 0.8);
  await save(
    "steam",
    0.55,
    0.36,
    (t) =>
      hiss(air(), 3300 + 1700 * smooth(0, 0.3, t)) *
      smooth(0, 0.05, t) *
      Math.exp(-t * 5.5),
  );
}

// Fire wakes up in the oven.
{
  const air = noise(53);
  const roar = band(260, 0.9);
  const snap = noise(5);
  await save("kindle", 1.15, 0.6, (t) => {
    const swell = smooth(0, 0.3, t) * (1 - smooth(0.42, 1.15, t));
    const crackle = Math.abs(snap()) > 0.9988 ? 5 * swell : 0;
    return roar(air() + crackle, 170 + 420 * swell) * swell;
  });
}

// Moonlight touches a mirror.
await save("moonray", 1.5, 0.42, (t) => {
  const bloom = smooth(0, 0.14, t);
  return (
    bloom *
    partials(t, [
      [1046.5, 1, 2.8],
      [1049.2, 0.7, 2.6],
      [1568, 0.62, 3.4],
      [2093, 0.42, 4.2],
      [2637, 0.2, 5.8],
      [523.25, 0.45, 2.6],
    ])
  );
});

// The bronze fork moves by one notch.
{
  const grit = noise(83);
  const rasp = band(950, 2.4);
  await save("ratchet", 0.42, 0.5, (t) => {
    let sum =
      rasp(grit()) * 0.3 * smooth(0, 0.05, t) * (1 - smooth(0.2, 0.36, t));
    for (const beat of [0.02, 0.12, 0.23]) {
      if (t > beat) {
        sum += partials(t - beat, [
          [1460, 0.55, 95],
          [610, 0.7, 60],
          [2350, 0.25, 130],
        ]);
      }
    }
    return sum;
  });
}

await save("pop", 0.16, 0.6, (t) => {
  const pitch = 260 * t + 900 * t * t;
  return Math.sin(Math.PI * 2 * pitch) * Math.exp(-t * 24);
});

// A soft "not quite", never a harsh buzzer.
await save("oops", 0.5, 0.4, (t) => {
  const one = partials(t, [
    [415, 1, 9],
    [830, 0.2, 14],
  ]);
  const two =
    t > 0.15
      ? partials(t - 0.15, [
          [329.6, 1, 8],
          [659, 0.2, 14],
        ])
      : 0;
  return one + two;
});
